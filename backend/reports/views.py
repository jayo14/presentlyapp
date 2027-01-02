from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.core.exceptions import ValidationError
from django.http import HttpResponse
from .export_services import generate_attendance_csv, generate_attendance_excel, generate_attendance_pdf


def _not_implemented():
    return Response(
        {'error': 'This report feature is not available yet.', 'code': 'NOT_IMPLEMENTED'},
        status=501,
    )


class ReportListView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        return Response({'reports': []})


class ReportDetailView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request, pk):
        return _not_implemented()


class DownloadReportView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request, pk):
        return _not_implemented()


class DeleteReportView(APIView):
    permission_classes = [IsAuthenticated]
    def delete(self, request, pk):
        return _not_implemented()


from billing.services import downloads_need_plan, has_paid_features
from utils.tenancy import user_can_manage_course as _user_can_export_course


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
        if not has_paid_features(request.user, course_id):
            return downloads_need_plan()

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
        return _not_implemented()


class GenerateSessionReportView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        return _not_implemented()


class GenerateStudentReportView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        return _not_implemented()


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
        if not has_paid_features(request.user, course_id):
            return downloads_need_plan()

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
        return _not_implemented()


class ScheduledReportListView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        return Response({'scheduled_reports': []})


class CreateScheduledReportView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        return _not_implemented()


class ScheduledReportDetailView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request, pk):
        return _not_implemented()


class ToggleScheduledReportView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request, pk):
        return _not_implemented()


class QuickExportAttendanceView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        return _not_implemented()


class QuickExportStudentsView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        return _not_implemented()


class ExportAttendanceView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, fmt):
        course_id = request.query_params.get('course_id')
        date_from = request.query_params.get('date_from')
        date_to = request.query_params.get('date_to')

        if not course_id:
            return Response({'error': 'course_id is required'}, status=400)

        if not _user_can_export_course(request.user, course_id):
            return Response({'error': 'You do not have access to this course.'}, status=403)
        if not has_paid_features(request.user, course_id):
            return downloads_need_plan()

        try:
            resp = _export_attendance_response(course_id, fmt, date_from, date_to)
            if resp is None:
                return Response({'error': 'Invalid format'}, status=400)
            return resp
        except Exception:
            return Response({'error': 'Failed to generate export. Please try again.'}, status=500)
