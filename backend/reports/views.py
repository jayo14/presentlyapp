from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.core.exceptions import ValidationError
from django.http import HttpResponse
from .export_services import generate_attendance_csv, generate_attendance_excel, generate_attendance_pdf


class ReportListView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        return Response({'reports': []})


class ReportDetailView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request, pk):
        return Response({'id': pk, 'message': 'Report detail'})


class DownloadReportView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request, pk):
        return Response({'message': 'Report download', 'id': pk})


class DeleteReportView(APIView):
    permission_classes = [IsAuthenticated]
    def delete(self, request, pk):
        return Response({'message': 'Report deleted', 'id': pk})


def _user_can_export_course(user, course_id):
    from institutions.models import Course, UserRole
    from utils.tenancy import scope_courses

    if getattr(user, 'is_superuser', False):
        return True
    try:
        course = Course.objects.get(id=course_id)
    except (Course.DoesNotExist, ValueError, ValidationError):
        return False
    if user.role == UserRole.ADMIN:
        return scope_courses(Course.objects.filter(id=course.id), user).exists()
    if user.role in (UserRole.LECTURER, UserRole.CLASS_REP):
        return course.is_user_lecturer(user) or course.is_user_class_rep(user)
    return False


def _export_attendance_response(course_id, fmt, date_from=None, date_to=None):
    """Generate and return an HttpResponse with the attendance file."""
    if fmt == 'csv':
        content = generate_attendance_csv(course_id, date_from, date_to)
        resp = HttpResponse(content, content_type='text/csv')
        resp['Content-Disposition'] = f'attachment; filename="attendance_{course_id}.csv"'
        return resp
    elif fmt in ('excel', 'xlsx'):
        content = generate_attendance_excel(course_id, date_from, date_to)
        resp = HttpResponse(
            content,
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        )
        resp['Content-Disposition'] = f'attachment; filename="attendance_{course_id}.xlsx"'
        return resp
    elif fmt == 'pdf':
        content = generate_attendance_pdf(course_id, date_from, date_to)
        resp = HttpResponse(content, content_type='application/pdf')
        resp['Content-Disposition'] = f'attachment; filename="attendance_{course_id}.pdf"'
        return resp
    return None


class GenerateAttendanceReportView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        course_id = request.data.get('course_id')
        fmt = (request.data.get('format') or request.data.get('fmt') or 'pdf').lower()
        date_from = request.data.get('date_from')
        date_to = request.data.get('date_to')

        if not course_id:
            return Response({'error': 'course_id is required'}, status=400)

        if not _user_can_export_course(request.user, course_id):
            return Response({'error': 'You do not have access to this course.'}, status=403)

        try:
            resp = _export_attendance_response(course_id, fmt, date_from, date_to)
            if resp is None:
                return Response({'error': f'Unsupported format: {fmt}'}, status=400)
            return resp
        except Exception:
            return Response({'error': 'Failed to generate report. Please try again.'}, status=500)


class GenerateExamClearanceReportView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        return Response({'message': 'Exam clearance report generated'})


class GenerateSessionReportView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        return Response({'message': 'Session report generated'})


class GenerateStudentReportView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        return Response({'message': 'Student report generated'})


class GenerateCourseReportView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        course_id = request.data.get('course_id')
        fmt = (request.data.get('format') or request.data.get('fmt') or 'pdf').lower()
        date_from = request.data.get('date_from')
        date_to = request.data.get('date_to')

        if not course_id:
            return Response({'error': 'course_id is required'}, status=400)

        if not _user_can_export_course(request.user, course_id):
            return Response({'error': 'You do not have access to this course.'}, status=403)

        try:
            resp = _export_attendance_response(course_id, fmt, date_from, date_to)
            if resp is None:
                return Response({'error': f'Unsupported format: {fmt}'}, status=400)
            return resp
        except Exception:
            return Response({'error': 'Failed to generate report. Please try again.'}, status=500)


class GenerateDepartmentReportView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        return Response({'message': 'Department report generated'})


class ScheduledReportListView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        return Response({'scheduled_reports': []})


class CreateScheduledReportView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        return Response({'message': 'Scheduled report created'})


class ScheduledReportDetailView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request, pk):
        return Response({'id': pk, 'message': 'Scheduled report detail'})


class ToggleScheduledReportView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request, pk):
        return Response({'message': 'Scheduled report toggled', 'id': pk})


class QuickExportAttendanceView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        return Response({'message': 'Attendance exported'})


class QuickExportStudentsView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        return Response({'message': 'Students exported'})


class ExportAttendanceView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, format):
        course_id = request.query_params.get('course_id')
        date_from = request.query_params.get('date_from')
        date_to = request.query_params.get('date_to')

        if not course_id:
            return Response({'error': 'course_id is required'}, status=400)

        if not _user_can_export_course(request.user, course_id):
            return Response({'error': 'You do not have access to this course.'}, status=403)

        try:
            resp = _export_attendance_response(course_id, format, date_from, date_to)
            if resp is None:
                return Response({'error': 'Invalid format'}, status=400)
            return resp
        except Exception:
            return Response({'error': 'Failed to generate export. Please try again.'}, status=500)
