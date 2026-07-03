"""
Admin configuration for transactions app.
"""
from django.contrib import admin
from .models import Category, Budget, Transaction, Goal, ImportSession


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ['name', 'user', 'is_active', 'created_at']
    list_filter = ['user', 'is_active', 'created_at']
    search_fields = ['name', 'user__username']


@admin.register(ImportSession)
class ImportSessionAdmin(admin.ModelAdmin):
    list_display = ['filename', 'provider', 'status', 'user', 'uploaded_at']
    list_filter = ['status', 'provider', 'uploaded_at']
    search_fields = ['filename', 'user__username']
    readonly_fields = ['uploaded_at']


@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    list_display = [
        'description', 'amount', 'transaction_type', 'category',
        'payment_channel', 'lifecycle_status', 'date', 'source', 'user',
    ]
    list_filter = [
        'transaction_type', 'category', 'payment_channel', 'lifecycle_status',
        'mpesa_transaction_type', 'source', 'date', 'user',
    ]
    search_fields = ['description', 'user__username', 'mpesa_reference']
    readonly_fields = ['created_at', 'updated_at']
    date_hierarchy = 'date'


@admin.register(Budget)
class BudgetAdmin(admin.ModelAdmin):
    list_display = ['category', 'amount', 'month', 'user']
    list_filter = ['user', 'month', 'category']
    search_fields = ['category__name', 'user__username']


@admin.register(Goal)
class GoalAdmin(admin.ModelAdmin):
    list_display = ['name', 'target_amount', 'current_amount', 'target_date', 'user']
    list_filter = ['user', 'target_date']
    search_fields = ['name', 'user__username']
    readonly_fields = ['created_at', 'updated_at']
