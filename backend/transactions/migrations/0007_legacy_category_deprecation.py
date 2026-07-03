"""Deprecate legacy categories without deleting data."""

from django.db import migrations

LEGACY_CATEGORY_NAMES = ['Income', 'Utilities', 'Shopping', 'Fun', 'Savings']


def deprecate_legacy_categories(apps, schema_editor):
    Category = apps.get_model('transactions', 'Category')
    Transaction = apps.get_model('transactions', 'Transaction')

    Category.objects.filter(name__in=LEGACY_CATEGORY_NAMES).update(is_active=False)

    income_category_ids = list(
        Category.objects.filter(name='Income').values_list('id', flat=True)
    )
    if income_category_ids:
        Transaction.objects.filter(
            category_id__in=income_category_ids,
            transaction_type='income',
            income_source__isnull=True,
        ).update(income_source='other')


class Migration(migrations.Migration):

    dependencies = [
        ('transactions', '0006_lifecycle_payment_channel'),
    ]

    operations = [
        migrations.RunPython(deprecate_legacy_categories, migrations.RunPython.noop),
    ]
