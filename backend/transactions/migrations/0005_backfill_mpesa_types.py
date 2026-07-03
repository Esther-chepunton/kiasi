from django.db import migrations


def backfill_mpesa_imports(apps, schema_editor):
    Transaction = apps.get_model('transactions', 'Transaction')
    from transactions.mpesa_types import classify_mpesa_transaction_type

    mpesa_rows = Transaction.objects.filter(source='mpesa_csv')
    for txn in mpesa_rows.iterator():
        mpesa_type = classify_mpesa_transaction_type('', txn.description)
        txn.mpesa_transaction_type = mpesa_type
        txn.category_id = None
        txn.save(update_fields=['mpesa_transaction_type', 'category'])


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('transactions', '0004_multi_user_mpesa_types'),
    ]

    operations = [
        migrations.RunPython(backfill_mpesa_imports, noop_reverse),
    ]
