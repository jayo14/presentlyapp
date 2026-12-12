import json
import logging

import requests
from django.conf import settings
from django.utils.decorators import method_decorator
from django_ratelimit.decorators import ratelimit
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

logger = logging.getLogger(__name__)

GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent'
CHAT_MODEL = 'gemini-2.5-flash'
VISION_MODEL = 'gemini-2.5-flash'
REQUEST_TIMEOUT = 30
MAX_MESSAGE_CHARS = 2000
MAX_IMAGE_BASE64_CHARS = 7_000_000

SYSTEM_INSTRUCTION = (
    "You are 'Presently AI', a helpful assistant for the Presently Attendance Management System. "
    "Help students and lecturers with attendance related queries: scanning QR codes, reading analytics, "
    "creating sessions, drafting messages about low attendance. Keep answers concise, professional and friendly."
)

TIMETABLE_PROMPT = (
    "Analyze this image of a school timetable. Extract the schedule details into a list. For each entry, "
    "identify the Course Code, Day of the week (e.g., Monday), Start Time (HH:MM 24h format), End Time "
    "(HH:MM 24h format), and Venue. If a venue isn't explicitly stated, use 'TBA'. Ignore empty slots."
)

TIMETABLE_SCHEMA = {
    'type': 'ARRAY',
    'items': {
        'type': 'OBJECT',
        'properties': {
            'courseCode': {'type': 'STRING'},
            'day': {'type': 'STRING'},
            'startTime': {'type': 'STRING'},
            'endTime': {'type': 'STRING'},
            'venue': {'type': 'STRING'},
        },
    },
}


class AiUnavailable(Exception):
    pass


def _generate(model, body):
    api_key = getattr(settings, 'GEMINI_API_KEY', '')
    if not api_key:
        raise AiUnavailable('AI service is not configured.')
    response = requests.post(
        GEMINI_ENDPOINT.format(model=model),
        json=body,
        headers={'x-goog-api-key': api_key, 'Content-Type': 'application/json'},
        timeout=REQUEST_TIMEOUT,
    )
    response.raise_for_status()
    payload = response.json()
    parts = payload['candidates'][0]['content']['parts']
    return ''.join(part.get('text', '') for part in parts)


def _limited(request):
    if getattr(request, 'limited', False):
        return Response(
            {'error': 'Too many AI requests. Please wait a minute and try again.'},
            status=status.HTTP_429_TOO_MANY_REQUESTS,
        )
    return None


class AiChatView(APIView):
    permission_classes = [IsAuthenticated]

    @method_decorator(ratelimit(key='user', rate='20/m', method='POST', block=False))
    def post(self, request):
        limited = _limited(request)
        if limited:
            return limited

        message = str(request.data.get('message') or '').strip()
        if not message:
            return Response({'error': 'message is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if len(message) > MAX_MESSAGE_CHARS:
            return Response(
                {'error': 'message must be at most {} characters.'.format(MAX_MESSAGE_CHARS)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        body = {
            'systemInstruction': {'parts': [{'text': SYSTEM_INSTRUCTION}]},
            'contents': [{'role': 'user', 'parts': [{'text': message}]}],
        }
        try:
            text = _generate(CHAT_MODEL, body)
        except AiUnavailable as exc:
            return Response({'error': str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except Exception:
            logger.exception('Gemini chat request failed')
            return Response({'error': 'The AI service is temporarily unavailable.'}, status=status.HTTP_502_BAD_GATEWAY)
        return Response({'reply': text})


class AiTimetableView(APIView):
    permission_classes = [IsAuthenticated]

    @method_decorator(ratelimit(key='user', rate='5/m', method='POST', block=False))
    def post(self, request):
        limited = _limited(request)
        if limited:
            return limited

        image = str(request.data.get('image') or '')
        image = image.split(',', 1)[1] if image.startswith('data:') and ',' in image else image
        if not image:
            return Response({'error': 'image is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if len(image) > MAX_IMAGE_BASE64_CHARS:
            return Response({'error': 'image is too large.'}, status=status.HTTP_400_BAD_REQUEST)

        body = {
            'contents': [{
                'role': 'user',
                'parts': [
                    {'inlineData': {'mimeType': 'image/jpeg', 'data': image}},
                    {'text': TIMETABLE_PROMPT},
                ],
            }],
            'generationConfig': {
                'responseMimeType': 'application/json',
                'responseSchema': TIMETABLE_SCHEMA,
            },
        }
        try:
            text = _generate(VISION_MODEL, body)
            entries = json.loads(text) if text else []
        except AiUnavailable as exc:
            return Response({'error': str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except Exception:
            logger.exception('Gemini timetable request failed')
            return Response({'error': 'Failed to analyze timetable image.'}, status=status.HTTP_502_BAD_GATEWAY)
        return Response({'entries': entries})
