from django.urls import path

from .views import(
    CreateDesignAPIView,
    DesignCategoryListAPIView,
    TailorDesignListAPIView,
    TailorDesignDetailAPIView,
    BrowseDesignsAPIView,
    BrowseDesignDetailAPIView,
)

urlpatterns = [
    
    path(
        'upload/',
        CreateDesignAPIView.as_view(),
        name='create_design',
        
    ),
    
    path(
        'categories/',
        DesignCategoryListAPIView.as_view(),
        name='category_list',
    ),
    
    path(
        'portfolio/me/',
        TailorDesignListAPIView.as_view(),
        name='my_portfolio',
    ),
    
    path('browse/', BrowseDesignsAPIView.as_view(), name='browse_designs'),
    path('browse/<uuid:design_id>/', BrowseDesignDetailAPIView.as_view(), name='browse_design_detail'),

    path(
        '<uuid:design_id>/',
        TailorDesignDetailAPIView.as_view(),
        name='design_detail',
    )
    
]
