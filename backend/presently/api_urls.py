from django.urls import path, include
from rest_framework import permissions
from drf_yasg.views import get_schema_view
from drf_yasg import openapi
from django.conf import settings
from django.http import JsonResponse
import time

from django.db import connection
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from presently.firebase_config import initialize_firebase

def health_check(request):
    return JsonResponse({"status": "ok"}, status=200)



@api_view(['GET'])
@permission_classes([AllowAny])
def warmup_view(request):
    """Lightweight endpoint for frontend app-load warmup."""
    start = time.time()
    firebase_initialized = initialize_firebase()

    with connection.cursor() as cursor:
        cursor.execute('SELECT 1')

    elapsed = round((time.time() - start) * 1000)
    return Response({
        'status': 'warm',
        'db_ms': elapsed,
        'firebase_initialized': firebase_initialized,
    })

schema_view = get_schema_view(
   openapi.Info(
      title="Presently API",
      default_version='v1',
      description="""
      # Presently API Documentation
      
      Complete API for the Presently attendance management system.
      
      ## Features
      - 🔐 JWT Authentication
      - 🎓 Institution, College, Department Management
      - 📚 Course Management
      - ✅ Attendance Sessions & Check-ins
      - 📊 Real-time Analytics & Insights
      - 🔔 Push Notifications (FCM)
      - 📄 PDF/Excel Report Generation
      - 🎯 Automated Exam Clearance
      - 🗺️ GPS Geofencing
      - 📱 QR Code Scanning
      
      ## Authentication
      Use JWT tokens obtained from `/api/auth/login/` endpoint.
      Include in request headers: `Authorization: Bearer <token>`
      """,
      contact=openapi.Contact(email="contact@getpresently.com.ng"),
      license=openapi.License(name="Proprietary License"),
   ),
   public=True,
   permission_classes=(permissions.AllowAny,),
)

urlpatterns = [
    # Health Check
    path('health/', health_check, name='health-check'),
    path('warmup/', warmup_view, name='warmup'),
    
    # Core APIs
    path('', include('institutions.urls')),  # Auth, Institutions, Courses, Sessions, Attendance
    
    # Feature APIs
    path('auth/security/', include('accounts.urls')),  # Device recognition, anomaly alerts
    path('attendance/', include('attendance.urls')),  # GPS-verified attendance submission
    path('notifications/', include('notifications.urls')),  # Push notifications, FCM
    path('analytics/', include('analytics.urls')),  # Real-time analytics, insights
    path('reports/', include('reports.urls')),  # PDF/Excel exports
    path('blog/', include('blog.urls')),  # Blog posts, tags, categories, newsletter
    path('exam-clearance/', include('exam_clearance.urls')),  # Exam clearance management
    path('system/', include('system.urls')),  # System logs, stats, config
    path('billing/', include('billing.urls')),  # Billing, plans, subscriptions
]

if settings.DEBUG or settings.ENABLE_API_DOCS:
    urlpatterns += [
        # API Documentation
        path('swagger<format>/', schema_view.without_ui(cache_timeout=0), name='schema-json'),
        path('swagger/', schema_view.with_ui('swagger', cache_timeout=0), name='schema-swagger-ui'),
        path('redoc/', schema_view.with_ui('redoc', cache_timeout=0), name='schema-redoc'),
        path('', schema_view.with_ui('swagger', cache_timeout=0), name='api-root'),
    ]
