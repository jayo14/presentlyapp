import datetime

from django.core.cache import cache
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from institutions.models import (
    AttendanceSession, College, Course, Department, Institution, User, UserRole, Venue,
)


def make_tenant(code):
    inst = Institution.objects.create(full_name=f'{code} University', short_name=code, abbreviation=code, country='T', state_province='T', city='T', address='T')
    college = College.objects.create(institution=inst, name=f'{code} College', code=f'{code}C', abbreviation=f'{code}C')
    dept = Department.objects.create(college=college, institution=inst, name=f'{code} Dept', code=f'{code}D', abbreviation=f'{code}D')
    lecturer = User.objects.create_user(email=f'lec-{code}@t.com', password='Str0ng-Pass-123', full_name=f'Lec {code}', role=UserRole.LECTURER, institution=inst, email_verified=True)
    course = Course.objects.create(code=f'{code}101', title=f'{code} course', lecturer=lecturer)
    course.department.add(dept)
    venue = Venue.objects.create(institution=inst, name=f'{code} hall', latitude=10.0, longitude=10.0, gps_radius=50)
    session = AttendanceSession.objects.create(
        course=course, venue=venue, is_active=True, latitude=10.0, longitude=10.0, location_radius=50,
        start_time=timezone.now() - datetime.timedelta(minutes=5), end_time=timezone.now() + datetime.timedelta(minutes=55),
    )
    student = User.objects.create_user(email=f'stu-{code}@t.com', password='Str0ng-Pass-123', full_name=f'Stu {code}', role=UserRole.STUDENT, institution=inst, email_verified=True)
    return dict(inst=inst, college=college, dept=dept, lecturer=lecturer, course=course, venue=venue, session=session, student=student)


class TenantIsolationTests(TestCase):
    def setUp(self):
        cache.clear()
        self.a = make_tenant('AAA')
        self.b = make_tenant('BBB')
        self.admin_a = User.objects.create_user(
            email='admin-a@t.com', password='Str0ng-Pass-123', full_name='Admin A',
            role=UserRole.ADMIN, institution=self.a['inst'], is_staff=True, email_verified=True,
        )
        self.platform_admin = User.objects.create_user(
            email='root@t.com', password='Str0ng-Pass-123', full_name='Root',
            role=UserRole.ADMIN, is_staff=True, email_verified=True,
        )
        self.client = APIClient()

    def _ids(self, response):
        data = response.data.get('results', response.data) if hasattr(response.data, 'get') else response.data
        return {str(row['id']) for row in data}

    def test_scoped_admin_lists_only_own_users(self):
        self.client.force_authenticate(self.admin_a)
        res = self.client.get('/api/users/?nopagination=true')
        self.assertEqual(res.status_code, 200)
        ids = self._ids(res)
        self.assertIn(str(self.a['student'].id), ids)
        self.assertNotIn(str(self.b['student'].id), ids)

    def test_scoped_admin_cannot_fetch_other_tenant_user(self):
        self.client.force_authenticate(self.admin_a)
        self.assertEqual(self.client.get(f"/api/users/{self.b['student'].id}/").status_code, 404)

    def test_scoped_admin_user_stats_are_scoped(self):
        self.client.force_authenticate(self.admin_a)
        data = self.client.get('/api/users/stats/').data['data']
        self.assertEqual(data['students'], 1)

    def test_scoped_admin_sees_only_own_courses_and_sessions(self):
        self.client.force_authenticate(self.admin_a)
        courses = self._ids(self.client.get('/api/courses/'))
        self.assertIn(str(self.a['course'].id), courses)
        self.assertNotIn(str(self.b['course'].id), courses)
        sessions = self._ids(self.client.get('/api/sessions/'))
        self.assertIn(str(self.a['session'].id), sessions)
        self.assertNotIn(str(self.b['session'].id), sessions)

    def test_scoped_admin_cannot_modify_other_tenant_course(self):
        self.client.force_authenticate(self.admin_a)
        res = self.client.patch(f"/api/courses/{self.b['course'].id}/", {'title': 'hijacked'}, format='json')
        self.assertEqual(res.status_code, 404)
        self.b['course'].refresh_from_db()
        self.assertNotEqual(self.b['course'].title, 'hijacked')

    def test_scoped_admin_cannot_modify_other_institution(self):
        self.client.force_authenticate(self.admin_a)
        res = self.client.patch(f"/api/institutions/{self.b['inst'].id}/", {'full_name': 'hijacked'}, format='json')
        self.assertEqual(res.status_code, 404)

    def test_platform_admin_sees_everything(self):
        self.client.force_authenticate(self.platform_admin)
        ids = self._ids(self.client.get('/api/users/?nopagination=true'))
        self.assertIn(str(self.a['student'].id), ids)
        self.assertIn(str(self.b['student'].id), ids)

    def test_admin_analytics_dashboard_scoped_and_admin_only(self):
        self.client.force_authenticate(self.admin_a)
        res = self.client.get('/api/analytics/dashboard/admin/')
        self.assertEqual(res.data['data']['users']['students'], 1)
        self.client.force_authenticate(self.a['student'])
        self.assertEqual(self.client.get('/api/analytics/dashboard/admin/').status_code, 403)

    def test_system_ops_endpoints_require_platform_admin(self):
        for user, expected in ((self.a['student'], 403), (self.admin_a, 403), (self.platform_admin, 200)):
            self.client.force_authenticate(user)
            for path in ('/api/system/stats/', '/api/system/activity/', '/api/system/alerts/', '/api/system/logs/'):
                self.assertEqual(self.client.get(path).status_code, expected, (user.email, path))
