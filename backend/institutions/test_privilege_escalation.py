from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient

from institutions.models import User, UserRole


class OnboardingRoleEscalationTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.student = User.objects.create_user(
            email='stu@t.com', password='Str0ng-Pass-123', full_name='S', role=UserRole.STUDENT, email_verified=True,
        )
        self.client.force_authenticate(self.student)

    def _onboard(self, **payload):
        return self.client.post('/api/auth/onboarding/', payload, format='json')

    def test_cannot_self_assign_admin(self):
        res = self._onboard(role='ADMIN')
        self.assertEqual(res.status_code, 400)
        self.student.refresh_from_db()
        self.assertEqual(self.student.role, UserRole.STUDENT)

    def test_cannot_self_assign_class_rep(self):
        self.assertEqual(self._onboard(role='CLASS_REP').status_code, 400)

    def test_can_choose_lecturer_during_first_onboarding(self):
        res = self._onboard(role='LECTURER')
        self.assertEqual(res.status_code, 200)

    def test_role_locked_after_onboarding(self):
        self.assertEqual(self._onboard(role='STUDENT').status_code, 200)
        self.assertEqual(self._onboard(role='LECTURER').status_code, 400)

    def test_admin_role_cannot_be_changed_by_self(self):
        admin = User.objects.create_user(email='ad@t.com', password='Str0ng-Pass-123', full_name='A', role=UserRole.ADMIN, email_verified=True)
        self.client.force_authenticate(admin)
        self.assertEqual(self._onboard(role='STUDENT').status_code, 400)

    def test_user_viewset_not_available_to_students(self):
        self.assertEqual(self.client.get('/api/users/').status_code, 403)
        self.assertEqual(self.client.patch(f'/api/users/{self.student.id}/', {'role': 'ADMIN'}, format='json').status_code, 403)


class ConcurrencyGuardTests(TestCase):
    def setUp(self):
        from institutions.models import College, Course, Department, Institution
        cache.clear()
        inst = Institution.objects.create(full_name='U', short_name='U', abbreviation='U', country='T', state_province='T', city='T', address='T')
        college = College.objects.create(institution=inst, name='C', code='C', abbreviation='C')
        dept = Department.objects.create(college=college, institution=inst, name='D', code='D', abbreviation='D')
        lecturer = User.objects.create_user(email='l@t.com', password='Str0ng-Pass-123', full_name='L', role=UserRole.LECTURER, institution=inst, email_verified=True)
        self.course = Course.objects.create(code='C1', title='c', lecturer=lecturer)
        self.course.department.add(dept)
        self.student = User.objects.create_user(email='s@t.com', password='Str0ng-Pass-123', full_name='S', role=UserRole.STUDENT, institution=inst, email_verified=True)
        self.client = APIClient()
        self.client.force_authenticate(self.student)

    def test_enrol_integrity_race_returns_400_not_500(self):
        from unittest.mock import patch
        from django.db.utils import IntegrityError
        with patch('institutions.views.CourseEnrollment.objects.create', side_effect=IntegrityError('dup')):
            res = self.client.post('/api/course-enrollments/enroll/', {'course_id': str(self.course.id)}, format='json')
        self.assertEqual(res.status_code, 400)

    def test_broadcast_uses_bulk_insert(self):
        from django.db import connection
        from django.test.utils import CaptureQueriesContext
        from notifications.models import Notification
        admin = User.objects.create_user(email='a@t.com', password='Str0ng-Pass-123', full_name='A', role=UserRole.ADMIN, email_verified=True)
        for i in range(30):
            User.objects.create_user(email=f'u{i}@t.com', password='Str0ng-Pass-123', full_name='U', role=UserRole.STUDENT, email_verified=True)
        self.client.force_authenticate(admin)
        with CaptureQueriesContext(connection) as ctx:
            res = self.client.post('/api/notifications/broadcast/', {'title': 't', 'message': 'm', 'notification_type': 'SYSTEM'}, format='json')
        self.assertEqual(res.status_code, 200)
        inserts = [q for q in ctx.captured_queries if q['sql'].startswith('INSERT INTO "notifications')]
        self.assertLessEqual(len(inserts), 2)
        self.assertGreaterEqual(Notification.objects.count(), 30)

    def test_attendance_export_query_count_does_not_scale_with_students(self):
        import datetime
        from django.db import connection
        from django.test.utils import CaptureQueriesContext
        from django.utils import timezone
        from institutions.models import AttendanceSession, CourseEnrollment
        from reports.export_services import generate_attendance_csv
        for i in range(3):
            AttendanceSession.objects.create(course=self.course, is_active=False, start_time=timezone.now() - datetime.timedelta(days=i + 1), end_time=timezone.now() - datetime.timedelta(days=i + 1) + datetime.timedelta(hours=1))
        def measure(extra):
            for i in range(extra):
                st = User.objects.create_user(email=f'x{extra}-{i}-{User.objects.count()}@t.com', password='Str0ng-Pass-123', full_name='X', role=UserRole.STUDENT, email_verified=True)
                CourseEnrollment.objects.create(student=st, course=self.course, is_active=True)
            with CaptureQueriesContext(connection) as ctx:
                generate_attendance_csv(self.course.id)
            return len(ctx.captured_queries)
        small = measure(2)
        large = measure(20)
        self.assertEqual(small, large)
