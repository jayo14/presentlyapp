from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient

from exam_clearance.models import ExamClearance
from institutions.models import Attendance, AttendanceSession, CourseEnrollment
from institutions.test_tenancy import make_tenant


class ExamClearanceTests(TestCase):
    def setUp(self):
        cache.clear()
        self.a = make_tenant('AAA')
        self.b = make_tenant('BBB')
        CourseEnrollment.objects.create(student=self.a['student'], course=self.a['course'], is_active=True)
        Attendance.objects.create(session=self.a['session'], student=self.a['student'], status='PRESENT')

    def _client(self, user):
        client = APIClient()
        client.force_authenticate(user=user)
        return client

    def _calculate(self):
        return self._client(self.a['lecturer']).post(
            '/api/exam-clearance/calculate-all/', {'course_id': self.a['course'].id}, format='json'
        )

    def test_calculate_all_computes_attendance_from_records(self):
        response = self._calculate()
        self.assertEqual(response.status_code, 200)
        row = response.data['clearances'][0]
        self.assertEqual(row['total_sessions'], 1)
        self.assertEqual(row['attended_sessions'], 1)
        self.assertEqual(row['attendance_percentage'], 100.0)
        self.assertTrue(row['is_cleared'])

    def test_low_attendance_is_not_cleared(self):
        Attendance.objects.all().delete()
        row = self._calculate().data['clearances'][0]
        self.assertFalse(row['is_cleared'])
        self.assertEqual(row['status'], 'NOT_CLEARED')

    def test_foreign_lecturer_cannot_calculate_or_view_course(self):
        other = self._client(self.b['lecturer'])
        self.assertEqual(other.post('/api/exam-clearance/calculate-all/', {'course_id': self.a['course'].id}, format='json').status_code, 403)
        self._calculate()
        self.assertEqual(other.get(f"/api/exam-clearance/course/{self.a['course'].id}/").status_code, 403)

    def test_student_sees_only_own_clearance(self):
        self._calculate()
        clearance = ExamClearance.objects.get()
        own = self._client(self.a['student'])
        self.assertEqual(len(own.get('/api/exam-clearance/').data['clearances']), 1)
        self.assertEqual(own.get(f'/api/exam-clearance/{clearance.id}/').status_code, 200)
        stranger = self._client(self.b['student'])
        self.assertEqual(stranger.get(f'/api/exam-clearance/{clearance.id}/').status_code, 403)
        self.assertEqual(stranger.get('/api/exam-clearance/').data['clearances'], [])

    def test_student_cannot_approve_own_clearance(self):
        self._calculate()
        clearance = ExamClearance.objects.get()
        response = self._client(self.a['student']).post(f'/api/exam-clearance/{clearance.id}/approve/', {}, format='json')
        self.assertEqual(response.status_code, 403)

    def test_lecturer_can_override_decision_with_audit_trail(self):
        Attendance.objects.all().delete()
        self._calculate()
        clearance = ExamClearance.objects.get()
        response = self._client(self.a['lecturer']).post(
            f'/api/exam-clearance/{clearance.id}/approve/', {'remarks': 'Medical excuse'}, format='json'
        )
        self.assertEqual(response.status_code, 200)
        clearance.refresh_from_db()
        self.assertTrue(clearance.is_cleared)
        self.assertEqual(clearance.cleared_by, self.a['lecturer'])
        self.assertEqual(clearance.remarks, 'Medical excuse')

    def test_other_tenant_student_cannot_see_student_endpoint_rows(self):
        self._calculate()
        response = self._client(self.b['lecturer']).get(f"/api/exam-clearance/student/{self.a['student'].id}/")
        self.assertEqual(response.data['clearances'], [])

    def test_anonymous_is_rejected(self):
        self.assertEqual(APIClient().get('/api/exam-clearance/').status_code, 401)

    def test_certificate_is_explicitly_not_implemented(self):
        self._calculate()
        clearance = ExamClearance.objects.get()
        response = self._client(self.a['lecturer']).get(f'/api/exam-clearance/{clearance.id}/certificate/')
        self.assertEqual(response.status_code, 501)
