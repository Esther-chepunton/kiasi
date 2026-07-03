from django.contrib.auth.models import User
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = 'List non-superuser accounts with unusable or unhashed passwords.'

    def handle(self, *args, **options):
        bad_users = []
        for user in User.objects.filter(is_superuser=False):
            algorithm = user.password.split('$', 1)[0]
            if not user.password.startswith(('pbkdf2_', 'argon2$', 'bcrypt', 'scrypt$')):
                bad_users.append((user.username, algorithm or 'empty'))

        # Fix issue 3: surface historical accounts created without create_user so they can be recreated safely.
        if not bad_users:
            self.stdout.write(self.style.SUCCESS('No unhashed non-superuser passwords found.'))
            return

        self.stdout.write('These accounts need to be recreated or have their passwords reset:')
        for username, algorithm in bad_users:
            self.stdout.write(f'- {username} ({algorithm})')
