"""
URL configuration for kiasi_backend project.
"""
from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import TokenRefreshView
from transactions.views import LoginView, RegisterView, DemoLoginView, SampleStatementView
from .health import health_check

urlpatterns = [
    path('api/health/', health_check, name='health_check'),
    path('admin/', admin.site.urls),
    # Fix issue 3: token login uses the Kiasi login view so category backfill runs for existing users.
    path('api/token/', LoginView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/auth/register/', RegisterView.as_view(), name='register'),
    path('api/auth/demo/', DemoLoginView.as_view(), name='demo_login'),
    path('api/demo/sample-statement/', SampleStatementView.as_view(), name='sample_statement'),
    path('api/', include('transactions.urls')),
]
