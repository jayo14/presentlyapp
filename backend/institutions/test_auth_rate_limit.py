from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from institutions.models import User


@override_settings(RATELIMIT_ENABLE=True)
class LoginRateLimitTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.client.defaults['HTTP_X_FORWARDED_PROTO'] = 'https'
        User.objects.create_user(email='limit@test.com', password='Str0ng-Pass-123', full_name='Limit User')

    def test_login_is_throttled_after_repeated_failures(self):
        statuses = []
        for _ in range(12):
            response = self.client.post(
                '/api/auth/login/',
                {'email': 'limit@test.com', 'password': 'wrong-password'},
                format='json',
            )
            statuses.append(response.status_code)
        self.assertIn(429, statuses)
        self.assertEqual(statuses[0], 400)

    def test_valid_login_still_works_under_limit(self):
        response = self.client.post(
            '/api/auth/login/',
            {'email': 'limit@test.com', 'password': 'Str0ng-Pass-123'},
            format='json',
        )
        self.assertNotEqual(response.status_code, 429)
