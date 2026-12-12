from django.urls import path


from .views import(
    RegisterTailorAPIView,
    TailorProfileAPIView,
    TailorListAPIView,
    TailorPublicDetailAPIView,
)

urlpatterns = [
    
    path(
        'register/',
        RegisterTailorAPIView.as_view(),
        name='register_tailor',
    ),
    
    path(
        'profile/',
        TailorProfileAPIView.as_view(),
        name='tailor_profile',
    ),
    
    path(
        'list/',
        TailorListAPIView.as_view(),
        name='tailor_list',
    ),

    path(
        'detail/<uuid:user_id>/',
        TailorPublicDetailAPIView.as_view(),
        name='tailor_public_detail',
    ),
]
