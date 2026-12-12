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
