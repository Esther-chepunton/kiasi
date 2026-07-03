"""
Serializers for the transactions app.
"""
from rest_framework import serializers
from .models import Category, Budget, Transaction, Goal
from .reconciliation.behaviour import is_behaviour_complete
from django.contrib.auth.models import User


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name']


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'icon', 'color', 'is_active', 'created_at']
        read_only_fields = ['created_at']


class BudgetSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    
    class Meta:
        model = Budget
        fields = ['id', 'category', 'category_name', 'amount', 'month', 'created_at', 'updated_at']
        read_only_fields = ['created_at', 'updated_at']


class TransactionSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    needs_review = serializers.SerializerMethodField()
    entry_method = serializers.CharField(source='source', read_only=True)
    transaction_date = serializers.DateField(source='date', read_only=True)

    class Meta:
        model = Transaction
        fields = [
            'id', 'category', 'category_name', 'amount', 'transaction_type',
            'spending_type', 'income_source', 'description', 'date', 'transaction_date',
            'time', 'notes', 'source', 'entry_method', 'mpesa_reference',
            'mpesa_transaction_type', 'payment_channel', 'lifecycle_status',
            'import_metadata', 'import_session', 'needs_review', 'created_at', 'updated_at',
        ]
        read_only_fields = [
            'created_at', 'updated_at', 'mpesa_reference', 'source', 'entry_method',
            'needs_review', 'import_metadata', 'import_session',
        ]

    def get_needs_review(self, obj):
        return obj.lifecycle_status == 'needs_review'

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['category'] = (
            CategorySerializer(instance.category).data if instance.category else None
        )
        return data

    def validate_category(self, category):
        request = self.context.get('request')
        if category and request and category.user != request.user:
            raise serializers.ValidationError('Category does not belong to this user.')
        return category

    def validate(self, attrs):
        instance = self.instance
        txn_type = attrs.get('transaction_type', getattr(instance, 'transaction_type', 'spending'))

        if txn_type == 'unknown':
            behavioural = {'category', 'spending_type', 'income_source'} & attrs.keys()
            if behavioural:
                raise serializers.ValidationError(
                    'Resolve transaction direction before assigning behavioural fields.'
                )

        if txn_type == 'income':
            if attrs.get('category') or attrs.get('spending_type'):
                raise serializers.ValidationError(
                    'Income transactions cannot have spending categories or spending types.'
                )
        elif txn_type == 'spending':
            if attrs.get('income_source'):
                raise serializers.ValidationError(
                    'Spending transactions cannot have an income source.'
                )

        return attrs

    def update(self, instance, validated_data):
        merged_type = validated_data.get('transaction_type', instance.transaction_type)
        if merged_type == 'income':
            validated_data.pop('category', None)
            validated_data.pop('spending_type', None)
        elif merged_type == 'spending':
            validated_data.pop('income_source', None)

        for key, value in validated_data.items():
            setattr(instance, key, value)

        if instance.lifecycle_status == 'needs_review' and is_behaviour_complete(instance):
            instance.lifecycle_status = 'reviewed'

        instance.save()
        return instance


class GoalSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    progress_percentage = serializers.SerializerMethodField()
    
    class Meta:
        model = Goal
        fields = [
            'id', 'name', 'target_amount', 'current_amount', 'target_date',
            'category', 'category_name', 'description', 'progress_percentage',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at']

    def get_progress_percentage(self, obj):
        return obj.progress_percentage()
