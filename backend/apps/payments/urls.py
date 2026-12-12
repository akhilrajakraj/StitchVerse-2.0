from django.urls import path

from .views import (
    PayStitchRequestAPIView,
    MyPaymentsAPIView,
    PaymentReceiptAPIView,
    TailorEarningsAPIView,
)

urlpatterns = [
    path('pay/', PayStitchRequestAPIView.as_view(), name='pay_stitch_request'),
    path('my/', MyPaymentsAPIView.as_view(), name='my_payments'),
    path('earnings/', TailorEarningsAPIView.as_view(), name='tailor_earnings'),
    path('receipt/<uuid:payment_id>/', PaymentReceiptAPIView.as_view(), name='payment_receipt'),
]
