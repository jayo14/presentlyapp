from django.db.models import Q
from rest_framework.exceptions import PermissionDenied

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


def course_scope_q(institution_id, prefix=''):
    return (
        Q(**{f'{prefix}department__institution_id': institution_id})
        | Q(**{f'{prefix}department__isnull': True, f'{prefix}lecturer__institution_id': institution_id})
    )


def scope_courses(queryset, user, prefix=''):
    institution_id = admin_institution_id(user)
    if institution_id is None:
        return queryset
    return queryset.filter(course_scope_q(institution_id, prefix)).distinct()


def course_institution_ids(course):
    ids = set(course.department.values_list('institution_id', flat=True))
    if not ids and course.lecturer_id:
        lecturer_institution = getattr(course.lecturer, 'institution_id', None)
        if lecturer_institution:
            ids.add(lecturer_institution)
    return ids


def _as_list(value):
    if value is None:
        return []
    if isinstance(value, (list, tuple, set)):
        return list(value)
    if hasattr(value, 'all'):
        return list(value.all())
    return [value]


def _deny():
    raise PermissionDenied('You can only manage records that belong to your institution.')


def guard_tenant_write(user, data):
    institution_id = admin_institution_id(user)
    if institution_id is None:
        return

    for key in ('institution',):
        for obj in _as_list(data.get(key)):
            if getattr(obj, 'pk', obj) != institution_id:
                _deny()

    for key in ('college', 'venue'):
        for obj in _as_list(data.get(key)):
            owner = getattr(obj, 'institution_id', None)
            if key == 'venue' and owner is None:
                continue
            if owner != institution_id:
                _deny()

    for key in ('department', 'departments'):
        for obj in _as_list(data.get(key)):
            if obj.institution_id != institution_id:
                _deny()

    if 'department' in data and not _as_list(data.get('department')) and not data.get('lecturer'):
        _deny()

    for key in ('student', 'lecturer', 'user'):
        for obj in _as_list(data.get(key)):
            if obj.institution_id != institution_id:
                _deny()

    for obj in _as_list(data.get('course')):
        ids = course_institution_ids(obj)
        if ids != {institution_id}:
            _deny()


class TenantWriteMixin:
    tenant_force_institution = False

    def _tenant_data(self, serializer):
        return serializer.validated_data

    def tenant_guard(self, serializer):
        guard_tenant_write(self.request.user, self._tenant_data(serializer))

    def perform_create(self, serializer):
        user = self.request.user
        self.tenant_guard(serializer)
        institution_id = admin_institution_id(user)
        if self.tenant_force_institution and institution_id and 'institution' not in serializer.validated_data:
            serializer.save(institution_id=institution_id)
            return
        super().perform_create(serializer)

    def perform_update(self, serializer):
        self.tenant_guard(serializer)
        super().perform_update(serializer)


def student_may_enroll(student, course) -> bool:
    if not student.institution_id:
        return True
    ids = course_institution_ids(course)
    return not ids or student.institution_id in ids


def user_can_manage_course(user, course_id):
    from django.core.exceptions import ValidationError
    from institutions.models import Course

    if getattr(user, 'is_superuser', False):
        return True
    try:
        course = Course.objects.get(id=course_id)
    except (Course.DoesNotExist, ValueError, ValidationError):
        return False
    if user.role == UserRole.ADMIN:
        return scope_courses(Course.objects.filter(id=course.id), user).exists()
    if user.role in (UserRole.LECTURER, UserRole.CLASS_REP):
        return course.is_user_lecturer(user) or course.is_user_class_rep(user)
    return False
