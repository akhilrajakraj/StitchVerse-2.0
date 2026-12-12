from django.urls import path

from .views import AIStatusAPIView

urlpatterns = [
    path('status/', AIStatusAPIView.as_view(), name='ai_status'),
]
