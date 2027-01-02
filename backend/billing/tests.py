import datetime
import hashlib
import hmac
import json
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from institutions.models import College, Course, Department, Institution, UserRole

from .models import (
    BillingOwner, BillingOwnerType, DepartmentSeat, Payment, Plan, PlanInterval, Subscription,
)


class PlanModelTest(TestCase):
    def test_create_plan(self):
        plan = Plan.objects.create(
            code='test_monthly',
            name='Lecturer Pro Monthly',
            price_kobo=300000,
            interval=PlanInterval.MONTHLY,
            course_limit=100,
        )
        self.assertEqual(str(plan), 'Lecturer Pro Monthly (test_monthly)')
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


@override_settings(PAYSTACK_SECRET_KEY='sk_test_secret')
class PaidPlanTests(APITestCase):
    def setUp(self):
        self.institution = Institution.objects.create(
            full_name='Test Uni', short_name='TU', abbreviation='TU',
            country='NG', state_province='Lagos', city='Ikeja', address='x',
        )
        college = College.objects.create(institution=self.institution, name='C', code='C', abbreviation='C')
        self.department = Department.objects.create(
            college=college, institution=self.institution, name='D', code='D', abbreviation='D',
        )
        users = get_user_model().objects
        self.admin = users.create_superuser(email='a@test.com', password='x', full_name='Admin')
        self.lecturer = users.create_user(
            email='l@test.com', password='x', full_name='Lecturer', role=UserRole.LECTURER,
            institution=self.institution, department=self.department,
        )
        self.pro = Plan.objects.get(code='lecturer_pro_monthly')
        self.starter = Plan.objects.get(code='dept_starter')
        self.growth = Plan.objects.get(code='dept_growth')
        self.owner = BillingOwner.objects.create(owner_type=BillingOwnerType.SELF, owner_user=self.lecturer)
        self.dept_owner = BillingOwner.objects.create(
            owner_type=BillingOwnerType.DEPARTMENT, owner_department=self.department,
        )

    def charge(self, plan, owner, reference='ref-1', amount=None, **data):
        body = json.dumps({'event': 'charge.success', 'data': {
            'reference': reference,
            'amount': plan.price_kobo if amount is None else amount,
            'currency': 'NGN',
            'metadata': {'plan_code': plan.code, 'billing_owner_id': str(owner.id)},
            **data,
        }}).encode()
        signature = hmac.new(b'sk_test_secret', body, hashlib.sha512).hexdigest()
        response = self.client.post(
            '/api/billing/webhook/', body, content_type='application/json', HTTP_X_PAYSTACK_SIGNATURE=signature,
        )
        self.assertEqual(response.status_code, 200)

    def days_left(self, sub):
        return round((sub.current_period_end - timezone.now()).total_seconds() / 86400)

    def add_course(self, code):
        self.client.force_authenticate(self.lecturer)
        return self.client.post('/api/courses/', {
            'code': code, 'title': code, 'credit_units': 3, 'department': [self.department.id],
        }, format='json')

    def test_pro_plan_costs_three_thousand_naira(self):
        self.assertEqual((self.pro.price_kobo, self.pro.interval, self.pro.course_limit), (300_000, 'MONTHLY', None))

    @patch('billing.views.initialize_transaction')
    def test_department_checkout_does_not_activate_anything(self, initialize):
        initialize.return_value = {'data': {'authorization_url': 'https://pay.test', 'reference': 'r'}}
        self.client.force_authenticate(self.admin)
        response = self.client.post(
            f'/api/billing/department/{self.department.id}/subscribe/', {'plan_code': 'dept_starter'}, format='json',
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(Subscription.objects.count(), 0)
        self.assertTrue(initialize.call_args.kwargs['callback_url'].endswith('/billing/callback'))

    @patch('billing.views.initialize_transaction')
    def test_checkout_rejects_free_and_mismatched_plans(self, initialize):
        self.client.force_authenticate(self.admin)
        for code in ('dept_enterprise', 'dept_starter'):
            self.assertEqual(self.client.post('/api/billing/checkout/', {'plan_code': code}, format='json').status_code, 400)
        url = f'/api/billing/department/{self.department.id}/subscribe/'
        self.assertEqual(self.client.post(url, {'plan_code': 'dept_enterprise'}, format='json').status_code, 400)
        initialize.assert_not_called()

    def test_yearly_payment_gives_a_year_and_monthly_gives_a_month(self):
        self.charge(self.starter, self.dept_owner, 'dept')
        self.charge(self.pro, self.owner, 'pro')
        self.assertEqual(self.days_left(Subscription.objects.get(plan=self.starter)), 365)
        self.assertEqual(self.days_left(Subscription.objects.get(plan=self.pro)), 30)
        self.assertEqual(Payment.objects.get(paystack_reference='pro').billing_owner, self.owner)

    def test_repeated_webhook_counts_once_and_renewal_extends(self):
        self.charge(self.pro, self.owner)
        self.charge(self.pro, self.owner)
        self.assertEqual(self.days_left(Subscription.objects.get()), 30)
        self.charge(self.pro, self.owner, 'ref-2')
        self.assertEqual(self.days_left(Subscription.objects.get()), 60)

    def test_payment_does_not_stack_on_an_unpaid_year(self):
        now = timezone.now()
        Subscription.objects.create(
            billing_owner=self.dept_owner, plan=self.starter, status='ACTIVE',
            current_period_start=now, current_period_end=now + datetime.timedelta(days=300),
        )
        self.charge(self.starter, self.dept_owner)
        self.assertEqual(self.days_left(Subscription.objects.get()), 365)

    def test_underpaid_foreign_and_mismatched_charges_activate_nothing(self):
        self.charge(self.starter, self.dept_owner, 'low', amount=100)
        self.charge(self.pro, self.owner, 'usd', currency='USD')
        self.charge(self.starter, self.owner, 'wrong-owner')
        self.assertEqual(Subscription.objects.count(), 0)
        self.assertEqual(Payment.objects.count(), 3)

    def test_upgrade_moves_seats(self):
        self.charge(self.starter, self.dept_owner, 'a')
        old = Subscription.objects.get()
        seat = DepartmentSeat.objects.create(subscription=old, user=self.lecturer)
        self.charge(self.growth, self.dept_owner, 'b')
        old.refresh_from_db()
        seat.refresh_from_db()
        self.assertEqual(old.status, 'CANCELED')
        self.assertEqual(seat.subscription.plan, self.growth)

    def test_free_plan_allows_one_course(self):
        self.assertEqual(self.add_course('CSC101').status_code, 201)
        response = self.add_course('CSC102')
        self.assertEqual(response.status_code, 402)
        self.assertEqual(response.json()['code'], 'plan_limit_exceeded')
        self.assertEqual(Course.objects.count(), 1)

    def test_archiving_frees_a_slot_but_cannot_be_undone_past_the_limit(self):
        first = self.add_course('CSC101').json()['id']
        Course.objects.filter(id=first).update(is_active=False)
        self.assertEqual(self.add_course('CSC102').status_code, 201)
        self.assertEqual(self.client.patch(f'/api/courses/{first}/', {'is_active': True}, format='json').status_code, 402)

    def test_paid_lecturer_can_add_more_courses(self):
        self.add_course('CSC101')
        self.charge(self.pro, self.owner)
        self.assertEqual(self.add_course('CSC102').status_code, 201)

    def verify(self, user=None, reference='paid-1', owner=None, state='success', **data):
        self.client.force_authenticate(user or self.lecturer)
        body = {'data': {
            'reference': reference, 'status': state, 'amount': 300_000, 'currency': 'NGN',
            'metadata': {'plan_code': self.pro.code, 'billing_owner_id': str((owner or self.owner).id)}, **data,
        }}
        with patch('billing.views.verify_transaction', return_value=body):
            return self.client.post('/api/billing/verify/', {'reference': reference}, format='json')

    def test_returning_from_paystack_activates_without_the_webhook(self):
        response = self.verify()
        self.assertEqual(response.data['status'], 'success')
        self.assertEqual(self.days_left(Subscription.objects.get()), 30)
        self.assertEqual(self.verify().data['status'], 'success')
        self.charge(self.pro, self.owner, 'paid-1')
        self.assertEqual(self.days_left(Subscription.objects.get()), 30)
        self.assertEqual(Payment.objects.count(), 1)

    def test_unfinished_and_short_payments_activate_nothing(self):
        self.assertEqual(self.verify(state='abandoned').data['status'], 'not_paid')
        self.assertEqual(self.verify(state='pending').data['status'], 'pending')
        self.assertEqual(Payment.objects.count(), 0)
        self.assertEqual(self.verify(amount=100).data['status'], 'needs_help')
        self.assertEqual(Subscription.objects.count(), 0)

    def test_nobody_can_claim_another_persons_payment(self):
        other = get_user_model().objects.create_user(
            email='o@test.com', password='x', full_name='Other', role=UserRole.LECTURER,
        )
        self.assertEqual(self.verify(user=other).status_code, 404)
        self.verify()
        self.assertEqual(self.verify(user=other).status_code, 404)
        self.client.force_authenticate(other)
        self.assertEqual(self.client.get('/api/billing/payments/').data, [])

    def test_odd_references_never_reach_paystack(self):
        self.client.force_authenticate(self.lecturer)
        with patch('billing.views.verify_transaction') as ask:
            for reference in ('', '../customer', 'a b', 'x' * 101):
                self.assertEqual(self.client.post('/api/billing/verify/', {'reference': reference}, format='json').status_code, 400)
        ask.assert_not_called()

    def test_plan_summary_and_payment_list(self):
        self.client.force_authenticate(self.lecturer)
        free = self.client.get('/api/billing/me/').data
        self.assertEqual((free['status'], free['course_limit'], free['course_count'], free['pro_price_kobo']), ('FREE', 1, 0, 300_000))
        self.verify()
        paid = self.client.get('/api/billing/me/').data
        self.assertEqual((paid['plan']['code'], paid['course_limit']), (self.pro.code, None))
        self.assertIsNotNone(paid['current_period_end'])
        self.assertEqual([item['reference'] for item in self.client.get('/api/billing/payments/').data], ['paid-1'])

    @patch('billing.views.initialize_transaction')
    def test_only_lecturers_who_are_not_covered_can_pay(self, initialize):
        initialize.return_value = {'data': {'authorization_url': 'https://pay.test', 'reference': 'r'}}
        send = lambda: self.client.post('/api/billing/checkout/', {'plan_code': self.pro.code}, format='json').status_code
        self.client.force_authenticate(self.admin)
        self.assertEqual(send(), 403)
        self.client.force_authenticate(self.lecturer)
        self.assertEqual(send(), 200)
        self.charge(self.starter, self.dept_owner, 'dept')
        DepartmentSeat.objects.create(subscription=Subscription.objects.get(plan=self.starter), user=self.lecturer)
        self.client.force_authenticate(self.lecturer)
        self.assertEqual(send(), 409)
