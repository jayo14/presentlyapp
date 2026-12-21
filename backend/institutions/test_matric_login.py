from django.core.cache import cache
from rest_framework.test import APITestCase

from institutions.models import User, UserRole


class MatricLoginTests(APITestCase):
    def setUp(self):
        cache.clear()
        User.objects.create_user(
            email='ada@test.com', password='Passw0rd!x', full_name='Ada Obi',
            role=UserRole.STUDENT, matric_number='240303010090', email_verified=True,
        )

    def login(self, identifier, password='Passw0rd!x'):
        return self.client.post('/api/auth/login/', {'email': identifier, 'password': password}, format='json')

    def test_signs_in_with_matric_number_or_email(self):
        for identifier in ('240303010090', 'ada@test.com'):
            response = self.login(identifier)
            self.assertEqual(response.status_code, 200, response.data)
            self.assertEqual(response.data['user']['email'], 'ada@test.com')

    def test_rejects_wrong_password_and_unknown_matric(self):
        self.assertEqual(self.login('240303010090', 'nope').status_code, 400)
        self.assertEqual(self.login('999999').status_code, 400)
