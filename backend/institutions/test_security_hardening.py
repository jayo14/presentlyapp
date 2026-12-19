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
