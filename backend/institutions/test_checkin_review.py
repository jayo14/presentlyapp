import datetime

from django.utils import timezone
from rest_framework.test import APITestCase

from institutions.models import (
    Attendance, AttendanceSession, Course, CourseEnrollment, Institution, User, UserRole, Venue,
)


class GapTests(APITestCase):
    def setUp(self):
        self.uni = Institution.objects.create(
            full_name='Uni', short_name='U', abbreviation='U', country='NG', state_province='L', city='L', address='x',
        )
        self.lecturer = self.user('lec@test.com', UserRole.LECTURER)
        self.student = self.user('a@test.com', UserRole.STUDENT)
        self.other = self.user('b@test.com', UserRole.STUDENT)
        self.course = Course.objects.create(code='CSC301', title='OS', lecturer=self.lecturer)
        for student in (self.student, self.other):
            CourseEnrollment.objects.create(student=student, course=self.course, is_active=True)
        self.venue = Venue.objects.create(institution=self.uni, name='LT-02', latitude=6.6, longitude=3.5)
        self.now = timezone.now()

    def user(self, email, role):
        return User.objects.create_user(email=email, password='x', full_name=email, role=role, institution=self.uni)

    def session(self, start=-10, end=50, **kwargs):
        return AttendanceSession.objects.create(
            course=self.course, venue=self.venue, is_active=True,
            start_time=self.now + datetime.timedelta(minutes=start),
            end_time=self.now + datetime.timedelta(minutes=end), **kwargs,
        )

    def check_in(self, session, student=None, lat=6.6, **extra):
        self.client.force_authenticate(student or self.student)
        return self.client.post(f'/api/check-in/{session.session_code}/', {
            'latitude': lat, 'longitude': 3.5, 'accuracy': 8, **extra,
        }, format='json')

    def minutes_ago(self, minutes):
        return (self.now - datetime.timedelta(minutes=minutes)).isoformat()

    def test_saved_check_in_is_accepted_for_review_after_the_session(self):
        session = self.session(start=-120, end=-60)
        self.assertEqual(self.check_in(session, recordedAt=self.minutes_ago(110)).status_code, 201)
        record = Attendance.objects.get()
        self.assertEqual(record.status, 'FLAGGED')
        self.assertTrue(any('Saved offline' in flag for flag in record.verification_metadata['flags']))

    def test_saved_check_in_still_has_to_be_in_the_hall_and_in_time(self):
        session = self.session(start=-120, end=-60)
        self.assertEqual(self.check_in(session, lat=6.7, recordedAt=self.minutes_ago(110)).status_code, 400)
        for recorded in (self.minutes_ago(30), self.minutes_ago(200), 'nonsense', None):
            self.assertEqual(self.check_in(session, recordedAt=recorded).status_code, 400)
        old = self.session(start=-60 * 30, end=-60 * 28)
        self.assertEqual(self.check_in(old, recordedAt=self.minutes_ago(60 * 29)).status_code, 400)
        self.assertEqual(Attendance.objects.count(), 0)

    def test_lecturer_can_keep_check_in_open_for_longer(self):
        session = self.session(start=-60, end=-1)
        self.assertEqual(self.check_in(session).status_code, 400)
        later = (self.now + datetime.timedelta(minutes=14)).isoformat()
        self.client.force_authenticate(self.lecturer)
        url = f'/api/sessions/{session.id}/'
        self.assertEqual(self.client.patch(url, {'end_time': later, 'expiry_time': later}, format='json').status_code, 200)
        self.assertEqual(self.check_in(session).status_code, 201)

    def test_session_codes_avoid_letters_that_look_like_numbers(self):
        codes = ''.join(self.session().session_code for _ in range(20))
        self.assertEqual(len(codes), 160)
        self.assertFalse(set(codes) & set('ILO01'))

    def test_students_marked_absent_are_not_counted_as_signed_in(self):
        session = self.session()
        self.check_in(session)
        self.check_in(session, self.other)
        Attendance.objects.filter(student=self.other).update(status='ABSENT')
        self.client.force_authenticate(self.lecturer)
        self.assertEqual(self.client.get(f'/api/sessions/{session.id}/').data['attendee_count'], 1)

    def test_second_student_on_the_same_phone_is_flagged(self):
        session = self.session()
        self.check_in(session, installId='phone-1')
        self.check_in(session, self.other, installId='phone-1')
        flags = Attendance.objects.get(student=self.other).verification_metadata['flags']
        self.assertIn('Same phone used by another student', flags)
        self.assertEqual(Attendance.objects.get(student=self.other).status, 'FLAGGED')
        first = Attendance.objects.get(student=self.student).verification_metadata['flags']
        self.assertNotIn('Same phone used by another student', first)

    def test_different_phones_are_not_linked(self):
        session = self.session()
        self.check_in(session, installId='phone-1')
        self.check_in(session, self.other, installId='phone-2')
        flags = Attendance.objects.get(student=self.other).verification_metadata['flags']
        self.assertNotIn('Same phone used by another student', flags)

    def test_lecturer_settles_a_flag_once(self):
        record = Attendance.objects.create(session=self.session(), student=self.student, status='FLAGGED')
        url = f'/api/attendances/{record.id}/review/'
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.post(url, {'decision': 'accept'}, format='json').status_code, 403)
        self.client.force_authenticate(self.user('rival@test.com', UserRole.LECTURER))
        self.assertEqual(self.client.post(url, {'decision': 'accept'}, format='json').status_code, 404)
        self.client.force_authenticate(self.lecturer)
        self.assertEqual(self.client.post(url, {'decision': 'maybe'}, format='json').status_code, 400)
        self.assertEqual(self.client.post(url, {'decision': 'accept'}, format='json').status_code, 200)
        self.assertEqual(self.client.post(url, {'decision': 'reject'}, format='json').status_code, 409)
        record.refresh_from_db()
        self.assertEqual((record.status, record.verification_metadata['decision']), ('PRESENT', 'accept'))

    def test_lecturer_adds_a_hall_only_for_their_university(self):
        rival = Institution.objects.create(
            full_name='Other', short_name='O', abbreviation='O', country='NG', state_province='L', city='L', address='x',
        )
        self.client.force_authenticate(self.lecturer)
        hall = {'name': 'New Hall', 'latitude': '6.61', 'longitude': '3.51', 'verification_radius': 5000, 'institution': rival.id}
        self.assertEqual(self.client.post('/api/venues/', hall, format='json').status_code, 201)
        venue = Venue.objects.get(name='New Hall')
        self.assertEqual((venue.institution, venue.verification_radius), (self.uni, 80))
        self.assertEqual(self.client.post('/api/venues/', {**hall, 'name': 'new hall'}, format='json').status_code, 400)
        self.assertEqual(self.client.post('/api/venues/', {'name': 'No place'}, format='json').status_code, 400)
        self.assertEqual(self.client.delete(f'/api/venues/{venue.id}/').status_code, 403)
        self.client.force_authenticate(self.student)
        self.assertEqual(self.client.post('/api/venues/', {**hall, 'name': 'X'}, format='json').status_code, 403)
