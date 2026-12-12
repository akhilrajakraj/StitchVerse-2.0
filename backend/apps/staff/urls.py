from django.urls import path

from .views import (
    AdminStatsAPIView, AdminTailorListAPIView,
    AdminTailorDetailAPIView,
    AdminCustomerDetailAPIView, AdminTailorActionAPIView,
    AdminCustomerListAPIView, AdminCustomerActionAPIView, AdminRequestListAPIView,
    AdminPaymentListAPIView, AdminDesignListAPIView, AdminDesignActionAPIView,
)

from .reports import AdminReportAPIView

urlpatterns = [
    path('reports/<str:kind>/', AdminReportAPIView.as_view(), name='admin_report'),
    path('stats/', AdminStatsAPIView.as_view(), name='admin_stats'),
    path('tailors/<uuid:profile_id>/', AdminTailorDetailAPIView.as_view(), name='admin_tailor_detail'),
    path('customers/<uuid:user_id>/', AdminCustomerDetailAPIView.as_view(), name='admin_customer_detail'),
    path('tailors/', AdminTailorListAPIView.as_view(), name='admin_tailors'),
    path('tailors/<uuid:profile_id>/action/', AdminTailorActionAPIView.as_view(), name='admin_tailor_action'),
    path('customers/', AdminCustomerListAPIView.as_view(), name='admin_customers'),
    path('customers/<uuid:user_id>/action/', AdminCustomerActionAPIView.as_view(), name='admin_customer_action'),
    path('requests/', AdminRequestListAPIView.as_view(), name='admin_requests'),
    path('payments/', AdminPaymentListAPIView.as_view(), name='admin_payments'),
    path('designs/', AdminDesignListAPIView.as_view(), name='admin_designs'),
    path('designs/<uuid:design_id>/action/', AdminDesignActionAPIView.as_view(), name='admin_design_action'),
]
