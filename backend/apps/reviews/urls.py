from django.urls import path

from .views import (
    CreateReviewAPIView, MyReviewsAPIView, TailorReviewsAPIView,
    AdminReviewListAPIView, AdminReviewVisibilityAPIView,
)

urlpatterns = [
    path('create/', CreateReviewAPIView.as_view(), name='create_review'),
    path('mine/', MyReviewsAPIView.as_view(), name='my_reviews'),
    path('tailor/me/', TailorReviewsAPIView.as_view(), name='my_received_reviews'),
    path('tailor/<uuid:tailor_id>/', TailorReviewsAPIView.as_view(), name='tailor_reviews'),
    path('admin/', AdminReviewListAPIView.as_view(), name='admin_reviews'),
    path('admin/<uuid:review_id>/visibility/', AdminReviewVisibilityAPIView.as_view(), name='admin_review_visibility'),
]
