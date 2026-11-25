"""
Models for the transactions app.
"""
from django.db import models
from django.db.models import Q
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator
from decimal import Decimal

class Category(models.Model):
    """Behavioural spending categories (e.g., Food, Transport)."""
    name = models.CharField(max_length=50)
    icon = models.CharField(max_length=50, default='circle-dot')  # Lucide icon name
    color = models.CharField(max_length=7, default='#73BA8E')
    is_active = models.BooleanField(default=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='categories')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'name')
        verbose_name_plural = 'categories'

    def __str__(self):
        return self.name


class Budget(models.Model):
    """Monthly budgets for categories."""
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name='budgets')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='budgets')
    amount = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(Decimal('0.01'))])
    month = models.DateField()  # First day of the month
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('user', 'category', 'month')

    def __str__(self):
        return f"{self.category.name} - {self.month.strftime('%B %Y')} ({self.amount} KES)"


class ImportSession(models.Model):
    """Tracks a statement import upload."""
    STATUS_CHOICES = [
        ('processing', 'Processing'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
    ]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='import_sessions')
    filename = models.CharField(max_length=255)
    provider = models.CharField(max_length=50, default='mpesa')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='processing')
    content_hash = models.CharField(max_length=64, blank=True, db_index=True)
    summary = models.JSONField(default=dict, blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-uploaded_at']

    def __str__(self):
        return f"{self.filename} ({self.status})"


class Transaction(models.Model):
    """Individual transactions."""
    TRANSACTION_TYPE_CHOICES = [
        ('spending', 'Spending'),
        ('income', 'Income'),
        ('unknown', 'Unknown'),
    ]
    
    SPENDING_TYPE_CHOICES = [
        ('planned', 'Planned'),
        ('impulse', 'Impulse'),
        ('necessity', 'Necessity'),
        ('emergency', 'Emergency'),
        ('social', 'Social / Obligation'),
    ]
    
    INCOME_SOURCE_CHOICES = [
        ('salary', 'Salary'),
        ('side_hustle', 'Side Hustle'),
        ('business', 'Business'),
        ('family', 'Family / Parents'),
        ('friend', 'Friend'),
        ('loan', 'Loan'),
        ('refund', 'Refund'),
        ('investment', 'Investment'),
        ('other', 'Other'),
    ]

    MPESA_TRANSACTION_TYPE_CHOICES = [
        ('send_money', 'Send Money'),
        ('send_to_till', 'Send to Till'),
        ('paybill', 'Paybill'),
        ('safaricom', 'Safaricom'),
        ('mpesa_transfer', 'M-Pesa Transfer'),
        ('kplc_prepaid', 'KPLC Prepaid'),
    ]

    LIFECYCLE_STATUS_CHOICES = [
        ('needs_review', 'Needs Review'),
        ('reviewed', 'Reviewed'),
        ('verified', 'Verified'),
    ]

    PAYMENT_CHANNEL_CHOICES = [
        ('cash', 'Cash'),
        ('mpesa_send_money', 'Send Money'),
        ('mpesa_till', 'MPesa Till'),
        ('mpesa_paybill', 'Paybill'),
        ('mpesa_transfer', 'M-Pesa Transfer'),
        ('mpesa_safaricom', 'Safaricom'),
        ('mpesa_kplc', 'KPLC Prepaid'),
        ('bank', 'Bank'),
        ('card', 'Card'),
        ('unknown', 'Unknown'),
    ]

    MPESA_TYPE_TO_PAYMENT_CHANNEL = {
        'send_money': 'mpesa_send_money',
        'send_to_till': 'mpesa_till',
        'paybill': 'mpesa_paybill',
        'safaricom': 'mpesa_safaricom',
        'mpesa_transfer': 'mpesa_transfer',
        'kplc_prepaid': 'mpesa_kplc',
    }

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='transactions')
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, blank=True, related_name='transactions')
    amount = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(Decimal('0.01'))])
    transaction_type = models.CharField(max_length=10, choices=TRANSACTION_TYPE_CHOICES, default='spending')
    spending_type = models.CharField(max_length=20, choices=SPENDING_TYPE_CHOICES, null=True, blank=True)
    income_source = models.CharField(max_length=20, choices=INCOME_SOURCE_CHOICES, null=True, blank=True)
    description = models.CharField(max_length=255)
    date = models.DateField()
    time = models.TimeField(null=True, blank=True)
    notes = models.TextField(blank=True)
    
    # For M-Pesa imports
    mpesa_reference = models.CharField(max_length=100, null=True, blank=True)
    mpesa_transaction_type = models.CharField(
        max_length=20,
        choices=MPESA_TRANSACTION_TYPE_CHOICES,
        null=True,
        blank=True,
    )
    source = models.CharField(max_length=50, default='manual', choices=[
        ('manual', 'Manual Entry'),
        ('statement', 'Statement Import'),
        ('mpesa_csv', 'M-Pesa Statement'),
        ('email', 'Email Import'),
        ('sms', 'SMS Import'),
    ])

    lifecycle_status = models.CharField(
        max_length=20,
        choices=LIFECYCLE_STATUS_CHOICES,
        default='reviewed',
    )
    payment_channel = models.CharField(
        max_length=30,
        choices=PAYMENT_CHANNEL_CHOICES,
        null=True,
        blank=True,
    )
    import_metadata = models.JSONField(default=dict, blank=True)
    import_session = models.ForeignKey(
        ImportSession,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='transactions',
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-date', '-created_at']
        indexes = [
            models.Index(fields=['user', '-date']),
            models.Index(fields=['user', 'category', '-date']),
            models.Index(fields=['user', 'lifecycle_status']),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'mpesa_reference'],
                condition=Q(mpesa_reference__isnull=False),
                name='unique_user_mpesa_reference',
            ),
        ]

    def __str__(self):
        return f"{self.description} - {self.amount} KES ({self.date})"


class Goal(models.Model):
    """Savings goals for the user."""
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='goals')
    name = models.CharField(max_length=100)
    target_amount = models.DecimalField(max_digits=12, decimal_places=2)
    current_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    target_date = models.DateField()
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, blank=True)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.name} - {self.current_amount}/{self.target_amount} KES"

    def progress_percentage(self):
        if self.target_amount == 0:
            return 0
        return (self.current_amount / self.target_amount) * 100
