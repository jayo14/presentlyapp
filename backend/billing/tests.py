from django.test import TestCase
from django.core.exceptions import ValidationError

from .models import Plan, BillingOwner, BillingOwnerType, PlanInterval


class PlanModelTest(TestCase):
    def test_create_plan(self):
        plan = Plan.objects.create(
            code='lecturer_pro_monthly',
            name='Lecturer Pro Monthly',
            price_kobo=300000,
            interval=PlanInterval.MONTHLY,
            course_limit=100,
        )
        self.assertEqual(str(plan), 'Lecturer Pro Monthly (lecturer_pro_monthly)')
        self.assertEqual(plan.price_kobo, 300000)


class BillingOwnerModelTest(TestCase):
    def test_exactly_one_owner_required(self):
        with self.assertRaises(ValidationError):
            owner = BillingOwner(owner_type=BillingOwnerType.SELF)
            owner.clean()

    def test_create_self_owner_requires_user_fk(self):
        with self.assertRaises(ValidationError):
            BillingOwner.objects.create(owner_type=BillingOwnerType.SELF)


class PaystackHardeningTests(TestCase):
    def test_webhook_signature_rejected_when_secret_missing(self):
        import hashlib
        import hmac
        from django.test import override_settings
        from billing.paystack import verify_webhook_signature

        body = b'{"event": "charge.success"}'
        forged = hmac.new(b'', body, hashlib.sha512).hexdigest()
        with override_settings(PAYSTACK_SECRET_KEY=''):
            self.assertFalse(verify_webhook_signature(body, forged))

    def test_webhook_signature_accepts_valid_signature(self):
        import hashlib
        import hmac
        from django.test import override_settings
        from billing.paystack import verify_webhook_signature

        body = b'{"event": "charge.success"}'
        with override_settings(PAYSTACK_SECRET_KEY='sk_test_secret'):
            good = hmac.new(b'sk_test_secret', body, hashlib.sha512).hexdigest()
            self.assertTrue(verify_webhook_signature(body, good))

    def test_requests_use_timeout(self):
        from unittest.mock import patch, MagicMock
        from billing import paystack

        response = MagicMock()
        response.json.return_value = {}
        with patch('billing.paystack.requests.get', return_value=response) as mock_get:
            paystack.verify_transaction('ref')
        self.assertEqual(mock_get.call_args.kwargs.get('timeout'), paystack.REQUEST_TIMEOUT)
