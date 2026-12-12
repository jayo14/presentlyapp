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


@override_settings(RATELIMIT_ENABLE=False)
class OtpAttemptLimitTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.client.defaults['HTTP_X_FORWARDED_PROTO'] = 'https'
        self.user = User.objects.create_user(email='otp@test.com', password='Str0ng-Pass-123', full_name='Otp User')
        from institutions.models import EmailVerificationOTP
        self.otp = EmailVerificationOTP.create_otp(self.user)

    def _verify(self, code):
        return self.client.post(
            '/api/auth/email-verification/verify/',
            {'email': 'otp@test.com', 'otp': code},
            format='json',
        )

    def test_otp_locked_after_five_wrong_guesses(self):
        wrong = '000000' if self.otp.otp != '000000' else '111111'
        for _ in range(5):
            self.assertEqual(self._verify(wrong).status_code, 400)
        response = self._verify(self.otp.otp)
        self.assertEqual(response.status_code, 429)
        self.user.refresh_from_db()
        self.assertFalse(self.user.email_verified)

    def test_correct_otp_verifies_before_limit(self):
        response = self._verify(self.otp.otp)
        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertTrue(self.user.email_verified)

    def test_unknown_email_is_not_disclosed(self):
        response = self.client.post(
            '/api/auth/email-verification/verify/',
            {'email': 'nobody@test.com', 'otp': '123456'},
            format='json',
        )
        self.assertEqual(response.status_code, 400)
