from django.urls import path

from .views import ContactAPIView, AdminContactListAPIView

urlpatterns = [
    path('contact/', ContactAPIView.as_view(), name='contact'),
    path('admin/contact/', AdminContactListAPIView.as_view(), name='admin_contact'),
]
