# Generated manually — activate Shopping category for existing users

from django.db import migrations


def activate_shopping(apps, schema_editor):
    Category = apps.get_model('transactions', 'Category')
    Category.objects.filter(name='Shopping').update(is_active=True)


def deactivate_shopping(apps, schema_editor):
    Category = apps.get_model('transactions', 'Category')
    Category.objects.filter(name='Shopping').update(is_active=False)


class Migration(migrations.Migration):

    dependencies = [
        ('transactions', '0008_statement_import_pipeline'),
    ]

    operations = [
        migrations.RunPython(activate_shopping, deactivate_shopping),
    ]
