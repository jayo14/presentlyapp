from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from utils.tenancy import scope_for_admin
from django.shortcuts import get_object_or_404
from django.utils import timezone
from institutions.models import User, UserRole
from .models import Notification, FCMDevice, NotificationPreference
from .serializers import (
    NotificationSerializer, FCMDeviceSerializer, NotificationPreferenceSerializer,
    SendNotificationSerializer, BroadcastNotificationSerializer
)


class NotificationListView(generics.ListAPIView):
    """List user notifications"""
    permission_classes = [IsAuthenticated]
    serializer_class = NotificationSerializer
    
    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Notification.objects.none()
        return Notification.objects.filter(user=self.request.user)


class NotificationDetailView(generics.RetrieveDestroyAPIView):
    """Get or delete one of the caller's own notifications"""
    permission_classes = [IsAuthenticated]
    serializer_class = NotificationSerializer
    
    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Notification.objects.none()
        return Notification.objects.filter(user=self.request.user)


class MarkNotificationReadView(APIView):
    """Mark notification as read"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request, pk):
        notification = get_object_or_404(Notification, pk=pk, user=request.user)
        notification.is_read = True
        notification.read_at = timezone.now()
        notification.save()
        return Response({'message': 'Notification marked as read', 'id': pk})


class MarkAllReadView(APIView):
    """Mark all notifications as read"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        count = Notification.objects.filter(user=request.user, is_read=False).update(
            is_read=True,
            read_at=timezone.now()
        )
        return Response({'message': 'All notifications marked as read', 'count': count})


class UnreadCountView(APIView):
    """Get unread notification count"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        count = Notification.objects.filter(user=request.user, is_read=False).count()
        return Response({'unread_count': count})


class FCMDeviceListView(generics.ListAPIView):
    """List FCM devices"""
    permission_classes = [IsAuthenticated]
    serializer_class = FCMDeviceSerializer
    
    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return FCMDevice.objects.none()
        return FCMDevice.objects.filter(user=self.request.user)


class RegisterFCMDeviceView(APIView):
    """Register FCM device token"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        registration_token = request.data.get('registration_token')
        if not registration_token:
            return Response({'registration_token': ['This field is required.']}, status=status.HTTP_400_BAD_REQUEST)

        device, created = FCMDevice.objects.get_or_create(
            registration_token=registration_token,
            defaults={'user': request.user}
        )

        if not created:
            device.user = request.user
            device.is_active = True

        serializer = FCMDeviceSerializer(device, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class FCMDeviceDetailView(generics.RetrieveAPIView):
    """Get FCM device details"""
    permission_classes = [IsAuthenticated]
    serializer_class = FCMDeviceSerializer
    
    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return FCMDevice.objects.none()
        return FCMDevice.objects.filter(user=self.request.user)


class DeactivateFCMDeviceView(APIView):
    """Deactivate FCM device"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request, pk):
        device = get_object_or_404(FCMDevice, pk=pk, user=request.user)
        device.is_active = False
        device.save()
        return Response({'message': 'FCM device deactivated', 'id': pk})


class NotificationPreferencesView(APIView):
    """Get/Update notification preferences"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        preferences, _ = NotificationPreference.objects.get_or_create(user=request.user)
        serializer = NotificationPreferenceSerializer(preferences)
        return Response(serializer.data)
    
    def patch(self, request):
        preferences, _ = NotificationPreference.objects.get_or_create(user=request.user)
        serializer = NotificationPreferenceSerializer(preferences, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class SendNotificationView(APIView):
    """Send notification to specific users"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        # Only admins can send notifications
        if request.user.role != UserRole.ADMIN:
            return Response(
                {'error': 'Only administrators can send notifications'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        serializer = SendNotificationSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        user_ids = serializer.validated_data['user_ids']
        title = serializer.validated_data['title']
        message = serializer.validated_data['message']
        notification_type = serializer.validated_data['notification_type']
        data = serializer.validated_data.get('data')
        
        # Create notifications for specified users
        notifications = []
        failed_user_ids = []
        
        audience = scope_for_admin(User.objects.all(), request.user, 'institution_id')
        for user_id in user_ids:
            try:
                user = audience.get(id=user_id)
                notification = Notification.objects.create(
                    user=user,
                    title=title,
                    message=message,
                    notification_type=notification_type,
                    data=data
                )
                notifications.append(notification)
            except User.DoesNotExist:
                failed_user_ids.append(str(user_id))
        
        response_data = {
            'message': 'Notifications sent successfully',
            'recipients': len(notifications)
        }
        
        if failed_user_ids:
            response_data['warning'] = f'Failed to send to {len(failed_user_ids)} user(s)'
            response_data['failed_user_ids'] = failed_user_ids
        
        return Response(response_data)


class BroadcastNotificationView(APIView):
    """Broadcast notification to all users or specific groups"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        # Only admins can broadcast notifications
        if request.user.role != UserRole.ADMIN:
            return Response(
                {'error': 'Only administrators can broadcast notifications'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        serializer = BroadcastNotificationSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        title = serializer.validated_data['title']
        message = serializer.validated_data['message']
        notification_type = serializer.validated_data['notification_type']
        data = serializer.validated_data.get('data')
        target_role = serializer.validated_data.get('target_role', 'ALL')
        
        # Get target users
        audience = scope_for_admin(User.objects.filter(is_active=True), request.user, 'institution_id')
        if target_role == 'ALL':
            users = audience
        else:
            users = audience.filter(role=target_role)
        
        notifications = Notification.objects.bulk_create(
            (
                Notification(
                    user=user,
                    title=title,
                    message=message,
                    notification_type=notification_type,
                    data=data,
                )
                for user in users.iterator(chunk_size=500)
            ),
            batch_size=500,
        )

        return Response({
            'message': 'Notification broadcasted successfully',
            'recipients': len(notifications)
        })

