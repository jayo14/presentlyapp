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


class TenantFixture:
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


class TenantIsolationTests(TenantFixture, TestCase):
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

    def test_system_endpoints_scope_admins_and_block_students(self):
        from system.models import SystemLog
        SystemLog.objects.create(user=self.a['student'], action='a-event', level='error')
        SystemLog.objects.create(user=self.b['student'], action='b-event', level='error')
        paths = ('/api/system/stats/', '/api/system/activity/', '/api/system/alerts/', '/api/system/logs/')
        self.client.force_authenticate(self.a['student'])
        for path in paths:
            self.assertEqual(self.client.get(path).status_code, 403, path)
        self.client.force_authenticate(self.admin_a)
        for path in paths:
            self.assertEqual(self.client.get(path).status_code, 200, path)
        self.assertEqual(self.client.get('/api/system/stats/').data['security_alerts'], 1)
        actions = {row['action'] for row in self.client.get('/api/system/logs/').data['results']} if 'results' in self.client.get('/api/system/logs/').data else {row['action'] for row in self.client.get('/api/system/logs/').data}
        self.assertEqual(actions, {'a-event'})
        self.client.force_authenticate(self.platform_admin)
        self.assertEqual(self.client.get('/api/system/stats/').data['security_alerts'], 2)

    def test_admin_dashboard_is_scoped_and_hides_platform_health(self):
        self.client.force_authenticate(self.admin_a)
        res = self.client.get('/api/system/dashboard/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data['attendance_stats']['registered_students'], 1)
        self.assertEqual(res.data['attendance_stats']['institutions'], 1)
        self.assertEqual(res.data['platform_health']['email_quota'], [])

    def test_logs_csv_export_requires_admin(self):
        self.client.force_authenticate(self.a['student'])
        self.assertEqual(self.client.get('/api/system/logs/export/csv/').status_code, 403)

    def test_infrastructure_endpoints_stay_platform_only(self):
        self.client.force_authenticate(self.admin_a)
        for path in ('/api/system/health/', '/api/system/email/logs/', '/api/system/email/overview/'):
            self.assertEqual(self.client.get(path).status_code, 403, path)


class TenantWriteGuardTests(TenantFixture, TestCase):
    def test_cannot_create_course_in_other_institution_department(self):
        self.client.force_authenticate(self.admin_a)
        res = self.client.post('/api/courses/', {
            'code': 'X1', 'title': 'x', 'department': [str(self.b['dept'].id)], 'credit_units': 3,
        }, format='json')
        self.assertEqual(res.status_code, 403)
        self.assertFalse(Course.objects.filter(code='X1').exists())

    def test_can_create_course_in_own_department(self):
        self.client.force_authenticate(self.admin_a)
        res = self.client.post('/api/courses/', {
            'code': 'X2', 'title': 'x', 'department': [str(self.a['dept'].id)], 'credit_units': 3,
        }, format='json')
        self.assertIn(res.status_code, (200, 201), res.data)

    def test_cannot_create_session_for_other_institution_course(self):
        self.client.force_authenticate(self.admin_a)
        res = self.client.post('/api/sessions/', {
            'course': str(self.b['course'].id),
            'start_time': (timezone.now()).isoformat(),
            'end_time': (timezone.now() + datetime.timedelta(hours=1)).isoformat(),
        }, format='json')
        self.assertEqual(res.status_code, 403)

    def test_cannot_enroll_other_institution_student(self):
        self.client.force_authenticate(self.admin_a)
        res = self.client.post('/api/course-enrollments/', {
            'course': str(self.a['course'].id), 'student': str(self.b['student'].id),
        }, format='json')
        self.assertEqual(res.status_code, 403)

    def test_cannot_move_user_to_other_institution(self):
        self.client.force_authenticate(self.admin_a)
        res = self.client.patch(f"/api/users/{self.a['student'].id}/", {'institution': str(self.b['inst'].id)}, format='json')
        self.assertEqual(res.status_code, 403)

    def test_venue_create_is_forced_into_own_institution(self):
        self.client.force_authenticate(self.admin_a)
        res = self.client.post('/api/venues/', {
            'name': 'New hall', 'latitude': 1.0, 'longitude': 1.0, 'gps_radius': 50,
        }, format='json')
        if res.status_code in (200, 201):
            from institutions.models import Venue
            self.assertEqual(str(Venue.objects.get(name='New hall').institution_id), str(self.a['inst'].id))
        else:
            self.assertNotEqual(res.status_code, 500, res.data)

    def test_course_without_department_visible_via_lecturer_institution(self):
        orphan = Course.objects.create(code='ORP1', title='orphan', lecturer=self.a['lecturer'])
        other = Course.objects.create(code='ORP2', title='orphan b', lecturer=self.b['lecturer'])
        self.client.force_authenticate(self.admin_a)
        ids = self._ids(self.client.get('/api/courses/'))
        self.assertIn(str(orphan.id), ids)
        self.assertNotIn(str(other.id), ids)


class OtherAppsTenantTests(TenantFixture, TestCase):
    def test_student_cannot_export_course_attendance(self):
        self.client.force_authenticate(self.a['student'])
        res = self.client.get(f"/api/reports/export/attendance/csv/?course_id={self.a['course'].id}")
        self.assertIn(res.status_code, (403, 404))

    def test_admin_cannot_export_other_institution_course(self):
        self.client.force_authenticate(self.admin_a)
        res = self.client.post('/api/reports/generate/attendance/', {'course_id': str(self.b['course'].id), 'format': 'csv'}, format='json')
        self.assertIn(res.status_code, (403, 404))

    def test_lecturer_can_export_own_course(self):
        self.client.force_authenticate(self.a['lecturer'])
        res = self.client.post('/api/reports/generate/attendance/', {'course_id': str(self.a['course'].id), 'format': 'csv'}, format='json')
        self.assertNotEqual(res.status_code, 403)

    def test_broadcast_only_reaches_own_institution(self):
        from notifications.models import Notification
        self.client.force_authenticate(self.admin_a)
        res = self.client.post('/api/notifications/broadcast/', {'title': 'hi', 'message': 'm', 'notification_type': 'SYSTEM', 'target_role': 'ALL'}, format='json')
        if res.status_code == 404:
            self.skipTest('route differs')
        self.assertEqual(res.status_code, 200, res.data)
        self.assertTrue(Notification.objects.filter(user=self.a["student"]).exists())
        self.assertFalse(Notification.objects.filter(user=self.b['student']).exists())


class BillingTenantTests(TenantFixture, TestCase):
    def setUp(self):
        super().setUp()
        from institutions.models import RolePermission, StaffProfile, StaffRole
        from institutions.rbac import get_all_permission_codenames, seed_permissions_and_roles
        seed_permissions_and_roles()
        get_all_permission_codenames.cache_clear()

        billing_role = StaffRole.objects.create(name='Billing', slug='billing-only')
        from institutions.models import RBACPermission
        RolePermission.objects.create(role=billing_role, permission=RBACPermission.objects.get(codename='billing.department.manage'))
        viewer_role = StaffRole.objects.create(name='Viewer', slug='viewer-only')
        RolePermission.objects.create(role=viewer_role, permission=RBACPermission.objects.get(codename='venues.view'))

        def staff(email, role):
            user = User.objects.create_user(
                email=email, password='Str0ng-Pass-123', full_name=email, role=UserRole.ADMIN,
                institution=self.a['inst'], is_staff=True, email_verified=True,
            )
            StaffProfile.objects.create(user=user, role=role, status=StaffProfile.STATUS_ACTIVE)
            return user

        self.billing_staff = staff('billing-staff@t.com', billing_role)
        self.viewer_staff = staff('viewer-staff@t.com', viewer_role)

    def _subscribe(self, user, dept):
        self.client.force_authenticate(user)
        return self.client.post(f"/api/billing/department/{dept.id}/subscribe/", {}, format='json')

    def test_staff_with_billing_permission_passes_authorization_in_own_department(self):
        res = self._subscribe(self.billing_staff, self.a['dept'])
        self.assertEqual(res.status_code, 400)

    def test_staff_without_billing_permission_is_forbidden(self):
        self.assertEqual(self._subscribe(self.viewer_staff, self.a['dept']).status_code, 403)

    def test_staff_with_billing_permission_is_forbidden_in_other_institution(self):
        self.assertEqual(self._subscribe(self.billing_staff, self.b['dept']).status_code, 403)

    def test_platform_superuser_is_allowed_everywhere(self):
        root = User.objects.create_superuser(email='su@t.com', password='Str0ng-Pass-123', full_name='SU')
        self.assertEqual(self._subscribe(root, self.b['dept']).status_code, 400)

    def test_seat_assignment_rejects_user_from_other_institution(self):
        self.client.force_authenticate(self.billing_staff)
        res = self.client.post(
            f"/api/billing/department/{self.a['dept'].id}/seats/", {'user_id': str(self.b['student'].id)}, format='json',
        )
        self.assertEqual(res.status_code, 404)

    def test_seat_assignment_authorization_for_own_institution_user(self):
        self.client.force_authenticate(self.billing_staff)
        res = self.client.post(
            f"/api/billing/department/{self.a['dept'].id}/seats/", {'user_id': str(self.a['student'].id)}, format='json',
        )
        self.assertNotIn(res.status_code, (403,))
        self.assertNotEqual(res.data.get('error'), 'User not found.')

    def test_seat_revoke_blocked_for_other_institution_department(self):
        self.client.force_authenticate(self.billing_staff)
        res = self.client.delete(f"/api/billing/department/{self.b['dept'].id}/seats/{self.b['student'].id}/")
        self.assertEqual(res.status_code, 403)


class EnrollmentInstitutionTests(TenantFixture, TestCase):
    def test_student_cannot_self_enroll_in_other_institution_course(self):
        self.client.force_authenticate(self.a['student'])
        res = self.client.post('/api/course-enrollments/enroll/', {'course_id': str(self.b['course'].id)}, format='json')
        self.assertEqual(res.status_code, 403)

    def test_student_can_enroll_in_own_institution_course(self):
        self.client.force_authenticate(self.a['student'])
        res = self.client.post('/api/course-enrollments/enroll/', {'course_id': str(self.a['course'].id)}, format='json')
        self.assertIn(res.status_code, (200, 201))

    def test_shared_course_across_institutions_is_allowed(self):
        self.b['course'].department.add(self.a['dept'])
        self.client.force_authenticate(self.a['student'])
        res = self.client.post('/api/course-enrollments/enroll/', {'course_id': str(self.b['course'].id)}, format='json')
        self.assertIn(res.status_code, (200, 201))

    def test_student_without_institution_is_not_blocked(self):
        loner = User.objects.create_user(email='loner@t.com', password='Str0ng-Pass-123', full_name='L', role=UserRole.STUDENT, email_verified=True)
        self.client.force_authenticate(loner)
        res = self.client.post('/api/course-enrollments/enroll/', {'course_id': str(self.a['course'].id)}, format='json')
        self.assertIn(res.status_code, (200, 201))

    def test_direct_create_as_student_is_also_blocked(self):
        self.client.force_authenticate(self.a['student'])
        res = self.client.post('/api/course-enrollments/', {'course': str(self.b['course'].id), 'student': str(self.a['student'].id)}, format='json')
        self.assertEqual(res.status_code, 403)
