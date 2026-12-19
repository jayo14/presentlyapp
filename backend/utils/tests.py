from django.test import SimpleTestCase, TestCase, override_settings
from django.core.cache import cache

from utils.tasks import IdempotentTask, task_idempotency_key


class TaskIdempotencyKeyTests(TestCase):
    def test_key_is_stable_for_same_inputs(self):
        key1 = task_idempotency_key("foo", "bar", 123)
        key2 = task_idempotency_key("foo", "bar", 123)
        self.assertEqual(key1, key2)

    def test_key_changes_with_different_args(self):
        key1 = task_idempotency_key("foo", "bar")
        key2 = task_idempotency_key("foo", "baz")
        self.assertNotEqual(key1, key2)

    def test_key_has_expected_prefix(self):
        key = task_idempotency_key("my_task", "arg1")
        self.assertTrue(key.startswith("celery:idempotency:my_task:arg1"))


class IdempotentTaskTests(TestCase):
    def setUp(self):
        self.calls = []

    def test_first_call_executes_body(self):
        decorator = IdempotentTask(
            key_func=lambda *args, **kwargs: task_idempotency_key("test", "first"),
            timeout=60,
        )

        @decorator
        def my_task(x):
            self.calls.append(x)

        my_task(1)
        self.assertEqual(self.calls, [1])

    def test_second_call_skips_body(self):
        decorator = IdempotentTask(
            key_func=lambda *args, **kwargs: task_idempotency_key("test", "duplicate"),
            timeout=60,
        )

        @decorator
        def my_task(x):
            self.calls.append(x)

        my_task(1)
        my_task(2)
        self.assertEqual(self.calls, [1])

    def test_different_keys_both_execute(self):
        decorator = IdempotentTask(
            key_func=lambda x: task_idempotency_key("test", x),
            timeout=60,
        )

        @decorator
        def my_task(x):
            self.calls.append(x)

        my_task("a")
        my_task("b")
        self.assertEqual(self.calls, ["a", "b"])

    def test_lock_expires_after_timeout(self):
        decorator = IdempotentTask(
            key_func=lambda *args, **kwargs: task_idempotency_key("test", "expiring"),
            timeout=1,
        )

        @decorator
        def my_task(x):
            self.calls.append(x)

        my_task(1)
        self.assertEqual(self.calls, [1])

        cache.delete(task_idempotency_key("test", "expiring"))
        my_task(2)
        self.assertEqual(self.calls, [1, 2])


class ClientIpTests(TestCase):
    def _request(self, **meta):
        from django.test import RequestFactory
        return RequestFactory().get('/', **meta)

    @override_settings(TRUSTED_PROXY_COUNT=1)
    def test_spoofed_leftmost_forwarded_ip_is_ignored(self):
        from utils.net import get_client_ip
        request = self._request(HTTP_X_FORWARDED_FOR='6.6.6.6, 203.0.113.9', REMOTE_ADDR='10.0.0.1')
        self.assertEqual(get_client_ip(request), '203.0.113.9')

    @override_settings(TRUSTED_PROXY_COUNT=0)
    def test_no_trusted_proxy_uses_remote_addr(self):
        from utils.net import get_client_ip
        request = self._request(HTTP_X_FORWARDED_FOR='6.6.6.6', REMOTE_ADDR='10.0.0.1')
        self.assertEqual(get_client_ip(request), '10.0.0.1')

    @override_settings(TRUSTED_PROXY_COUNT=2)
    def test_short_chain_falls_back_to_remote_addr(self):
        from utils.net import get_client_ip
        request = self._request(HTTP_X_FORWARDED_FOR='203.0.113.9', REMOTE_ADDR='10.0.0.1')
        self.assertEqual(get_client_ip(request), '10.0.0.1')


import base64 as _b64
from django.core.files.uploadedfile import SimpleUploadedFile
from utils.sanitize import safe_cell, safe_row
from utils.uploads import InvalidImage, MAX_IMAGE_BYTES, validate_image_upload

_PNG = b'\x89PNG\r\n\x1a\n' + b'\x00' * 32


class SanitizeTests(SimpleTestCase):
    def test_formula_prefixes_are_neutralised(self):
        for bad in ('=1+1', '+SUM(A1)', '-2+3', '@cmd', '\tx', '\rx'):
            self.assertTrue(safe_cell(bad).startswith("'"))

    def test_safe_values_untouched(self):
        self.assertEqual(safe_row(['Ada', 5, None, '2024-01-01', -3]), ['Ada', 5, None, '2024-01-01', -3])


class ImageUploadValidationTests(SimpleTestCase):
    def _uri(self, raw, mime='image/png'):
        return f"data:{mime};base64,{_b64.b64encode(raw).decode()}"

    def test_valid_png_data_uri(self):
        uri = self._uri(_PNG)
        self.assertEqual(validate_image_upload(data_uri=uri), uri)

    def test_svg_and_html_rejected(self):
        with self.assertRaises(InvalidImage):
            validate_image_upload(data_uri=self._uri(b'<svg onload=alert(1)></svg>', 'image/svg+xml'))
        with self.assertRaises(InvalidImage):
            validate_image_upload(data_uri=self._uri(b'<html></html>'))

    def test_bad_base64_rejected(self):
        with self.assertRaises(InvalidImage):
            validate_image_upload(data_uri='data:image/png;base64,!!!notbase64')

    def test_oversize_rejected(self):
        with self.assertRaises(InvalidImage):
            validate_image_upload(data_uri=self._uri(_PNG + b'0' * MAX_IMAGE_BYTES))

    def test_file_magic_bytes_checked(self):
        ok = SimpleUploadedFile('a.png', _PNG, content_type='image/png')
        self.assertIs(validate_image_upload(file_obj=ok), ok)
        bad = SimpleUploadedFile('a.png', b'GARBAGE-NOT-AN-IMAGE', content_type='image/png')
        with self.assertRaises(InvalidImage):
            validate_image_upload(file_obj=bad)


class DefaultThrottlingTests(TestCase):
    def setUp(self):
        from django.core.cache import cache

        cache.clear()

    @override_settings(API_THROTTLING_ENABLED=True)
    def test_anonymous_requests_are_throttled_once_limit_is_reached(self):
        from unittest.mock import patch
        from rest_framework.test import APIClient
        from utils.throttling import ClientIPAnonThrottle

        with patch.object(ClientIPAnonThrottle, 'THROTTLE_RATES', {'anon': '3/min'}):
            statuses = [APIClient().get('/api/warmup/').status_code for _ in range(5)]
        self.assertEqual(statuses[:3], [200, 200, 200])
        self.assertEqual(statuses[3:], [429, 429])

    @override_settings(API_THROTTLING_ENABLED=False)
    def test_throttling_can_be_disabled(self):
        from unittest.mock import patch
        from rest_framework.test import APIClient
        from utils.throttling import ClientIPAnonThrottle

        with patch.object(ClientIPAnonThrottle, 'THROTTLE_RATES', {'anon': '1/min'}):
            statuses = [APIClient().get('/api/warmup/').status_code for _ in range(4)]
        self.assertNotIn(429, statuses)
