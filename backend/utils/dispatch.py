import logging

from django.conf import settings

logger = logging.getLogger(__name__)


def enqueue(task, *args, **kwargs):
    try:
        if str(getattr(settings, 'CELERY_BROKER_URL', '')).startswith('memory'):
            task.apply(args=args, kwargs=kwargs)
        else:
            task.delay(*args, **kwargs)
    except Exception as exc:
        logger.error("Could not enqueue %s: %s", getattr(task, 'name', task), exc)
