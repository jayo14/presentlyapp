from django.conf import settings


def get_client_ip(request) -> str:
    """Return the client IP, trusting only proxy hops we control.

    Proxies append the address they received the request from to the right of
    X-Forwarded-For, so anything to the left of the trusted hops is client
    controlled and must be ignored.
    """
    remote_addr = (request.META.get('REMOTE_ADDR') or '').strip()
    trusted_hops = int(getattr(settings, 'TRUSTED_PROXY_COUNT', 0) or 0)
    if trusted_hops <= 0:
        return remote_addr

    forwarded = [
        part.strip()
        for part in (request.META.get('HTTP_X_FORWARDED_FOR') or '').split(',')
        if part.strip()
    ]
    if len(forwarded) >= trusted_hops:
        return forwarded[-trusted_hops]
    return remote_addr
