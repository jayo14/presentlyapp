import json
import logging
import re

import requests as http
from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework import status

from institutions.models import Department, UserRole
from institutions.rbac import user_has_permission

from .models import (
    Plan, BillingOwner, BillingOwnerType, Subscription,
    SubscriptionStatus, DepartmentSeat, Payment, PaymentStatus,
)
from .serializers import (
    CheckoutRequestSerializer, CurrentPlanSerializer,
    DepartmentSeatSerializer,
)
from .services import (
    active_course_count, charge_metadata, get_active_subscription_for_user, record_successful_charge,
    set_status_by_paystack_code, transition_billing_owner, FREE_COURSE_LIMIT,
)
from .paystack import initialize_transaction, verify_transaction, verify_webhook_signature

logger = logging.getLogger(__name__)

PRO_PLAN_CODE = 'lecturer_pro_monthly'
REFERENCE_PATTERN = re.compile(r'[A-Za-z0-9_.=-]{1,100}')
CHECKOUT_CALLBACK_URL = f'{settings.FRONTEND_URL.rstrip("/")}/billing/callback'


def _user_can_manage_department_billing(user, department):
    if not user or not user.is_authenticated:
        return False
    if getattr(user, 'is_superuser', False):
        return True
    if user.institution_id and department.institution_id != user.institution_id:
        return False
    if user_has_permission(user, 'billing.department.manage'):
        return True
    return False


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def checkout_view(request):
    serializer = CheckoutRequestSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    plan_code = serializer.validated_data['plan_code']

    try:
        plan = Plan.objects.get(
            code=plan_code, is_active=True, price_kobo__gt=0,
            billing_owner_type=BillingOwnerType.SELF,
        )
    except Plan.DoesNotExist:
        return Response({'error': 'Invalid plan code.'}, status=status.HTTP_400_BAD_REQUEST)

    user = request.user
    if user.role != UserRole.LECTURER:
        return Response({'error': 'Lecturer Pro is for lecturer accounts.'}, status=status.HTTP_403_FORBIDDEN)
    current = get_active_subscription_for_user(user)
    if current and current.billing_owner.owner_type != BillingOwnerType.SELF:
        return Response(
            {'error': 'Your department already pays for your plan.', 'code': 'covered_by_department'},
            status=status.HTTP_409_CONFLICT,
        )

    with transaction.atomic():
        billing_owner, _ = BillingOwner.objects.get_or_create(
            owner_type=BillingOwnerType.SELF,
            owner_user=user,
        )

    metadata = {
        'plan_code': plan.code,
        'billing_owner_id': str(billing_owner.id),
        'user_id': str(user.id),
    }

    try:
        paystack_resp = initialize_transaction(
            email=user.email,
            amount_kobo=plan.price_kobo,
            callback_url=CHECKOUT_CALLBACK_URL,
            metadata=metadata,
        )
    except Exception as e:
        return Response(
            {'error': 'Failed to initialize payment. Please try again.'},
            status=status.HTTP_502_BAD_GATEWAY,
        )

    return Response({
        'authorization_url': paystack_resp['data']['authorization_url'],
        'reference': paystack_resp['data']['reference'],
    })


@csrf_exempt
@api_view(['POST'])
@permission_classes([AllowAny])
@authentication_classes([])
def webhook_view(request):
    signature = request.headers.get('x-paystack-signature')
    raw_body = request.body

    if not verify_webhook_signature(raw_body, signature):
        return Response({'error': 'Invalid signature.'}, status=status.HTTP_400_BAD_REQUEST)

    event = json.loads(raw_body)
    event_type = event.get('event')

    if event_type == 'charge.success':
        record_successful_charge(event)
    elif event_type == 'subscription.disable':
        set_status_by_paystack_code(event, SubscriptionStatus.CANCELED)
    elif event_type == 'invoice.payment_failed':
        set_status_by_paystack_code(event, SubscriptionStatus.PAST_DUE)

    return Response({'status': 'ok'})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me_view(request):
    user = request.user
    sub = get_active_subscription_for_user(user)

    plan = sub.plan if sub else None
    pro = Plan.objects.filter(code=PRO_PLAN_CODE, is_active=True).first()
    return Response(CurrentPlanSerializer({
        'billing_owner': sub.billing_owner if sub else None,
        'plan': plan,
        'status': sub.status if sub else 'FREE',
        'course_limit': plan.course_limit if plan else FREE_COURSE_LIMIT,
        'seat_limit': plan.seat_limit if plan else None,
        'is_active': True,
        'current_period_end': sub.current_period_end if sub else None,
        'course_count': active_course_count(user),
        'pro_price_kobo': pro.price_kobo if pro else None,
    }).data)


def _payment_result(subscription):
    if subscription is None:
        return Response({'status': 'needs_help'})
    return Response({
        'status': 'success',
        'plan_name': subscription.plan.name,
        'current_period_end': subscription.current_period_end,
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def verify_view(request):
    """Ask Paystack about one of the caller's payments and activate it if it went through."""
    reference = str(request.data.get('reference') or '').strip()
    if not REFERENCE_PATTERN.fullmatch(reference):
        return Response({'error': 'Enter the reference from your Paystack receipt.'}, status=status.HTTP_400_BAD_REQUEST)

    def belongs_to_caller(owner):
        if owner.owner_type == BillingOwnerType.SELF:
            return owner.owner_user_id == request.user.id
        return bool(owner.owner_department) and _user_can_manage_department_billing(request.user, owner.owner_department)

    not_found = Response(
        {'error': 'We could not find that payment on your account.'}, status=status.HTTP_404_NOT_FOUND,
    )
    payment = Payment.objects.filter(paystack_reference=reference).select_related(
        'billing_owner__owner_department', 'subscription__plan',
    ).first()
    if payment:
        return _payment_result(payment.subscription) if belongs_to_caller(payment.billing_owner) else not_found

    try:
        data = verify_transaction(reference).get('data') or {}
    except http.HTTPError as error:
        if error.response is not None and error.response.status_code in (400, 404):
            return not_found
        logger.exception('billing.verify_failed reference=%s', reference)
        return Response({'error': 'We could not reach Paystack. Please try again.'}, status=status.HTTP_502_BAD_GATEWAY)
    except (http.RequestException, ValueError):
        logger.exception('billing.verify_failed reference=%s', reference)
        return Response({'error': 'We could not reach Paystack. Please try again.'}, status=status.HTTP_502_BAD_GATEWAY)

    owner_id = str(charge_metadata(data).get('billing_owner_id') or '')
    owner = BillingOwner.objects.select_related('owner_department').filter(id=owner_id).first() if owner_id.isdigit() else None
    if owner is None or data.get('reference') != reference or not belongs_to_caller(owner):
        return not_found
    if data.get('status') != 'success':
        waiting = data.get('status') in ('pending', 'processing', 'ongoing', 'queued')
        return Response({'status': 'pending' if waiting else 'not_paid'})

    return _payment_result(record_successful_charge({'event': 'charge.success', 'source': 'verify', 'data': data}))


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def payments_view(request):
    payments = Payment.objects.filter(
        billing_owner__owner_user=request.user, status__in=[PaymentStatus.SUCCESS, PaymentStatus.REFUNDED],
    ).select_related('subscription__plan').order_by('-paid_at')[:50]
    return Response([{
        'reference': payment.paystack_reference,
        'amount_kobo': payment.amount_kobo,
        'status': payment.status,
        'paid_at': payment.paid_at,
        'plan_name': payment.subscription.plan.name if payment.subscription else None,
    } for payment in payments])


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def department_subscribe_view(request, department_id):
    try:
        department = Department.objects.get(id=department_id)
    except Department.DoesNotExist:
        return Response({'error': 'Department not found.'}, status=status.HTTP_404_NOT_FOUND)

    if not _user_can_manage_department_billing(request.user, department):
        return Response({'error': 'Forbidden.'}, status=status.HTTP_403_FORBIDDEN)

    plan_code = request.data.get('plan_code')
    if not plan_code:
        return Response({'error': 'plan_code is required.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        plan = Plan.objects.get(
            code=plan_code, is_active=True, price_kobo__gt=0,
            billing_owner_type=BillingOwnerType.DEPARTMENT,
        )
    except Plan.DoesNotExist:
        return Response({'error': 'Invalid department plan code.'}, status=status.HTTP_400_BAD_REQUEST)

    with transaction.atomic():
        billing_owner, _ = BillingOwner.objects.get_or_create(
            owner_type=BillingOwnerType.DEPARTMENT,
            owner_department=department,
        )

    metadata = {
        'plan_code': plan.code,
        'billing_owner_id': str(billing_owner.id),
        'department_id': str(department.id),
    }

    try:
        paystack_resp = initialize_transaction(
            email=request.user.email,
            amount_kobo=plan.price_kobo,
            callback_url=CHECKOUT_CALLBACK_URL,
            metadata=metadata,
        )
    except Exception as e:
        return Response(
            {'error': 'Failed to initialize payment. Please try again.'},
            status=status.HTTP_502_BAD_GATEWAY,
        )

    return Response({
        'authorization_url': paystack_resp['data']['authorization_url'],
        'reference': paystack_resp['data']['reference'],
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def department_assign_seat_view(request, department_id):
    try:
        department = Department.objects.get(id=department_id)
    except Department.DoesNotExist:
        return Response({'error': 'Department not found.'}, status=status.HTTP_404_NOT_FOUND)

    if not _user_can_manage_department_billing(request.user, department):
        return Response({'error': 'Forbidden.'}, status=status.HTTP_403_FORBIDDEN)

    user_id = request.data.get('user_id')
    if not user_id:
        return Response({'error': 'user_id is required.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        target_user = get_user_model().objects.get(id=user_id)
    except get_user_model().DoesNotExist:
        return Response({'error': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)
    if target_user.institution_id != department.institution_id:
        return Response({'error': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

    billing_owner = BillingOwner.objects.filter(
        owner_type=BillingOwnerType.DEPARTMENT,
        owner_department=department,
    ).first()

    if not billing_owner:
        return Response(
            {'error': 'Department has no subscription. Subscribe first.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    sub = Subscription.objects.filter(
        billing_owner=billing_owner,
        status__in=[SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING],
        current_period_end__gte=timezone.now(),
    ).select_related('plan').first()

    if not sub:
        return Response(
            {'error': 'No active subscription for this department.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    available = sub.available_seats()
    if available is not None and available < 1:
        return Response(
            {
                'error': 'No available seats. Upgrade your plan.',
                'code': 'plan_limit_exceeded',
                'seat_limit': sub.plan.seat_limit,
            },
            status=status.HTTP_402_PAYMENT_REQUIRED,
        )

    if target_user.department_id != department.id:
        return Response(
            {'error': 'User does not belong to this department.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    seat = transition_billing_owner(target_user, billing_owner)

    if not seat:
        return Response(
            {'error': 'Could not assign seat. No active subscription.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    return Response(DepartmentSeatSerializer(seat).data)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def department_revoke_seat_view(request, department_id, user_id):
    try:
        department = Department.objects.get(id=department_id)
    except Department.DoesNotExist:
        return Response({'error': 'Department not found.'}, status=status.HTTP_404_NOT_FOUND)

    if not _user_can_manage_department_billing(request.user, department):
        return Response({'error': 'Forbidden.'}, status=status.HTTP_403_FORBIDDEN)

    try:
        target_user = get_user_model().objects.get(id=user_id)
    except get_user_model().DoesNotExist:
        return Response({'error': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)
    if target_user.institution_id != department.institution_id:
        return Response({'error': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

    updated = DepartmentSeat.objects.filter(
        user=target_user,
        subscription__billing_owner__owner_department=department,
        is_active=True,
    ).update(is_active=False)

    if not updated:
        return Response(
            {'error': 'No active seat found for this user.'},
            status=status.HTTP_404_NOT_FOUND,
        )

    return Response({'status': 'seat_revoked'})
