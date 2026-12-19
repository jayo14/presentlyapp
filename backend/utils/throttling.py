from django.conf import settings
from rest_framework.throttling import AnonRateThrottle, UserRateThrottle

from utils.net import get_client_ip


class _SwitchableMixin:
    def allow_request(self, request, view):
        if not getattr(settings, 'API_THROTTLING_ENABLED', True):
            return True
        return super().allow_request(request, view)


class ClientIPAnonThrottle(_SwitchableMixin, AnonRateThrottle):
    """Anonymous throttle keyed on the proxy-aware client IP."""

    def get_ident(self, request):
        return get_client_ip(request) or super().get_ident(request)


class DefaultUserThrottle(_SwitchableMixin, UserRateThrottle):
    pass
