from institutions.models import UserRole


def admin_institution_id(user):
    if not user or not getattr(user, 'is_authenticated', False):
        return None
    if getattr(user, 'is_superuser', False) or user.role != UserRole.ADMIN:
        return None
    return user.institution_id


def scope_for_admin(queryset, user, lookup):
    institution_id = admin_institution_id(user)
    if institution_id is None:
        return queryset
    return queryset.filter(**{lookup: institution_id}).distinct()
