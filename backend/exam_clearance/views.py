import csv

from django.core.exceptions import ValidationError
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from institutions.models import Course, UserRole
from utils.sanitize import safe_row
from billing.services import downloads_need_plan, has_paid_features
from utils.tenancy import user_can_manage_course
from . import services
from .models import ExamClearance

MAX_ROWS = 1000
NOT_IMPLEMENTED = {'error': 'This feature is not available yet.'}


def _can_manage(user, course_id):
    if user.role == UserRole.CLASS_REP and not user.is_superuser:
        return False
    return user_can_manage_course(user, course_id)


def _serialize(c):
    return {
        'id': c.id,
        'student': str(c.student_id),
        'student_name': c.student.full_name,
        'matric_number': getattr(c.student, 'matric_number', None),
        'course': c.course_id,
        'course_code': c.course.code,
        'semester': c.semester,
        'academic_year': c.academic_year,
        'total_sessions': c.total_sessions,
        'attended_sessions': c.attended_sessions,
        'attendance_percentage': float(c.attendance_percentage),
        'minimum_attendance_required': float(c.minimum_attendance_required),
        'status': c.status,
        'is_cleared': c.is_cleared,
        'clearance_date': c.clearance_date.isoformat() if c.clearance_date else None,
        'remarks': c.remarks,
    }


def _base_qs():
    return ExamClearance.objects.select_related('student', 'course')


def _visible_or_404(user, pk):
    clearance = get_object_or_404(_base_qs(), pk=pk)
    if clearance.student_id == user.id or _can_manage(user, clearance.course_id):
        return clearance
    return None


def _manageable_or_404(user, pk):
    clearance = get_object_or_404(_base_qs(), pk=pk)
    return clearance if _can_manage(user, clearance.course_id) else None


def _denied():
    return Response({'error': 'You do not have access to this record.'}, status=status.HTTP_403_FORBIDDEN)


class ExamClearanceListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = _base_qs()
        if request.user.role == UserRole.STUDENT:
            qs = qs.filter(student=request.user)
        else:
            course_id = request.query_params.get('course')
            if not course_id or not _can_manage(request.user, course_id):
                return Response({'clearances': [], 'detail': 'Provide a course you manage via ?course=.'})
            qs = qs.filter(course_id=course_id)
        if request.query_params.get('status'):
            qs = qs.filter(status=request.query_params['status'].upper())
        return Response({'clearances': [_serialize(c) for c in qs.order_by('-updated_at')[:MAX_ROWS]]})


class ExamClearanceDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        clearance = _visible_or_404(request.user, pk)
        return Response(_serialize(clearance)) if clearance else _denied()


class StudentClearanceView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, student_id):
        qs = _base_qs().filter(student_id=student_id) if str(request.user.id) != str(student_id) else _base_qs().filter(student=request.user)
        try:
            rows = [c for c in qs[:MAX_ROWS] if str(c.student_id) == str(request.user.id) or _can_manage(request.user, c.course_id)]
        except (ValueError, ValidationError):
            rows = []
        return Response({'student_id': student_id, 'clearances': [_serialize(c) for c in rows]})


class CourseClearanceView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, course_id):
        if not _can_manage(request.user, course_id):
            return _denied()
        qs = _base_qs().filter(course_id=course_id).order_by('student__full_name')[:MAX_ROWS]
        return Response({'course_id': course_id, 'clearances': [_serialize(c) for c in qs]})


class CalculateClearanceView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        clearance = _manageable_or_404(request.user, pk)
        if not clearance:
            return _denied()
        return Response(_serialize(services.recalculate(clearance)))


class _DecisionView(APIView):
    permission_classes = [IsAuthenticated]
    cleared = True

    def post(self, request, pk):
        clearance = _manageable_or_404(request.user, pk)
        if not clearance:
            return _denied()
        remarks = str(request.data.get('remarks', ''))[:1000]
        return Response(_serialize(services.set_decision(clearance, request.user, self.cleared, remarks)))


class ApproveClearanceView(_DecisionView):
    cleared = True


class RejectClearanceView(_DecisionView):
    cleared = False


class CalculateAllClearancesView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        course_id = request.data.get('course_id')
        if not course_id:
            return Response({'error': 'course_id is required'}, status=status.HTTP_400_BAD_REQUEST)
        if not _can_manage(request.user, course_id):
            return _denied()
        course = get_object_or_404(Course, id=course_id)
        results = services.calculate_for_course(course, request.data.get('semester'), request.data.get('academic_year'))
        return Response({'count': len(results), 'clearances': [_serialize(c) for c in results]})


class GenerateClearancesView(CalculateAllClearancesView):
    pass


class ClearanceReportView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        course_id = request.query_params.get('course')
        if not course_id or not _can_manage(request.user, course_id):
            return _denied()
        if not has_paid_features(request.user, course_id):
            return downloads_need_plan()
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="exam_clearance_{course_id}.csv"'
        writer = csv.writer(response)
        writer.writerow(['Matric Number', 'Name', 'Sessions', 'Attended', 'Attendance %', 'Status'])
        for c in _base_qs().filter(course_id=course_id).order_by('student__full_name')[:MAX_ROWS]:
            writer.writerow(safe_row([c.student.matric_number or '', c.student.full_name, c.total_sessions, c.attended_sessions, float(c.attendance_percentage), c.status]))
        return response


class GenerateClearanceCertificateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        return Response(NOT_IMPLEMENTED, status=status.HTTP_501_NOT_IMPLEMENTED)
