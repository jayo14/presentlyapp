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


@override_settings(RATELIMIT_ENABLE=False)
class PasswordResetTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.client.defaults['HTTP_X_FORWARDED_PROTO'] = 'https'
        self.user = User.objects.create_user(email='reset@test.com', password='Old-Str0ng-Pass-1', full_name='Reset User')

    def test_unknown_email_gets_same_response_as_known(self):
        from unittest.mock import patch
        with patch('institutions.views.send_reset_password_email'):
            known = self.client.post('/api/auth/password-reset/request/', {'email': 'reset@test.com'}, format='json')
            unknown = self.client.post('/api/auth/password-reset/request/', {'email': 'ghost@test.com'}, format='json')
        self.assertEqual(known.status_code, 200)
        self.assertEqual(unknown.status_code, 200)

    def test_reset_revokes_existing_refresh_tokens(self):
        from django.contrib.auth.tokens import default_token_generator
        from django.utils.encoding import force_bytes
        from django.utils.http import urlsafe_base64_encode
        from rest_framework_simplejwt.tokens import RefreshToken
        from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken

        RefreshToken.for_user(self.user)
        response = self.client.post('/api/auth/password-reset/confirm/', {
            'uid': urlsafe_base64_encode(force_bytes(self.user.pk)),
            'token': default_token_generator.make_token(self.user),
            'new_password': 'Brand-New-Str0ng-Pass-9',
        }, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(BlacklistedToken.objects.filter(token__user=self.user).count(), 1)


@override_settings(RATELIMIT_ENABLE=False)
class GoogleAuthTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.client.defaults['HTTP_X_FORWARDED_PROTO'] = 'https'

    def _login(self, claims):
        from unittest.mock import patch
        with patch('institutions.views.initialize_firebase'), \
                patch('institutions.views.firebase_auth.verify_id_token', return_value=claims):
            return self.client.post('/api/auth/google-auth/', {'id_token': 'tok'}, format='json')

    def test_unverified_google_email_is_rejected(self):
        User.objects.create_user(email='victim@test.com', password='Str0ng-Pass-123', full_name='Victim')
        response = self._login({'uid': 'u1', 'email': 'victim@test.com', 'email_verified': False})
        self.assertEqual(response.status_code, 403)

    def test_verified_google_email_logs_in_and_keeps_signup_method(self):
        User.objects.create_user(email='real@test.com', password='Str0ng-Pass-123', full_name='Real', signup_method='email')
        response = self._login({'uid': 'u2', 'email': 'real@test.com', 'email_verified': True})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(User.objects.get(email='real@test.com').signup_method, 'email')

    def test_disabled_account_cannot_sign_in(self):
        User.objects.create_user(email='off@test.com', password='Str0ng-Pass-123', full_name='Off', is_active=False)
        response = self._login({'uid': 'u3', 'email': 'off@test.com', 'email_verified': True})
        self.assertEqual(response.status_code, 403)


class DefaultPermissionTests(TestCase):
    def test_default_permission_requires_authentication(self):
        from django.conf import settings
        self.assertEqual(
            settings.REST_FRAMEWORK['DEFAULT_PERMISSION_CLASSES'],
            ('rest_framework.permissions.IsAuthenticated',),
        )

    def test_public_blog_listing_stays_public(self):
        client = APIClient()
        client.defaults['HTTP_X_FORWARDED_PROTO'] = 'https'
        for path in ('/api/blog/posts/', '/api/blog/tags/', '/api/blog/categories/'):
            self.assertEqual(client.get(path).status_code, 200, path)


class ApiDocsExposureTests(TestCase):
    def test_docs_hidden_unless_enabled(self):
        from django.conf import settings
        if settings.DEBUG or settings.ENABLE_API_DOCS:
            self.skipTest('API docs intentionally enabled')
        client = APIClient()
        client.defaults['HTTP_X_FORWARDED_PROTO'] = 'https'
        self.assertEqual(client.get('/api/swagger/').status_code, 404)
        self.assertEqual(client.get('/api/redoc/').status_code, 404)


class AllowedHostsTests(TestCase):
    def test_production_hosts_include_api_domain_and_no_wildcard(self):
        from django.conf import settings
        self.assertIn('api.getpresently.com.ng', settings.PRODUCTION_HOSTS)
        self.assertIn('getpresently.com.ng', settings.PRODUCTION_HOSTS)
        self.assertNotIn('*', settings.PRODUCTION_HOSTS)

    def test_api_domain_is_trusted_for_csrf(self):
        from django.conf import settings
        self.assertIn('https://api.getpresently.com.ng', settings.CSRF_TRUSTED_ORIGINS)


class CookieRefreshTokenTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.client.defaults['HTTP_X_FORWARDED_PROTO'] = 'https'
        self.user = User.objects.create_user(email='cookie@example.com', password='Str0ng-Pass-123', full_name='C U', email_verified=True)

    def _login(self, **headers):
        return self.client.post('/api/auth/login/', {'email': 'cookie@example.com', 'password': 'Str0ng-Pass-123'}, format='json', **headers)

    def test_cookie_mode_hides_refresh_from_body(self):
        res = self._login(HTTP_X_TOKEN_DELIVERY='cookie')
        self.assertEqual(res.status_code, 200)
        self.assertNotIn('refresh', res.data['tokens'])
        self.assertIn('access', res.data['tokens'])
        morsel = res.cookies['presently_refresh']
        self.assertTrue(morsel['httponly'])
        self.assertEqual(morsel['path'], '/api/auth/')

    def test_default_mode_keeps_refresh_in_body(self):
        res = self._login()
        self.assertIn('refresh', res.data['tokens'])
        self.assertNotIn('presently_refresh', res.cookies)

    def test_refresh_uses_cookie_and_rotates(self):
        self._login(HTTP_X_TOKEN_DELIVERY='cookie')
        first = self.client.cookies['presently_refresh'].value
        res = self.client.post('/api/auth/token/refresh/', {}, format='json', HTTP_X_TOKEN_DELIVERY='cookie')
        self.assertEqual(res.status_code, 200)
        self.assertIn('access', res.data)
        self.assertNotIn('refresh', res.data)
        self.assertNotEqual(res.cookies['presently_refresh'].value, first)

    def test_refresh_without_cookie_is_rejected(self):
        res = self.client.post('/api/auth/token/refresh/', {}, format='json', HTTP_X_TOKEN_DELIVERY='cookie')
        self.assertEqual(res.status_code, 400)

    def test_logout_clears_cookie_and_blacklists(self):
        self._login(HTTP_X_TOKEN_DELIVERY='cookie')
        res = self.client.post('/api/auth/logout/', {}, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.cookies['presently_refresh'].value, '')
        res = self.client.post('/api/auth/token/refresh/', {}, format='json', HTTP_X_TOKEN_DELIVERY='cookie')
        self.assertIn(res.status_code, (400, 401))
