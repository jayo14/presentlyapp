from decimal import Decimal

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from institutions.models import Attendance, AttendanceSession, CourseEnrollment
from .models import ExamClearance, ExamClearanceStatus


def attendance_counts(course, student):
    sessions = AttendanceSession.objects.filter(course=course, start_time__lte=timezone.now())
    total = sessions.count()
    attended = Attendance.objects.filter(session__in=sessions, student=student, status='PRESENT').count()
    return total, attended


def get_or_create_clearance(student, course, semester=None, academic_year=None):
    clearance, _ = ExamClearance.objects.get_or_create(
        student=student,
        course=course,
        semester=semester or None,
        academic_year=academic_year or None,
        defaults={'minimum_attendance_required': Decimal(str(settings.EXAM_CLEARANCE_THRESHOLD))},
    )
    return clearance


def recalculate(clearance):
    """Refresh attendance metrics and status. A manual approval or rejection is kept until recalculated."""
    clearance.total_sessions, clearance.attended_sessions = attendance_counts(clearance.course, clearance.student)
    clearance.check_clearance_status()
    clearance.clearance_date = timezone.now() if clearance.is_cleared else None
    clearance.cleared_by = None
    clearance.save(update_fields=['total_sessions', 'attended_sessions', 'clearance_date', 'cleared_by', 'updated_at'])
    return clearance


def calculate_for_course(course, semester=None, academic_year=None):
    enrollments = CourseEnrollment.objects.filter(course=course, is_active=True).select_related('student')
    results = []
    with transaction.atomic():
        for enrollment in enrollments:
            clearance = get_or_create_clearance(enrollment.student, course, semester, academic_year)
            results.append(recalculate(clearance))
    return results


def set_decision(clearance, approver, cleared, remarks=''):
    clearance.is_cleared = cleared
    clearance.status = ExamClearanceStatus.CLEARED if cleared else ExamClearanceStatus.NOT_CLEARED
    clearance.cleared_by = approver
    clearance.clearance_date = timezone.now() if cleared else None
    if remarks:
        clearance.remarks = remarks
    clearance.save(update_fields=['is_cleared', 'status', 'cleared_by', 'clearance_date', 'remarks', 'updated_at'])
    return clearance
