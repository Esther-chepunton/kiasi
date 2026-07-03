from django.db import migrations, models


def normalize_category_colors(apps, schema_editor):
    Category = apps.get_model('transactions', 'Category')
    Category.objects.exclude(color__in=['#BFCFBB', '#8EA58C', '#73BA8E', '#344C3D']).update(
        color='#73BA8E'
    )


class Migration(migrations.Migration):

    dependencies = [
        ('transactions', '0001_initial'),
    ]

    operations = [
        migrations.AlterField(
            model_name='category',
            name='color',
            field=models.CharField(default='#73BA8E', max_length=7),
        ),
        migrations.AddField(
            model_name='transaction',
            name='mood',
            field=models.CharField(blank=True, max_length=30),
        ),
        migrations.RunPython(normalize_category_colors, migrations.RunPython.noop),
    ]
