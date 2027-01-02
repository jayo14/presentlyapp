import json
import logging
from datetime import timedelta

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import APIException
from rest_framework.response import Response

from .models import (
    Subscription, SubscriptionStatus, BillingOwner,
    BillingOwnerType, DepartmentSeat, AccountCredit,
    Payment, PaymentStatus, Plan, PlanInterval,
)

logger = logging.getLogger(__name__)

FREE_COURSE_LIMIT = 1
PLAN_PERIODS = {
    PlanInterval.MONTHLY: timedelta(days=30),
    PlanInterval.YEARLY: timedelta(days=365),
}


class PlanLimitExceeded(APIException):
    status_code = 402


def active_course_count(user):
    from django.db.models import Q
    from institutions.models import Course

    return Course.objects.filter(
        Q(lecturer=user) | Q(
            memberships__user=user,
            memberships__role__in=['LECTURER', 'CO_LECTURER'],
            memberships__is_active=True,
        ),
        is_active=True,
    ).distinct().count()


def check_course_limit(user):
    """Raise when the user's plan has no room for another course."""
    from django.contrib.auth import get_user_model

    get_user_model().objects.select_for_update().get(pk=user.pk)
    sub = get_active_subscription_for_user(user)
    limit = sub.plan.course_limit if sub else FREE_COURSE_LIMIT
    if limit is None:
        return

    if active_course_count(user) >= limit:
        allowance = f'{limit} course' if limit == 1 else f'{limit} courses'
        raise PlanLimitExceeded({
            'error': f'Your plan covers {allowance}. Upgrade to Lecturer Pro to add more.',
            'code': 'plan_limit_exceeded',
            'limit': limit,
        })


def charge_metadata(data):
    metadata = data.get('metadata') or {}
    if isinstance(metadata, str):
        try:
            metadata = json.loads(metadata)
        except ValueError:
            metadata = {}
    return metadata if isinstance(metadata, dict) else {}


@transaction.atomic
def record_successful_charge(event_data):
    """Record a verified Paystack charge and activate what was paid for."""
    data = event_data.get('data') or {}
    reference = data.get('reference')
    metadata = charge_metadata(data)

    plan = Plan.objects.filter(code=metadata.get('plan_code')).first()
    owner_id = str(metadata.get('billing_owner_id') or '')
    owner = BillingOwner.objects.select_for_update().filter(id=owner_id).first() if owner_id.isdigit() else None
    if not reference or not plan or not owner:
        logger.error('billing.charge_unmatched reference=%s', reference)
        return None

    amount = data.get('amount') or 0
    payment, created = Payment.objects.get_or_create(
        paystack_reference=reference,
        defaults={
            'billing_owner': owner,
            'amount_kobo': amount,
            'currency': data.get('currency') or 'NGN',
            'status': PaymentStatus.SUCCESS,
            'paid_at': timezone.now(),
            'raw_webhook_payload': event_data,
        },
    )
    if not created:
        return payment.subscription

    period = PLAN_PERIODS.get(plan.interval)
    if (
        period is None
        or plan.price_kobo <= 0
        or amount < plan.price_kobo
        or payment.currency != 'NGN'
        or plan.billing_owner_type != owner.owner_type
    ):
        logger.error('billing.charge_rejected reference=%s plan=%s amount=%s', reference, plan.code, amount)
        return None

    now = timezone.now()
    sub = Subscription.objects.filter(billing_owner=owner, plan=plan).order_by('-current_period_end').first()
    if sub is None:
        sub = Subscription(billing_owner=owner, plan=plan)
    paid_up = (
        sub.pk
        and sub.status in (SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING)
        and sub.current_period_end >= now
        and sub.payments.filter(status=PaymentStatus.SUCCESS).exists()
    )
    if paid_up:
        sub.current_period_end += period
    else:
        sub.current_period_start = now
        sub.current_period_end = now + period
    sub.status = SubscriptionStatus.ACTIVE
    sub.save()
    payment.subscription = sub
    payment.save(update_fields=['subscription'])

    replaced = Subscription.objects.filter(
        billing_owner=owner,
        status__in=[SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING],
    ).exclude(pk=sub.pk)
    DepartmentSeat.objects.filter(subscription__in=replaced, is_active=True).exclude(
        user__in=sub.seats.values('user'),
    ).update(subscription=sub)
    replaced.update(status=SubscriptionStatus.CANCELED)
    return sub


def set_status_by_paystack_code(event_data, new_status):
    code = (event_data.get('data') or {}).get('subscription_code')
    if code:
        Subscription.objects.filter(
            paystack_subscription_code=code, status=SubscriptionStatus.ACTIVE,
        ).update(status=new_status)


def get_active_subscription_for_user(user):
    dept_seat = DepartmentSeat.objects.filter(
        user=user, is_active=True,
        subscription__status__in=[
            SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING,
        ],
        subscription__current_period_end__gte=timezone.now(),
    ).select_related(
        'subscription', 'subscription__plan', 'subscription__billing_owner',
    ).first()

    if dept_seat:
        return dept_seat.subscription

    billing_owners = BillingOwner.objects.filter(
        owner_user=user, owner_type=BillingOwnerType.SELF
    )

    if not billing_owners.exists():
        return None

    owner = billing_owners.first()
    active = Subscription.objects.filter(
        billing_owner=owner,
        status__in=[SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING],
        current_period_end__gte=timezone.now(),
    ).select_related('plan').order_by('-current_period_end').first()

    return active


def has_paid_features(user, course_id=None):
    """Downloads and course analytics need a paid plan, held by the caller or by the course lecturer."""
    from institutions.models import Course, UserRole

    if getattr(user, 'is_superuser', False) or user.role == UserRole.ADMIN:
        return True
    if user.role == UserRole.LECTURER and get_active_subscription_for_user(user):
        return True
    course = Course.objects.select_related('lecturer').filter(pk=course_id).first() if course_id else None
    return bool(course and course.lecturer and get_active_subscription_for_user(course.lecturer))


def downloads_need_plan():
    return Response(
        {
            'error': 'Downloads are part of Lecturer Pro. Your registers are still here to read.',
            'code': 'plan_required',
        },
        status=402,
    )


@transaction.atomic
def transition_billing_owner(user, new_billing_owner):
    old_sub = Subscription.objects.filter(
        billing_owner__owner_user=user,
        billing_owner__owner_type=BillingOwnerType.SELF,
        status__in=[SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING],
        current_period_end__gte=timezone.now(),
    ).select_related('plan').first()

    if old_sub:
        now = timezone.now()
        total = (old_sub.current_period_end - old_sub.current_period_start).total_seconds()
        remaining = (old_sub.current_period_end - now).total_seconds()
        if total > 0 and remaining > 0:
            fraction = remaining / total
            unused_kobo = int(old_sub.plan.price_kobo * fraction)
            if unused_kobo > 0:
                AccountCredit.objects.create(
                    user=user,
                    amount_kobo=unused_kobo,
                    reason=f"superseded_by_department: {old_sub.plan.code}",
                )

        old_sub.status = SubscriptionStatus.CANCELED
        old_sub.save(update_fields=['status'])

    sub_for_department = Subscription.objects.filter(
        billing_owner=new_billing_owner,
        status__in=[SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING],
        current_period_end__gte=timezone.now(),
    ).first()

    if not sub_for_department:
        return None

    seat = DepartmentSeat.objects.filter(
        subscription__billing_owner=new_billing_owner,
        user=user,
    ).first()

    if seat:
        seat.is_active = True
        seat.subscription = sub_for_department
        seat.save(update_fields=['is_active', 'subscription'])
    else:
        seat = DepartmentSeat.objects.create(
            subscription=sub_for_department,
            user=user,
            is_active=True,
        )

    return seat
