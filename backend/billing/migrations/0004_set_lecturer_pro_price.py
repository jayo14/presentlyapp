from django.db import migrations


def set_lecturer_pro_price(apps, schema_editor):
    Plan = apps.get_model('billing', 'Plan')
    terms = {
        'billing_owner_type': 'SELF',
        'price_kobo': 300_000,
        'interval': 'MONTHLY',
        'course_limit': None,
        'is_active': True,
    }
    plan, created = Plan.objects.get_or_create(
        code='lecturer_pro_monthly',
        defaults={
            **terms,
            'name': 'Lecturer Pro',
            'features': {
                'analytics': True,
                'csv_export': True,
                'pdf_export': True,
                'ai_insights': True,
                'white_label': True,
                'priority_support': True,
            },
        },
    )
    if not created:
        changed = {key: value for key, value in terms.items() if getattr(plan, key) != value}
        print(f' lecturer_pro_monthly was {plan.price_kobo} kobo, corrected fields: {sorted(changed) or "none"}', end='')
        Plan.objects.filter(pk=plan.pk).update(**terms)


class Migration(migrations.Migration):

    dependencies = [
        ('billing', '0003_seed_department_plans'),
    ]

    operations = [
        migrations.RunPython(set_lecturer_pro_price, migrations.RunPython.noop, elidable=True),
    ]
