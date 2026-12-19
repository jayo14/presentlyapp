import hashlib
from datetime import timedelta

from django.core import signing
from django.core.cache import cache
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import UserDevice
from institutions.models import StaffInvitation, User, UserRole


def _invite(email, raw_token='invite-token-123', **kwargs):
    defaults = dict(
        email=email,
        full_name='Invitee',
        token_hash=hashlib.sha256(raw_token.encode()).hexdigest(),
        expires_at=timezone.now() + timedelta(hours=24),
    )
    defaults.update(kwargs)
    return StaffInvitation.objects.create(**defaults)


class StaffAcceptInviteHardeningTests(TestCase):
    URL = '/api/auth/staff-invitations/accept/'

    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.client.defaults['HTTP_X_FORWARDED_PROTO'] = 'https'

    @override_settings(RATELIMIT_ENABLE=False)
    def test_deactivated_account_is_not_reactivated_by_invite(self):
        user = User.objects.create_user(
            email='banned@example.com', password='Old-Pass-12345', full_name='Banned', is_active=False
        )
        _invite('banned@example.com')

        response = self.client.post(self.URL, {'token': 'invite-token-123', 'password': 'Brand-New-Pass-987'}, format='json')

        self.assertEqual(response.status_code, 403)
        user.refresh_from_db()
        self.assertFalse(user.is_active)
        self.assertTrue(user.check_password('Old-Pass-12345'))
        self.assertEqual(StaffInvitation.objects.get().status, StaffInvitation.STATUS_PENDING)

    @override_settings(RATELIMIT_ENABLE=False)
    def test_valid_invite_still_creates_admin(self):
        _invite('newstaff@example.com')

        response = self.client.post(self.URL, {'token': 'invite-token-123', 'password': 'Brand-New-Pass-987'}, format='json')

        self.assertEqual(response.status_code, 200)
        user = User.objects.get(email='newstaff@example.com')
        self.assertEqual(user.role, UserRole.ADMIN)
        self.assertEqual(StaffInvitation.objects.get().status, StaffInvitation.STATUS_ACCEPTED)

    @override_settings(RATELIMIT_ENABLE=False)
    def test_invite_cannot_be_accepted_twice(self):
        _invite('once@example.com')
        payload = {'token': 'invite-token-123', 'password': 'Brand-New-Pass-987'}
        self.assertEqual(self.client.post(self.URL, payload, format='json').status_code, 200)
        self.assertEqual(self.client.post(self.URL, payload, format='json').status_code, 400)

    @override_settings(RATELIMIT_ENABLE=True)
    def test_token_guessing_is_throttled(self):
        statuses = [
            self.client.post(self.URL, {'token': f'guess-{i}', 'password': 'Brand-New-Pass-987'}, format='json').status_code
            for i in range(15)
        ]
        self.assertEqual(statuses[0], 400)
        self.assertIn(429, statuses)


class VerifyResetTokenThrottleTests(TestCase):
    @override_settings(RATELIMIT_ENABLE=True)
    def test_reset_token_probing_is_throttled(self):
        cache.clear()
        client = APIClient()
        client.defaults['HTTP_X_FORWARDED_PROTO'] = 'https'
        statuses = [
            client.post('/api/auth/password-reset/verify/', {'uid': 'MQ', 'token': f'bad-{i}'}, format='json').status_code
            for i in range(15)
        ]
        self.assertEqual(statuses[0], 200)
        self.assertIn(429, statuses)


class TrustDeviceRedirectTests(TestCase):
    @override_settings(FRONTEND_URL='https://app.example.com')
    def test_device_name_cannot_inject_query_parameters(self):
        user = User.objects.create_user(email='dev@example.com', password='Str0ng-Pass-123', full_name='Dev')
        device = UserDevice.objects.create(
            user=user,
            device_name='Phone&error=x#frag',
            user_agent='ua',
            ip_address='127.0.0.1',
            device_fingerprint='fp-1',
        )
        token = signing.dumps({'device_id': device.id}, salt='trust-device')

        response = self.client.get('/api/auth/security/devices/trust-confirm/', {'token': token})

        self.assertEqual(response.status_code, 302)
        self.assertIn('device_name=Phone%26error%3Dx%23frag', response['Location'])
        self.assertNotIn('&error=x', response['Location'])


class MalformedResetUidTests(TestCase):
    @override_settings(RATELIMIT_ENABLE=False)
    def test_malformed_uid_does_not_crash_reset_endpoints(self):
        client = APIClient()
        client.defaults['HTTP_X_FORWARDED_PROTO'] = 'https'
        verify = client.post('/api/auth/password-reset/verify/', {'uid': 'MQ', 'token': 'x'}, format='json')
        self.assertEqual(verify.status_code, 200)
        self.assertFalse(verify.data['valid'])
        reset = client.post(
            '/api/auth/password-reset/confirm/',
            {'uid': 'MQ', 'token': 'x', 'new_password': 'Brand-New-Pass-987'},
            format='json',
        )
        self.assertLess(reset.status_code, 500)


class StaffInvitePolicyTests(TestCase):
    ACCEPT = '/api/auth/staff-invitations/accept/'

    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.client.defaults['HTTP_X_FORWARDED_PROTO'] = 'https'
        self.admin = User.objects.create_user(
            email='root-admin@example.com', password='Admin-Pass-12345', full_name='Root',
            role=UserRole.ADMIN, onboarding_complete=True, email_verified=True,
        )

    @override_settings(RATELIMIT_ENABLE=False)
    def test_invite_for_existing_student_is_refused_at_creation(self):
        User.objects.create_user(email='stu@example.com', password='Stu-Pass-12345', full_name='Stu', role=UserRole.STUDENT)
        self.client.force_authenticate(user=self.admin)
        response = self.client.post(
            '/api/staff/invitations/invite/',
            {'email': 'stu@example.com', 'full_name': 'Stu', 'permissions': ['system.analytics.view']},
            format='json',
        )
        self.assertEqual(response.status_code, 409)
        self.assertFalse(StaffInvitation.objects.filter(email='stu@example.com').exists())

    @override_settings(RATELIMIT_ENABLE=False)
    def test_pending_invite_cannot_promote_existing_lecturer(self):
        lecturer = User.objects.create_user(email='lec@example.com', password='Lec-Pass-12345', full_name='Lec', role=UserRole.LECTURER)
        _invite('lec@example.com')

        response = self.client.post(self.ACCEPT, {'token': 'invite-token-123', 'password': 'Attacker-Pass-987'}, format='json')

        self.assertEqual(response.status_code, 409)
        lecturer.refresh_from_db()
        self.assertEqual(lecturer.role, UserRole.LECTURER)
        self.assertTrue(lecturer.check_password('Lec-Pass-12345'))
        self.assertEqual(StaffInvitation.objects.get().status, StaffInvitation.STATUS_PENDING)

    @override_settings(RATELIMIT_ENABLE=False)
    def test_existing_admin_keeps_password_when_accepting(self):
        admin = User.objects.create_user(
            email='second-admin@example.com', password='Keep-Pass-12345', full_name='Second',
            role=UserRole.ADMIN, onboarding_complete=True, email_verified=True,
        )
        _invite('second-admin@example.com')

        response = self.client.post(self.ACCEPT, {'token': 'invite-token-123', 'password': 'Other-Pass-987654'}, format='json')

        self.assertEqual(response.status_code, 200)
        admin.refresh_from_db()
        self.assertTrue(admin.check_password('Keep-Pass-12345'))
        self.assertEqual(StaffInvitation.objects.get().status, StaffInvitation.STATUS_ACCEPTED)


class FailClosedTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.client.defaults['HTTP_X_FORWARDED_PROTO'] = 'https'

    @override_settings(RATELIMIT_ENABLE=False)
    def test_otp_verification_refused_when_security_cache_is_down(self):
        from unittest.mock import patch
        from institutions.models import EmailVerificationOTP

        user = User.objects.create_user(email='otp-down@example.com', password='Str0ng-Pass-123', full_name='Otp', email_verified=False)
        otp = EmailVerificationOTP.create_otp(user)

        class BrokenCache:
            def get(self, *a, **k):
                raise ConnectionError('redis down')

        with patch('institutions.views.caches', {'security': BrokenCache()}):
            response = self.client.post(
                '/api/auth/email-verification/verify/', {'email': user.email, 'otp': otp.otp}, format='json'
            )

        self.assertEqual(response.status_code, 503)
        user.refresh_from_db()
        self.assertFalse(user.email_verified)

    @override_settings(RATELIMIT_ENABLE=True, RATELIMIT_FAIL_OPEN=False)
    def test_login_rate_limit_fails_closed_when_counter_unreadable(self):
        from unittest.mock import patch

        User.objects.create_user(email='rl-down@example.com', password='Str0ng-Pass-123', full_name='Rl')
        with patch('django.core.cache.backends.locmem.LocMemCache.add', return_value=None), \
                patch('django.core.cache.backends.locmem.LocMemCache.incr', side_effect=ValueError):
            response = self.client.post(
                '/api/auth/login/', {'email': 'rl-down@example.com', 'password': 'Str0ng-Pass-123'}, format='json'
            )
        self.assertEqual(response.status_code, 429)
