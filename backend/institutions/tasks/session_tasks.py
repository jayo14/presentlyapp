import logging

from celery import shared_task
from django.conf import settings
from django.utils import timezone

from utils.tasks import IdempotentTask, task_idempotency_key

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=2, retry_backoff=True, retry_jitter=True, acks_late=True)
@IdempotentTask(
    key_func=lambda self, session_id: task_idempotency_key("notify_session_created", session_id),
    timeout=600,
)
def notify_session_created_task(self, session_id):
    from notifications.models import Notification, NotificationPreference, NotificationType
    from notifications.services import NotificationService
    from utils.email import send_session_live_email

    from ..models import AttendanceSession, CourseEnrollment

    session = AttendanceSession.objects.select_related('course', 'course__lecturer', 'venue').filter(pk=session_id).first()
    if session is None:
        return 0

    course = session.course
    lecturer_name = course.lecturer.full_name if course.lecturer else "Lecturer"
    venue_name = session.venue.name if session.venue else None
    data = {
        'session_id': str(session.id),
        'course_id': str(course.id),
        'course_code': course.code,
        'course_name': course.title,
        'session_code': session.session_code,
        'venue_name': venue_name,
        'start_time': session.start_time.isoformat(),
        'end_time': session.end_time.isoformat(),
    }
    title = f"New Session: {course.code}"
    message = (
        f"A new attendance session has been created for {course.title}. "
        f"Session starts at {session.start_time.strftime('%I:%M %p')}."
    )

    enrollments = CourseEnrollment.objects.filter(course=course, is_active=True).select_related('student')
    students = [enrollment.student for enrollment in enrollments]

    Notification.objects.bulk_create([
        Notification(
            user=student,
            title=title,
            message=message,
            notification_type=NotificationType.SESSION_STARTED,
            data=data,
        )
        for student in students
    ])

    no_email = set(
        NotificationPreference.objects.filter(
            user__in=students, email_notifications=False
        ).values_list('user_id', flat=True)
    )
    minutes_remaining = max(int((session.end_time - timezone.now()).total_seconds() // 60), 0)
    for student in students:
        try:
            NotificationService.send_push_notification(
                user=student,
                title=title,
                message=message,
                data=data,
                notification_type=NotificationType.SESSION_STARTED,
            )
            if student.pk in no_email:
                continue
            send_session_live_email(
                to=student.email,
                first_name=student.full_name.split(' ')[0],
                course_code=course.code,
                course_name=course.title,
                lecturer_name=lecturer_name,
                room_location=venue_name or "Main Hall",
                session_time=session.start_time.strftime('%I:%M %p'),
                minutes_remaining=minutes_remaining,
                closes_at=session.end_time.strftime('%I:%M %p'),
                mark_url=f"{settings.FRONTEND_URL}/check-in/{session.session_code}",
            )
        except Exception as exc:
            logger.error("Session notification failed for user %s: %s", student.pk, exc)

    return len(students)


@shared_task(bind=True, max_retries=2, retry_backoff=True, retry_jitter=True)
def send_attendance_confirmed_email_task(self, **email_kwargs):
    from utils.email import send_attendance_confirmed_email

    try:
        send_attendance_confirmed_email(**email_kwargs)
    except Exception as exc:
        logger.error("Attendance confirmation email failed: %s", exc)
        raise self.retry(exc=exc)
