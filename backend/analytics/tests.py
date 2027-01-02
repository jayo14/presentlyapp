from datetime import timedelta

from django.core.cache import cache
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient, APIRequestFactory, force_authenticate
from rest_framework import status
from .views import CourseAttendanceAnalyticsView, StudentDashboardAnalyticsView
from billing.models import BillingOwner, Plan, Subscription
from institutions.models import Attendance, AttendanceSession, User, Course, CourseEnrollment, CourseMembership, Institution, College, Department, UserRole


class StudentDashboardAnalyticsTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        
        # Setup basic data
        self.institution = Institution.objects.create(
            full_name="Test Uni", short_name="TU", abbreviation="TU",
            country="Test", state_province="Test", city="Test", address="Test"
        )
        self.college = College.objects.create(
            institution=self.institution, name="Test College", code="TC", abbreviation="TC"
        )
        self.department = Department.objects.create(
            college=self.college, institution=self.institution, 
            name="Test Dept", code="TD", abbreviation="TD"
        )
        self.student = User.objects.create_user(
            email="student@test.com", password="password", 
            full_name="Test Student", role=UserRole.STUDENT,
            institution=self.institution, college=self.college
        )
        self.lecturer = User.objects.create_user(
            email="lecturer@test.com", password="password", 
            full_name="Test Lecturer", role=UserRole.LECTURER
        )
        self.course = Course.objects.create(
            code="CS101", title="Test Course", lecturer=self.lecturer
        )
        self.course.department.add(self.department)
        
    def test_student_dashboard_with_enrollment(self):
        """Test that student dashboard correctly handles enrollment with enrolled_at field"""
        # Create an enrollment
        enrollment = CourseEnrollment.objects.create(
            student=self.student,
            course=self.course,
            is_active=True
        )
        
        # Verify enrollment has enrolled_at field
        self.assertIsNotNone(enrollment.enrolled_at)
        
        view = StudentDashboardAnalyticsView.as_view()
        request = self.factory.get('/api/analytics/student/dashboard/')
        force_authenticate(request, user=self.student)
        
        response = view(request)
        
        # Should succeed without AttributeError
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('enrolled_courses', response.data)
        self.assertEqual(len(response.data['enrolled_courses']), 1)
        
        # Check that enrolled_at is properly serialized
        enrolled_course = response.data['enrolled_courses'][0]
        self.assertIn('enrolled_at', enrolled_course)
        self.assertIsNotNone(enrolled_course['enrolled_at'])
    
    def test_student_dashboard_non_student_role(self):
        """Test that non-student users get proper error"""
        view = StudentDashboardAnalyticsView.as_view()
        request = self.factory.get('/api/analytics/student/dashboard/')
        force_authenticate(request, user=self.lecturer)
        
        response = view(request)
        
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertIn('error', response.data)


class CourseReportCountTests(TestCase):
    def setUp(self):
        self.lecturer = User.objects.create_user(
            email='lec@report.com', password='password', full_name='Lecturer', role=UserRole.LECTURER,
        )
        self.course = Course.objects.create(code='CSC301', title='OS', lecturer=self.lecturer)
        self.student = User.objects.create_user(
            email='stu@report.com', password='password', full_name='Student', role=UserRole.STUDENT,
            matric_number='CSC/1',
        )
        CourseEnrollment.objects.create(student=self.student, course=self.course, is_active=True)

    def test_only_present_marks_count(self):
        now = timezone.now()
        for mark in ('PRESENT', 'LATE', 'FLAGGED', 'ABSENT'):
            session = AttendanceSession.objects.create(course=self.course, start_time=now, end_time=now)
            Attendance.objects.create(session=session, student=self.student, status=mark)
        request = APIRequestFactory().get('/')
        force_authenticate(request, user=self.lecturer)
        data = CourseAttendanceAnalyticsView.as_view()(request, course_id=self.course.id).data
        self.assertEqual(data['students'][0]['sessions_attended'], 1)
        self.assertEqual(data['students'][0]['attendance_rate'], 25.0)
        self.assertEqual(data['at_risk_count'], 1)

    def subscribe(self, user):
        owner = BillingOwner.objects.create(owner_type='SELF', owner_user=user)
        return Subscription.objects.create(
            billing_owner=owner, plan=Plan.objects.get(code='lecturer_pro_monthly'), status='ACTIVE',
            current_period_start=timezone.now(), current_period_end=timezone.now() + timedelta(days=30),
        )

    def report(self, user):
        request = APIRequestFactory().get('/')
        force_authenticate(request, user=user)
        return CourseAttendanceAnalyticsView.as_view()(request, course_id=self.course.id).data

    def test_downloads_need_a_plan_that_has_not_run_out(self):
        client = APIClient()
        client.force_authenticate(self.lecturer)
        urls = [f'/api/analytics/attendance/course/{self.course.id}/export/pdf/']
        urls += [f'/api/reports/export/attendance/{fmt}/?course_id={self.course.id}' for fmt in ('csv', 'excel', 'pdf')]
        send = lambda: [client.get(url).status_code for url in urls] + [
            client.get(f'/api/exam-clearance/report/?course={self.course.id}').status_code,
            client.post('/api/reports/generate/attendance/', {'course_id': self.course.id, 'format': 'csv'}, format='json').status_code,
        ]
        self.assertEqual(send(), [402] * 6)
        plan = self.subscribe(self.lecturer)
        self.assertEqual(send(), [200] * 6)
        Subscription.objects.filter(pk=plan.pk).update(current_period_end=timezone.now() - timedelta(days=1))
        self.assertEqual(send(), [402] * 6)

    def test_percentages_stay_free_and_a_paid_course_covers_co_lecturers(self):
        now = timezone.now()
        AttendanceSession.objects.create(course=self.course, start_time=now, end_time=now)
        helper = User.objects.create_user(
            email='co@report.com', password='password', full_name='Helper', role=UserRole.LECTURER,
        )
        CourseMembership.objects.create(course=self.course, user=helper, role='CO_LECTURER', is_active=True)
        cache.clear()
        free = self.report(self.lecturer)
        self.assertEqual((free['paid_features'], len(free['students'])), (False, 1))
        self.subscribe(self.lecturer)
        cache.clear()
        self.assertTrue(self.report(self.lecturer)['paid_features'])
        self.assertTrue(self.report(helper)['paid_features'])

    def test_register_downloads_for_its_lecturer_only(self):
        self.subscribe(self.lecturer)
        other = User.objects.create_user(
            email='other@report.com', password='password', full_name='Other', role=UserRole.LECTURER,
        )
        client = APIClient()
        for user, expected in ((self.lecturer, 200), (other, 403), (self.student, 403)):
            client.force_authenticate(user)
            for fmt in ('csv', 'excel', 'pdf'):
                for url in (
                    f'/api/reports/export/attendance/{fmt}/?course_id={self.course.id}',
                    f'/api/analytics/attendance/course/{self.course.id}/export/{fmt}/',
                ):
                    self.assertEqual(client.get(url).status_code, expected, url)
