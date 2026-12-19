from django.test import TestCase
from django.contrib.auth import get_user_model
from .views import send_verification_email
from rest_framework.test import APIRequestFactory, force_authenticate
from .views import request_password_reset_view, login_view, send_verification_otp_view
from unittest.mock import patch

User = get_user_model()

class EmailTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="test@example.com",
            password="password123",
            full_name="Test User",
            email_verified=True,
        )
        self.factory = APIRequestFactory()

    def test_send_verification_email(self):
        with patch("utils.email._dispatch_template_email") as mock_dispatch:
            success = send_verification_email(self.user, "123456")

        self.assertTrue(success)
        self.assertEqual(mock_dispatch.call_args.kwargs["template_key"], "verify_email")

    def test_request_password_reset_email(self):
        with patch("utils.email._dispatch_template_email") as mock_dispatch:
            request = self.factory.post('/api/auth/password-reset/', {'email': self.user.email})
            response = request_password_reset_view(request)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(mock_dispatch.call_args.kwargs["template_key"], "reset_password")

    @patch("institutions.views.send_reset_password_email")
    def test_request_password_reset_email_failure_does_not_return_500(self, mock_send_reset):
        mock_send_reset.side_effect = Exception("quota exceeded")
        request = self.factory.post('/api/auth/password-reset/', {'email': self.user.email})
        response = request_password_reset_view(request)

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["success"])
        self.assertTrue(response.data["email_send_failed"])

    @patch("institutions.views.send_verify_email")
    def test_send_verification_otp_email_failure_does_not_return_500(self, mock_send_verify):
        mock_send_verify.side_effect = Exception("quota exceeded")
        unverified_user = User.objects.create_user(
            email="unverified@example.com",
            password="password123",
            full_name="Unverified User",
            email_verified=False,
        )
        request = self.factory.post('/api/auth/email-verification/send/', {'email': unverified_user.email})
        response = send_verification_otp_view(request)

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["success"])
        self.assertTrue(response.data["otp_send_failed"])

    @patch("utils.email.send_login_alert_email")
    @patch("utils.geoip.get_geoip_data", return_value={"city": "Lagos", "country": "NG", "isp": "ISP", "timezone": "Africa/Lagos"})
    def test_new_device_alert_email(self, _geo, mock_alert):
        from django.core.cache import cache
        from institutions.tasks.security_tasks import process_login_security_async

        cache.clear()
        process_login_security_async.apply(
            kwargs={
                "user_id": str(self.user.id),
                "ip_address": "1.2.3.4",
                "user_agent_raw": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
                "device_fingerprint_from_client": "fp-new-device",
            }
        ).get()

        mock_alert.assert_called_once()
        confirm_url = mock_alert.call_args.kwargs["confirm_url"]
        self.assertIn("/api/auth/security/devices/trust-confirm/?token=", confirm_url)
        self.assertEqual(mock_alert.call_args.kwargs["to"], self.user.email)

