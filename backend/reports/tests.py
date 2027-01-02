from datetime import timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from billing.models import BillingOwner, Plan, Subscription
from institutions.test_tenancy import make_tenant


class ReportPlaceholderTests(TestCase):
    def setUp(self):
        self.a = make_tenant('AAA')
        self.client = APIClient()
        self.client.force_authenticate(user=self.a['lecturer'])

    def test_unimplemented_generators_do_not_report_success(self):
        for path in ('session', 'student', 'department', 'exam-clearance'):
            response = self.client.post(f'/api/reports/generate/{path}/', {}, format='json')
            self.assertEqual(response.status_code, 501, path)
            self.assertEqual(response.data['code'], 'NOT_IMPLEMENTED')

    def test_report_management_routes_are_not_implemented(self):
        self.assertEqual(self.client.get('/api/reports/1/').status_code, 501)
        self.assertEqual(self.client.get('/api/reports/1/download/').status_code, 501)
        self.assertEqual(self.client.delete('/api/reports/1/delete/').status_code, 501)
        self.assertEqual(self.client.post('/api/reports/scheduled/create/', {}, format='json').status_code, 501)

    def test_real_attendance_export_still_works(self):
        owner = BillingOwner.objects.create(owner_type='SELF', owner_user=self.a['lecturer'])
        Subscription.objects.create(
            billing_owner=owner, plan=Plan.objects.get(code='lecturer_pro_monthly'), status='ACTIVE',
            current_period_start=timezone.now(), current_period_end=timezone.now() + timedelta(days=30),
        )
        response = self.client.post(
            '/api/reports/generate/attendance/',
            {'course_id': self.a['course'].id, 'format': 'csv'},
            format='json',
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response['Content-Type'], 'text/csv')
