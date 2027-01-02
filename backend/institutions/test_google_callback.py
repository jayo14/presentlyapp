from unittest.mock import Mock, patch

from django.core.cache import cache
from django.test import override_settings
from rest_framework.test import APITestCase

from institutions.models import User

URL = '/api/auth/google-callback/'


def google(status, body):
    return Mock(ok=status < 400, status_code=status, json=Mock(return_value=body), raise_for_status=Mock())


@override_settings(GOOGLE_CLIENT_ID='id', GOOGLE_CLIENT_SECRET='secret')
class GoogleCallbackTests(APITestCase):
    def setUp(self):
        cache.clear()

    def send(self):
        return self.client.post(URL, {'code': 'abc', 'redirect_uri': 'https://site/auth/callback'}, format='json')

    def test_missing_server_settings_are_reported_without_calling_google(self):
        for name in ('GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'):
            with override_settings(**{name: ''}), patch('institutions.views.requests.post') as post:
                response = self.send()
            self.assertEqual((response.status_code, response.data['code']), (503, 'google_not_configured'))
            post.assert_not_called()

    def test_used_or_expired_code_asks_for_a_new_sign_in(self):
        with patch('institutions.views.requests.post', return_value=google(400, {'error': 'invalid_grant'})):
            response = self.send()
        self.assertEqual((response.status_code, response.data['code']), (400, 'google_code_expired'))

    def test_other_refusals_do_not_show_google_addresses(self):
        with patch('institutions.views.requests.post', return_value=google(400, {'error': 'redirect_uri_mismatch'})):
            response = self.send()
        self.assertEqual((response.status_code, response.data['code']), (502, 'google_rejected'))
        self.assertNotIn('googleapis', response.data['error'])

    def test_a_good_code_signs_the_person_in(self):
        with patch('institutions.views.requests.post', return_value=google(200, {'access_token': 't'})), \
                patch('institutions.views.requests.get', return_value=google(200, {'email': 'new@test.com', 'name': 'New'})):
            response = self.send()
        self.assertEqual(response.status_code, 200)
        self.assertTrue(User.objects.filter(email='new@test.com', email_verified=True).exists())
