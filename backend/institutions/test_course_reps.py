from rest_framework.test import APITestCase

from institutions.models import (
    College, Course, CourseEnrollment, CourseMembership, Department, Institution, User, UserRole,
)


class CourseRepTests(APITestCase):
    def setUp(self):
        institution = Institution.objects.create(full_name='Uni', short_name='U')
        college = College.objects.create(institution=institution, name='Science')
        department = Department.objects.create(institution=institution, college=college, name='CS')

        def person(email, role):
            return User.objects.create_user(
                email=email, password='Passw0rd!x', full_name=email, role=role, institution=institution,
            )

        self.lecturer = person('lect@test.com', UserRole.LECTURER)
        self.other = person('other@test.com', UserRole.LECTURER)
        self.student = person('stud@test.com', UserRole.STUDENT)
        self.outsider = person('out@test.com', UserRole.STUDENT)
        self.course = Course.objects.create(code='CSC301', title='OS', lecturer=self.lecturer)
        self.course.department.add(department)
        CourseEnrollment.objects.create(course=self.course, student=self.student, is_active=True)
        self.url = f'/api/courses/{self.course.id}/reps/'

    def reps(self):
        return CourseMembership.objects.filter(
            course=self.course, role=CourseMembership.Role.CLASS_REP, is_active=True,
        )

    def test_lecturer_appoints_and_removes_a_rep(self):
        self.client.force_authenticate(self.lecturer)
        response = self.client.post(self.url, {'student_id': str(self.student.id)}, format='json')
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(self.reps().get().assigned_by, self.lecturer)

        response = self.client.delete(f'{self.url}?student_id={self.student.id}')
        self.assertEqual(response.status_code, 200)
        self.assertFalse(self.reps().exists())

    def test_only_enrolled_students_can_be_reps(self):
        self.client.force_authenticate(self.lecturer)
        response = self.client.post(self.url, {'student_id': str(self.outsider.id)}, format='json')
        self.assertEqual(response.status_code, 404)

    def test_students_and_other_lecturers_are_refused(self):
        for user in (self.student, self.other):
            self.client.force_authenticate(user)
            response = self.client.post(self.url, {'student_id': str(self.student.id)}, format='json')
            self.assertIn(response.status_code, (403, 404))
        self.assertFalse(self.reps().exists())

    def test_a_rep_sees_their_courses_in_their_profile(self):
        CourseMembership.objects.create(
            course=self.course, user=self.student, role=CourseMembership.Role.CLASS_REP, is_active=True,
        )
        self.client.force_authenticate(self.student)
        self.assertEqual(
            self.client.get('/api/auth/me/').data['user']['rep_courses'],
            [{'id': self.course.id, 'code': 'CSC301'}],
        )
        self.client.force_authenticate(self.outsider)
        self.assertEqual(self.client.get('/api/auth/me/').data['user']['rep_courses'], [])
