"""
Views for the transactions app.
"""
from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.throttling import AnonRateThrottle, ScopedRateThrottle
from django_filters.rest_framework import DjangoFilterBackend
from datetime import datetime
from decimal import Decimal
from django.db import models
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Category, Budget, Transaction, Goal, ImportSession
from .serializers import CategorySerializer, BudgetSerializer, TransactionSerializer, GoalSerializer
from .statement_import.pipeline import StatementImportPipeline
from .statement_import.exceptions import (
    DuplicateStatementError,
    ImportPipelineError,
    InvalidStatementPasswordError,
    PasswordRequiredError,
)

DEFAULT_CATEGORIES = [
    ('Transport', 'bus'),
    ('Food', 'utensils'),
    ('Airtime', 'smartphone'),
    ('Household', 'home'),
    ('Health', 'heart-pulse'),
    ('Shopping', 'shopping-bag'),
    ('Entertainment', 'ticket'),
    ('Other', 'circle-dot'),
]

LEGACY_CATEGORIES = [
    ('Income', 'wallet'),
    ('Utilities', 'lightbulb'),
    ('Fun', 'ticket'),
    ('Savings', 'piggy-bank'),
]


def create_default_categories(user):
    for name, icon in DEFAULT_CATEGORIES:
        Category.objects.get_or_create(
            user=user,
            name=name,
            defaults={'icon': icon, 'color': '#73BA8E', 'is_active': True},
        )
    for name, icon in LEGACY_CATEGORIES:
        Category.objects.get_or_create(
            user=user,
            name=name,
            defaults={'icon': icon, 'color': '#73BA8E', 'is_active': False},
        )


class CategoryBackfillTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        if Category.objects.filter(user=self.user).count() == 0:
            create_default_categories(self.user)
        return data


class LoginView(TokenObtainPairView):
    serializer_class = CategoryBackfillTokenObtainPairSerializer
    throttle_classes = [AnonRateThrottle, ScopedRateThrottle]
    throttle_scope = 'auth_login'


class CategoryViewSet(viewsets.ModelViewSet):
    """ViewSet for managing transaction categories."""
    serializer_class = CategorySerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        return Category.objects.filter(user=self.request.user)
    
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class TransactionViewSet(viewsets.ModelViewSet):
    """ViewSet for managing transactions."""
    serializer_class = TransactionSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = [
        'category', 'transaction_type', 'date', 'source',
        'mpesa_transaction_type', 'lifecycle_status', 'payment_channel',
    ]
    ordering_fields = ['date', 'created_at', 'amount']
    ordering = ['-date']

    def get_queryset(self):
        queryset = Transaction.objects.filter(user=self.request.user)
        needs_review = self.request.query_params.get('needs_review')
        if needs_review == 'true':
            queryset = queryset.filter(lifecycle_status='needs_review')
        elif needs_review == 'false':
            queryset = queryset.exclude(lifecycle_status='needs_review')
        return queryset
    
    def perform_create(self, serializer):
        serializer.save(
            user=self.request.user,
            source='manual',
            lifecycle_status='reviewed',
            payment_channel='cash',
        )

    @action(detail=False, methods=['delete'], url_path='clear')
    def clear(self, request):
        """Delete all transactions for the authenticated user."""
        deleted_count = self.get_queryset().count()
        self.get_queryset().delete()
        return Response({'deleted': deleted_count}, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['post'], url_path='upload-statement')
    def upload_statement(self, request):
        """Upload and import a financial statement (CSV or Excel)."""
        return self._handle_statement_upload(request)

    @action(detail=False, methods=['post'], url_path='upload-mpesa')
    def upload_mpesa(self, request):
        """Deprecated alias for upload-statement."""
        return self._handle_statement_upload(request)

    def _handle_statement_upload(self, request):
        if 'file' not in request.FILES:
            return Response(
                {'error': 'No file provided'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        uploaded = request.FILES['file']
        password = request.data.get('password') or request.POST.get('password')
        if password == '':
            password = None

        pipeline = StatementImportPipeline(request.user)

        try:
            summary = pipeline.run(uploaded, uploaded.name, password=password)
        except DuplicateStatementError as exc:
            return Response(
                {
                    'success': False,
                    'outcome': 'duplicate',
                    'error': str(exc),
                    'errors': [str(exc)],
                    'in_progress': exc.in_progress,
                },
                status=status.HTTP_409_CONFLICT,
            )
        except PasswordRequiredError as exc:
            return Response(
                {
                    'success': False,
                    'outcome': 'password_required',
                    'requires_password': True,
                    'encryption_type': exc.encryption_type,
                    'password_hint': str(exc),
                    'error': str(exc),
                },
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )
        except InvalidStatementPasswordError as exc:
            return Response(
                {
                    'success': False,
                    'outcome': 'password_required',
                    'requires_password': True,
                    'error': str(exc),
                    'password_hint': (
                        'This statement is protected. Enter the password used to open the file.'
                    ),
                },
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )
        except ImportPipelineError as exc:
            return Response(
                {
                    'error': str(exc),
                    'success': False,
                    'outcome': 'failed',
                    'errors': [str(exc)],
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if summary.get('outcome') == 'failed':
            return Response(
                {
                    'success': False,
                    'outcome': 'failed',
                    'message': summary.get('message', ''),
                    **summary,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        status_code = status.HTTP_201_CREATED if summary['created'] > 0 else status.HTTP_200_OK
        return Response(
            {
                'success': summary['success'],
                'outcome': summary.get('outcome', 'imported'),
                'message': summary.get('message', ''),
                **summary,
            },
            status=status_code,
        )
    
    @action(detail=False, methods=['get'])
    def summary(self, request):
        """Get transaction summary for dashboard."""
        month_str = request.query_params.get('month')
        
        if month_str:
            try:
                month_date = datetime.strptime(month_str, '%Y-%m').date()
            except ValueError:
                return Response(
                    {'error': 'Invalid month format. Use YYYY-MM'},
                    status=status.HTTP_400_BAD_REQUEST
                )
        else:
            now = datetime.now()
            month_date = now.replace(day=1)
        
        # Get transactions for the month
        transactions = self.get_queryset().filter(
            date__year=month_date.year,
            date__month=month_date.month
        )
        
        # Calculate totals for spending and income separately
        spending = transactions.filter(transaction_type='spending').aggregate(
            total=models.Sum('amount')
        )['total'] or Decimal('0')
        
        income = transactions.filter(transaction_type='income').aggregate(
            total=models.Sum('amount')
        )['total'] or Decimal('0')
        
        # Spending by category (only spending transactions)
        by_category = []
        for category in Category.objects.filter(user=request.user):
            cat_total = transactions.filter(category=category, transaction_type='spending').aggregate(
                total=models.Sum('amount')
            )['total'] or Decimal('0')
            if cat_total > 0:
                by_category.append({
                    'category': category.name,
                    'amount': float(cat_total),
                    'percentage': float((cat_total / spending * 100) if spending > 0 else 0)
                })
        
        # Get today's totals
        from django.utils.timezone import now as tz_now
        today = tz_now().date()
        today_transactions = self.get_queryset().filter(date=today)
        
        spending_today = today_transactions.filter(transaction_type='spending').aggregate(
            total=models.Sum('amount')
        )['total'] or Decimal('0')
        
        income_today = today_transactions.filter(transaction_type='income').aggregate(
            total=models.Sum('amount')
        )['total'] or Decimal('0')
        
        return Response({
            'month': month_date.strftime('%Y-%m'),
            'spending': float(spending),
            'income': float(income),
            'balance': float(income - spending),
            'spending_today': float(spending_today),
            'income_today': float(income_today),
            'by_category': by_category,
            'transaction_count': transactions.count(),
        })
    
    @action(detail=False, methods=['get'])
    def streak(self, request):
        """Calculate streak based only on spending transactions."""
        from django.utils.timezone import now as tz_now
        
        spending_transactions = self.get_queryset().filter(
            transaction_type='spending'
        ).order_by('-date')
        
        if not spending_transactions.exists():
            return Response({
                'streak_days': 0,
                'consecutive_streak': 0,
            })
        
        # Get unique dates with spending transactions
        unique_dates = sorted(set(t.date for t in spending_transactions), reverse=True)
        
        if not unique_dates:
            return Response({
                'streak_days': 0,
                'consecutive_streak': 0,
            })
        
        # Calculate total unique days
        streak_days = len(unique_dates)
        
        # Calculate consecutive streak from today backward
        today = tz_now().date()
        consecutive_streak = 0
        current_date = today
        
        for target_date in unique_dates:
            if target_date == current_date or (current_date - target_date).days == consecutive_streak:
                consecutive_streak += 1
                current_date = target_date
            else:
                break
        
        return Response({
            'streak_days': streak_days,
            'consecutive_streak': consecutive_streak,
        })


class BudgetViewSet(viewsets.ModelViewSet):
    """ViewSet for managing budgets."""
    serializer_class = BudgetSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['month', 'category']
    
    def get_queryset(self):
        return Budget.objects.filter(user=self.request.user)
    
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class GoalViewSet(viewsets.ModelViewSet):
    """ViewSet for managing savings goals."""
    serializer_class = GoalSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        return Goal.objects.filter(user=self.request.user)
    
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


# User registration endpoint
from rest_framework.views import APIView
from django.contrib.auth.models import User

class RegisterView(APIView):
    """Register a new user account."""
    permission_classes = [AllowAny]
    throttle_classes = [AnonRateThrottle, ScopedRateThrottle]
    throttle_scope = 'auth_register'

    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')

        if not username or not password:
            return Response(
                {'detail': 'Username and password are required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if len(password) < 6:
            return Response(
                {'detail': 'Password must be at least 6 characters'},
                status=status.HTTP_400_BAD_REQUEST
            )

        from .demo import DEMO_USERNAME

        # Check if user already exists (the demo account's name is reserved)
        if username.lower() == DEMO_USERNAME or User.objects.filter(username=username).exists():
            return Response(
                {'detail': 'Username already taken'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Fix issue 3: create_user hashes the password so newly registered accounts can authenticate with JWT login.
        try:
            user = User.objects.create_user(username=username, password=password)
            create_default_categories(user)
            refresh = RefreshToken.for_user(user)
            return Response(
                {
                    'access': str(refresh.access_token),
                    'refresh': str(refresh),
                    'username': user.username,
                },
                status=status.HTTP_201_CREATED
            )
        except Exception as e:
            return Response(
                {'detail': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )


class DemoLoginView(APIView):
    """Sign in to the shared demo account (filled from a fictional statement). No password."""
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth_demo'

    def post(self, request):
        from .demo import get_demo_user

        user = get_demo_user()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'username': user.username,
                'demo': True,
            },
            status=status.HTTP_200_OK,
        )


class SampleStatementView(APIView):
    """Download a fictional M-Pesa PDF statement to try the importer with."""
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [AnonRateThrottle]

    def get(self, request):
        from django.http import FileResponse

        from .demo import SAMPLE_FILENAME, sample_statement_pdf

        return FileResponse(
            sample_statement_pdf(),
            as_attachment=True,
            filename=SAMPLE_FILENAME,
            content_type='application/pdf',
        )
