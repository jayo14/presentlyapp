from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIRequestFactory, force_authenticate
from django.utils import timezone
from datetime import timedelta

from institutions.models import User, UserRole, Course, AttendanceSession, Attendance
from attendance.models import AttendanceAttemptLog
from .models import FeatureFlag, SystemMetricsSnapshot
from .views import AdminDashboardView, SystemHealthView
from institutions.serializers import VenueSerializer


class StrictVenuePayloadFeatureFlagTests(TestCase):
    def setUp(self):
        self.boundary = [
            [6.0, 3.0],
            [6.1, 3.1],
            [6.2, 3.2],
            [6.3, 3.3],
        ]

    def test_boundary_limit_not_enforced_when_flag_disabled(self):
        FeatureFlag.objects.update_or_create(
            key='strict_venue_payload_validation',
            defaults={'name': 'Strict Venue Payload Validation', 'enabled': False},
        )
        FeatureFlag.objects.update_or_create(
            key='venue_max_boundary_points',
            defaults={'name': 'Venue Max Boundary Points', 'int_value': 3},
        )

        serializer = VenueSerializer(data={'name': 'Test Hall', 'boundary_coordinates': self.boundary})
        self.assertTrue(serializer.is_valid(), serializer.errors)

    def test_boundary_limit_enforced_when_flag_enabled(self):
        FeatureFlag.objects.update_or_create(
            key='strict_venue_payload_validation',
            defaults={'name': 'Strict Venue Payload Validation', 'enabled': True},
        )
        FeatureFlag.objects.update_or_create(
            key='venue_max_boundary_points',
            defaults={'name': 'Venue Max Boundary Points', 'int_value': 3},
        )

        serializer = VenueSerializer(data={'name': 'Test Hall', 'boundary_coordinates': self.boundary})
        self.assertFalse(serializer.is_valid())
        self.assertIn('boundary_coordinates', serializer.errors)


class SystemHealthEndpointTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.admin = User.objects.create_user(
            email='admin@test.com',
            password='password',
            full_name='Test Admin',
            role=UserRole.ADMIN,
        )

    def test_health_endpoint_returns_latest_snapshot(self):
        SystemMetricsSnapshot.objects.create(
            uptime_seconds=3600,
            db_latency_ms=14.5,
            active_django_sessions=7,
            storage_used_pct=41.2,
            notification_queue=3,
            emails_sent_today=18,
        )
        latest = SystemMetricsSnapshot.objects.create(
            uptime_seconds=86400,
            db_latency_ms=8.75,
            active_django_sessions=23,
            storage_used_pct=55.5,
            notification_queue=11,
            emails_sent_today=42,
        )

        request = self.factory.get('/api/system/health/')
        force_authenticate(request, user=self.admin)

        response = SystemHealthView.as_view()(request)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['platform_health']['realtime_connections'], latest.active_django_sessions)
        self.assertEqual(response.data['platform_health']['notification_queue'], latest.notification_queue)
        self.assertEqual(response.data['platform_health']['emails_sent_today'], latest.emails_sent_today)
        self.assertEqual(response.data['platform_health']['db_latency_ms'], latest.db_latency_ms)
        self.assertEqual(response.data['platform_health']['storage_used_pct'], latest.storage_used_pct)
        self.assertEqual(response.data['latest_snapshot']['id'], latest.id)


class AdminDashboardAttendanceStatsTests(TestCase):
    """
    Regression test for the bug where admin dashboard stats queried
    AttendanceRecord (dead new-pipeline model) instead of Attendance (legacy).
    """

    def setUp(self):
        self.factory = APIRequestFactory()
        self.admin = User.objects.create_user(
            email='admin@test.com',
            password='password',
            full_name='Test Admin',
            role=UserRole.ADMIN,
        )
        self.student = User.objects.create_user(
            email='student@test.com',
            password='password',
            full_name='Test Student',
            role=UserRole.STUDENT,
        )
        self.course = Course.objects.create(
            code='CS101',
            title='Intro to CS',
            credit_units=3,
        )
        now = timezone.now()
        self.session = AttendanceSession.objects.create(
            course=self.course,
            session_code='TEST1234',
            start_time=now - timedelta(hours=2),
            end_time=now + timedelta(hours=2),
            is_active=True,
        )

    def test_dashboard_attendance_stats_use_legacy_attendance(self):
        today = timezone.now().date()

        # Create 3 PRESENT, 2 LATE, 1 FLAGGED attendance records for today
        statuses = ['PRESENT'] * 3 + ['LATE'] * 2 + ['FLAGGED']
        for index, attendance_status in enumerate(statuses):
            student = self.student if index == 0 else User.objects.create_user(
                email='extra{}@test.com'.format(index),
                password='pass',
                full_name='Extra {}'.format(index),
                role=UserRole.STUDENT,
            )
            Attendance.objects.create(
                session=self.session,
                student=student,
                status=attendance_status,
            )

        # Create 2 hard-rejected attempt logs for today (no Attendance created)
        rejected_student = User.objects.create_user(
            email='rejected@test.com', password='pass', full_name='Rejected', role=UserRole.STUDENT,
        )
        for _ in range(2):
            AttendanceAttemptLog.objects.create(
                student=rejected_student,
                session=self.session,
                rejected_reason='Outside geofence',
            )

        request = self.factory.get('/api/system/dashboard/')
        force_authenticate(request, user=self.admin)

        response = AdminDashboardView.as_view()(request)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        # Total today's check-ins should include all 6 Attendance records
        self.assertEqual(response.data['attendance_stats']['today_attendance'], 6)

        # GPS success rate = (PRESENT + LATE) / total * 100
        expected_gps_rate = round((5 / 6) * 100, 1)
        self.assertEqual(response.data['attendance_stats']['attendance_success_rate'], expected_gps_rate)

        # Today's numbers
        self.assertEqual(response.data['todays_numbers']['total_checked_in'], 6)
        self.assertEqual(response.data['todays_numbers']['rejected_checkins'], 2)
        self.assertEqual(response.data['todays_numbers']['late_arrivals'], 2)
        self.assertEqual(response.data['todays_numbers']['gps_failures'], 2)

        # Live session checked_in count should match Attendance records
        live_session = response.data['live_sessions'][0]
        self.assertEqual(live_session['checked_in'], 6)

    def test_dashboard_platform_health_uses_latest_snapshot(self):
        latest = SystemMetricsSnapshot.objects.create(
            uptime_seconds=43200,
            db_latency_ms=6.25,
            active_django_sessions=19,
            storage_used_pct=62.4,
            notification_queue=9,
            emails_sent_today=27,
        )

        request = self.factory.get('/api/system/dashboard/')
        force_authenticate(request, user=self.admin)

        response = AdminDashboardView.as_view()(request)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['platform_health']['realtime_connections'], latest.active_django_sessions)
        self.assertEqual(response.data['platform_health']['notification_queue'], latest.notification_queue)
        self.assertEqual(response.data['platform_health']['emails_sent_today'], latest.emails_sent_today)
        self.assertEqual(response.data['platform_health']['db_latency_ms'], latest.db_latency_ms)
        self.assertEqual(response.data['platform_health']['storage_used_pct'], latest.storage_used_pct)


class AiProxyTests(TestCase):
    def setUp(self):
        from rest_framework.test import APIClient
        from django.core.cache import cache
        cache.clear()
        self.client = APIClient()
        self.client.defaults['HTTP_X_FORWARDED_PROTO'] = 'https'
        self.user = User.objects.create_user(
            email='ai@test.com', password='pass', full_name='Ai User', role=UserRole.STUDENT,
        )

    def test_requires_authentication(self):
        response = self.client.post('/api/system/ai/chat/', {'message': 'hi'}, format='json')
        self.assertEqual(response.status_code, 401)

    def test_returns_503_when_key_missing(self):
        from django.test import override_settings
        self.client.force_authenticate(user=self.user)
        with override_settings(GEMINI_API_KEY=''):
            response = self.client.post('/api/system/ai/chat/', {'message': 'hi'}, format='json')
        self.assertEqual(response.status_code, 503)

    def test_chat_proxies_to_gemini_with_server_side_key(self):
        from unittest.mock import patch, MagicMock
        from django.test import override_settings
        self.client.force_authenticate(user=self.user)
        fake = MagicMock()
        fake.json.return_value = {'candidates': [{'content': {'parts': [{'text': 'Hello there'}]}}]}
        with override_settings(GEMINI_API_KEY='server-key'), \
                patch('system.ai_views.requests.post', return_value=fake) as post:
            response = self.client.post('/api/system/ai/chat/', {'message': 'hi'}, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['reply'], 'Hello there')
        self.assertEqual(post.call_args.kwargs['headers']['x-goog-api-key'], 'server-key')
        self.assertEqual(post.call_args.kwargs['timeout'], 30)

    def test_rejects_oversized_message_and_image(self):
        self.client.force_authenticate(user=self.user)
        self.assertEqual(
            self.client.post('/api/system/ai/chat/', {'message': 'x' * 2001}, format='json').status_code, 400)
        self.assertEqual(
            self.client.post('/api/system/ai/timetable/', {'image': 'A' * 7_000_001}, format='json').status_code, 400)

    def test_timetable_returns_parsed_entries(self):
        from unittest.mock import patch, MagicMock
        from django.test import override_settings
        self.client.force_authenticate(user=self.user)
        fake = MagicMock()
        fake.json.return_value = {'candidates': [{'content': {'parts': [{'text': '[{"courseCode":"CSC101","day":"Monday"}]'}]}}]}
        with override_settings(GEMINI_API_KEY='server-key'), patch('system.ai_views.requests.post', return_value=fake):
            response = self.client.post('/api/system/ai/timetable/', {'image': 'data:image/png;base64,AAAA'}, format='json')
        self.assertEqual(response.json()['entries'][0]['courseCode'], 'CSC101')
