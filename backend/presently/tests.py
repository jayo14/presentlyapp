import json
import os
import subprocess
import sys
from pathlib import Path

from django.test import SimpleTestCase

BACKEND_DIR = Path(__file__).resolve().parent.parent


def _production_settings(**extra_env):
    env = {k: v for k, v in os.environ.items() if k not in ('DEBUG', 'SECRET_KEY', 'DATABASE_URL', 'REDIS_URL')}
    env.update({'DEBUG': 'False', 'SECRET_KEY': 'unit-test-production-key'})
    env.update(extra_env)
    code = (
        'import json, django\n'
        'from django.conf import settings\n'
        'import os\n'
        'os.environ["DJANGO_SETTINGS_MODULE"] = "presently.settings"\n'
        'print(json.dumps({"cors": settings.CORS_ALLOWED_ORIGINS, "csrf": settings.CSRF_TRUSTED_ORIGINS,'
        ' "allow_all": settings.CORS_ALLOW_ALL_ORIGINS}))\n'
    )
    result = subprocess.run(
        [sys.executable, '-W', 'ignore', '-c', code],
        cwd=BACKEND_DIR, env=env, capture_output=True, text=True, timeout=60,
    )
    assert result.returncode == 0, result.stderr
    return json.loads(result.stdout.strip().splitlines()[-1])


class ProductionSettingsTests(SimpleTestCase):
    def test_no_development_origins_trusted_in_production(self):
        cfg = _production_settings()
        for origin in cfg['cors'] + cfg['csrf']:
            self.assertNotIn('localhost', origin)
            self.assertNotIn('127.0.0.1', origin)
            self.assertNotIn('github.dev', origin)
        self.assertFalse(cfg['allow_all'])

    def test_extra_origins_can_be_supplied_via_environment(self):
        cfg = _production_settings(
            CORS_ALLOWED_ORIGINS='https://staging.example.com',
            CSRF_TRUSTED_ORIGINS='https://staging.example.com',
        )
        self.assertIn('https://staging.example.com', cfg['cors'])
        self.assertIn('https://staging.example.com', cfg['csrf'])

    def test_production_origins_are_https(self):
        cfg = _production_settings()
        for origin in cfg['cors'] + cfg['csrf']:
            self.assertTrue(origin.startswith('https://'), origin)
