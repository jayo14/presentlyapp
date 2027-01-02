import datetime
from unittest.mock import patch

from django.core.cache import cache
from django.test import TestCase
from django.utils import timezone

from institutions.models import (
    AttendanceSession, College, Course, CourseEnrollment, Department, Institution, User, UserRole,
)
from institutions.tasks.session_tasks import notify_session_created_task
from notifications.models import Notification, NotificationPreference


class SessionNotificationTaskTests(TestCase):
    def setUp(self):
        cache.clear()
        inst = Institution.objects.create(
            full_name="Test University", short_name="TU", abbreviation="TU",
            country="NG", state_province="Osun", city="Ile-Ife", address="Test",
        )
        college = College.objects.create(institution=inst, name="Science", code="COS", abbreviation="COS")
        dept = Department.objects.create(
            college=college, institution=inst, name="CS", code="CSC", abbreviation="CSC",
        )
        lecturer = User.objects.create_user(
            email="lec@test.com", password="password", full_name="Lec Turer", role=UserRole.LECTURER,
        )
        self.course = Course.objects.create(code="CSC101", title="Intro", lecturer=lecturer)
        self.course.department.add(dept)
        self.students = [
            User.objects.create_user(
                email="s{}@test.com".format(i), password="password",
                full_name="Student {}".format(i), role=UserRole.STUDENT,
            )
            for i in range(3)
        ]
        for student in self.students:
            CourseEnrollment.objects.create(student=student, course=self.course, is_active=True)
        self.session = AttendanceSession.objects.create(
            course=self.course,
            start_time=timezone.now(),
            end_time=timezone.now() + datetime.timedelta(hours=1),
            is_active=True,
        )

    def test_notifies_every_enrolled_student_once(self):
        with patch('notifications.services.NotificationService.send_push_notification') as push, \
                patch('utils.email.send_session_live_email') as email:
            sent = notify_session_created_task.apply(args=[self.session.id]).get()
        self.assertEqual(sent, 3)
        self.assertEqual(Notification.objects.count(), 3)
        self.assertEqual(push.call_count, 3)
        self.assertEqual(email.call_count, 3)

    def test_one_failing_email_does_not_block_others(self):
        with patch('notifications.services.NotificationService.send_push_notification'), \
                patch('utils.email.send_session_live_email', side_effect=[RuntimeError('smtp'), None, None]) as email:
            notify_session_created_task.apply(args=[self.session.id]).get()
        self.assertEqual(email.call_count, 3)
        self.assertEqual(Notification.objects.count(), 3)

    def test_students_who_turned_off_emails_still_get_the_notification(self):
        NotificationPreference.objects.create(user=self.students[0], email_notifications=False)
        with patch('notifications.services.NotificationService.send_push_notification') as push, \
                patch('utils.email.send_session_live_email') as email:
            notify_session_created_task.apply(args=[self.session.id]).get()
        self.assertEqual({call.kwargs['to'] for call in email.call_args_list}, {'s1@test.com', 's2@test.com'})
        self.assertEqual(push.call_count, 3)
        self.assertEqual(Notification.objects.count(), 3)

    def test_missing_session_is_a_noop(self):
        self.assertEqual(notify_session_created_task.apply(args=[999999]).get(), 0)


class PublicSessionViewTests(SessionNotificationTaskTests):
    def test_public_get_exposes_only_minimal_fields(self):
        from rest_framework.test import APIClient
        client = APIClient()
        client.defaults['HTTP_X_FORWARDED_PROTO'] = 'https'
        response = client.get('/api/check-in/{}/'.format(self.session.session_code))
        self.assertEqual(response.status_code, 200)
        data = response.json()['session']
        self.assertEqual(data['course_code'], 'CSC101')
        for leaked in ('lecturer_coordinates', 'qr_code_data', 'qr_code_url',
                       'latitude', 'longitude', 'venue_details', 'attendee_count'):
            self.assertNotIn(leaked, data)


class EndSessionTests(SessionNotificationTaskTests):
    def test_end_session_does_not_crash_and_flags_low_attendance(self):
        from rest_framework.test import APIClient
        client = APIClient()
        client.defaults['HTTP_X_FORWARDED_PROTO'] = 'https'
        client.force_authenticate(user=self.course.lecturer)
        response = client.post('/api/sessions/{}/end/'.format(self.session.id))
        self.assertEqual(response.status_code, 200)
        self.session.refresh_from_db()
        self.assertFalse(self.session.is_active)
        self.assertFalse(self.session.is_valid)
