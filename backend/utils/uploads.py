import base64
import binascii
import re

MAX_IMAGE_BYTES = 5 * 1024 * 1024

_DATA_URI = re.compile(r'^data:(?P<mime>image/[a-zA-Z0-9.+-]+);base64,(?P<data>.+)$', re.DOTALL)

_SIGNATURES = (
    (b'\xff\xd8\xff', 'image/jpeg'),
    (b'\x89PNG\r\n\x1a\n', 'image/png'),
    (b'GIF87a', 'image/gif'),
    (b'GIF89a', 'image/gif'),
)


class InvalidImage(ValueError):
    pass


def sniff_image_type(head: bytes):
    for sig, mime in _SIGNATURES:
        if head.startswith(sig):
            return mime
    if head[:4] == b'RIFF' and head[8:12] == b'WEBP':
        return 'image/webp'
    return None


def _validate_bytes(raw: bytes):
    if not raw:
        raise InvalidImage('Image is empty.')
    if len(raw) > MAX_IMAGE_BYTES:
        raise InvalidImage('Image must be 5 MB or smaller.')
    mime = sniff_image_type(raw[:16])
    if not mime:
        raise InvalidImage('Unsupported image format. Use JPEG, PNG, WebP or GIF.')
    return mime


def validate_image_upload(file_obj=None, data_uri=None):
    """Return a value safe to hand to Cloudinary, or raise InvalidImage."""
    if file_obj is not None:
        if getattr(file_obj, 'size', 0) > MAX_IMAGE_BYTES:
            raise InvalidImage('Image must be 5 MB or smaller.')
        head = file_obj.read(16)
        file_obj.seek(0)
        if not sniff_image_type(head):
            raise InvalidImage('Unsupported image format. Use JPEG, PNG, WebP or GIF.')
        return file_obj

    if not isinstance(data_uri, str):
        raise InvalidImage('Invalid image data.')
    if len(data_uri) > MAX_IMAGE_BYTES * 4 // 3 + 200:
        raise InvalidImage('Image must be 5 MB or smaller.')
    match = _DATA_URI.match(data_uri.strip())
    if not match:
        raise InvalidImage('Image must be a base64 data URI (data:image/...;base64,...).')
    try:
        raw = base64.b64decode(match.group('data'), validate=True)
    except (binascii.Error, ValueError):
        raise InvalidImage('Image data is not valid base64.')
    _validate_bytes(raw)
    return data_uri.strip()
