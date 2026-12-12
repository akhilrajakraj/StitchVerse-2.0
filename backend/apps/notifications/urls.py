from django.urls import path

from .views import NotificationListAPIView, NotificationReadAPIView

urlpatterns = [
    path('', NotificationListAPIView.as_view(), name='notifications'),
    path('read/', NotificationReadAPIView.as_view(), name='notifications_read'),
]
