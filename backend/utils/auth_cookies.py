from datetime import timedelta

from django.conf import settings

REFRESH_COOKIE_NAME = 'presently_refresh'
REMEMBER_COOKIE_NAME = 'presently_remember'
COOKIE_PATH = '/api/auth/'
TOKEN_DELIVERY_HEADER = 'HTTP_X_TOKEN_DELIVERY'


def wants_cookie_tokens(request) -> bool:
    """Web clients opt in to cookie-based refresh tokens; mobile keeps receiving them in the body."""
    return (request.META.get(TOKEN_DELIVERY_HEADER) or '').strip().lower() == 'cookie'


def _remember_requested(request) -> bool:
    try:
        data = request.data
    except Exception:
        return True
    value = data.get('rememberMe', data.get('remember_me', None))
    if value is None:
        return request.COOKIES.get(REMEMBER_COOKIE_NAME, '1') != '0'
    return str(value).strip().lower() not in ('false', '0', 'no')


def _cookie_kwargs(max_age):
    kwargs = {
        'httponly': True,
        'secure': not settings.DEBUG,
        'samesite': 'Lax',
        'path': COOKIE_PATH,
    }
    domain = getattr(settings, 'REFRESH_COOKIE_DOMAIN', None)
    if domain:
        kwargs['domain'] = domain
    if max_age is not None:
        kwargs['max_age'] = int(max_age)
    return kwargs


def _refresh_lifetime_seconds():
    lifetime = settings.SIMPLE_JWT.get('REFRESH_TOKEN_LIFETIME', timedelta(days=7))
    return lifetime.total_seconds()


def set_refresh_cookie(response, refresh_token, remember=True):
    max_age = _refresh_lifetime_seconds() if remember else None
    response.set_cookie(REFRESH_COOKIE_NAME, refresh_token, **_cookie_kwargs(max_age))
    response.set_cookie(REMEMBER_COOKIE_NAME, '1' if remember else '0', **_cookie_kwargs(max_age))
    return response


def clear_refresh_cookie(response):
    for name in (REFRESH_COOKIE_NAME, REMEMBER_COOKIE_NAME):
        response.delete_cookie(name, path=COOKIE_PATH, samesite='Lax', domain=getattr(settings, 'REFRESH_COOKIE_DOMAIN', None))
    return response


def refresh_from_cookie(request):
    return request.COOKIES.get(REFRESH_COOKIE_NAME)


def deliver_tokens(request, response):
    """For cookie-mode web clients, move the refresh token out of the JSON body into an HttpOnly cookie."""
    if not wants_cookie_tokens(request) or not isinstance(getattr(response, 'data', None), dict):
        return response

    data = response.data
    refresh = data.pop('refresh', None)
    tokens = data.get('tokens')
    if isinstance(tokens, dict):
        refresh = tokens.pop('refresh', None) or refresh
    if refresh:
        set_refresh_cookie(response, refresh, remember=_remember_requested(request))
    return response


def cookie_tokens(view):
    from functools import wraps

    @wraps(view)
    def wrapper(request, *args, **kwargs):
        response = view(request, *args, **kwargs)
        return deliver_tokens(request, response)

    return wrapper
