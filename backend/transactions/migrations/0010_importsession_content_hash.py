from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('transactions', '0009_activate_shopping'),
    ]

    operations = [
        migrations.AddField(
            model_name='importsession',
            name='content_hash',
            field=models.CharField(blank=True, db_index=True, max_length=64),
        ),
    ]
