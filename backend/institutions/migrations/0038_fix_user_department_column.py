# Migration 0024 changed User.department from CharField to ForeignKey in
# state only (SeparateDatabaseAndState with no database operations) and
# 0025 was a no-op, so databases still have a text 'department' column
# and no 'department_id' FK column. Any User query then fails with
# "column users.department_id does not exist".
#
# This migration repairs the actual schema idempotently: it adds the FK
# column when missing, backfills it by matching the old text value
# against department name/abbreviation/code, then drops the text column.

from django.db import migrations, models
import django.db.models.deletion


def fix_department_column(apps, schema_editor):
    connection = schema_editor.connection
    with connection.cursor() as cursor:
        columns = {
            col.name
            for col in connection.introspection.get_table_description(cursor, 'users')
        }

    if 'department_id' not in columns:
        User = apps.get_model('institutions', 'User')
        field = models.ForeignKey(
            blank=True,
            null=True,
            on_delete=django.db.models.deletion.SET_NULL,
            related_name='students',
            to='institutions.department',
        )
        field.set_attributes_from_name('department')
        schema_editor.add_field(User, field)

    if 'department' in columns:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                UPDATE users
                SET department_id = (
                    SELECT d.id FROM departments d
                    WHERE LOWER(d.name) = LOWER(users.department)
                       OR LOWER(d.abbreviation) = LOWER(users.department)
                       OR LOWER(d.code) = LOWER(users.department)
                    LIMIT 1
                )
                WHERE users.department IS NOT NULL
                  AND users.department <> ''
                  AND users.department_id IS NULL
                """
            )
            cursor.execute('ALTER TABLE users DROP COLUMN department')


class Migration(migrations.Migration):

    dependencies = [
        ('institutions', '0037_migrate_venues_to_spatial_features'),
    ]

    operations = [
        migrations.RunPython(fix_department_column, migrations.RunPython.noop),
    ]
