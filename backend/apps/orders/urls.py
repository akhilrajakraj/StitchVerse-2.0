from django.urls import path

from .views import(
    RequestMessageAPIView,
    TailorCancelRequestAPIView,
    AdminCancelRequestAPIView,
    CreateStitchRequestAPIView,
    GarmentCategoryListAPIView,
    CustomerStitchRequestDetailAPIView,
    DetailedStitchRequestAPIView,
    TailorRequestListAPIView,
    TailorRequestStatsAPIView,
    TailorRequestDetailAPIView,
    TailorAcceptRequestAPIView,
    TailorRejectRequestAPIView,
    TailorAdvanceRequestAPIView,
    CustomerCancelRequestAPIView,
    CustomerConfirmDeliveryAPIView,
)

from .shop_views import (
    TailorCancelDesignOrderAPIView,
    AdminCancelDesignOrderAPIView,
    WishlistAPIView, WishlistItemAPIView, CartAPIView, CartItemAPIView, CheckoutAPIView,
    MyDesignOrdersAPIView, MyDesignOrderDetailAPIView, CancelDesignOrderAPIView,
    ConfirmDesignDeliveryAPIView, TailorDesignOrdersAPIView, TailorShipDesignOrderAPIView,
    AdminDesignOrdersAPIView,
)

urlpatterns = [
    
    path(
        'stitchreq/',
        CreateStitchRequestAPIView.as_view(),
        name='create_stitchreq',
    ),
    
    path(
        'garment-categories/',
        GarmentCategoryListAPIView.as_view(),
        name='garment_category_list',
    ),
    
    path(
        'my-stitchreq/',
        CustomerStitchRequestDetailAPIView.as_view(),
        name='stitchreq_detail',
    ),
    
    path(
        'stitchreq/<uuid:stitch_request_id>/',
        DetailedStitchRequestAPIView.as_view(),
        name='detailed_stitchreq',
    ),

    # customer actions
    path('stitchreq/<uuid:stitch_request_id>/cancel/', CustomerCancelRequestAPIView.as_view(), name='cancel_stitchreq'),
    path('stitchreq/<uuid:stitch_request_id>/confirm-delivery/', CustomerConfirmDeliveryAPIView.as_view(), name='confirm_delivery'),

    # tailor workflow
    path('tailor/requests/', TailorRequestListAPIView.as_view(), name='tailor_requests'),
    path('tailor/stats/', TailorRequestStatsAPIView.as_view(), name='tailor_request_stats'),
    path('tailor/requests/<uuid:stitch_request_id>/', TailorRequestDetailAPIView.as_view(), name='tailor_request_detail'),
    path('tailor/requests/<uuid:stitch_request_id>/accept/', TailorAcceptRequestAPIView.as_view(), name='tailor_accept'),
    path('tailor/requests/<uuid:stitch_request_id>/reject/', TailorRejectRequestAPIView.as_view(), name='tailor_reject'),
    path('tailor/requests/<uuid:stitch_request_id>/status/', TailorAdvanceRequestAPIView.as_view(), name='tailor_advance'),

    path('requests/<uuid:stitch_request_id>/message/', RequestMessageAPIView.as_view(), name='request_message'),

    # shop
    path('wishlist/', WishlistAPIView.as_view(), name='wishlist'),
    path('wishlist/<uuid:design_id>/', WishlistItemAPIView.as_view(), name='wishlist_item'),
    path('cart/', CartAPIView.as_view(), name='cart'),
    path('cart/checkout/', CheckoutAPIView.as_view(), name='cart_checkout'),
    path('cart/<uuid:design_id>/', CartItemAPIView.as_view(), name='cart_item'),
    path('design-orders/', MyDesignOrdersAPIView.as_view(), name='my_design_orders'),
    path('design-orders/<uuid:order_id>/', MyDesignOrderDetailAPIView.as_view(), name='design_order_detail'),
    path('design-orders/<uuid:order_id>/cancel/', CancelDesignOrderAPIView.as_view(), name='design_order_cancel'),
    path('design-orders/<uuid:order_id>/confirm-delivery/', ConfirmDesignDeliveryAPIView.as_view(), name='design_order_confirm'),
    path('tailor/design-orders/', TailorDesignOrdersAPIView.as_view(), name='tailor_design_orders'),
    path('tailor/design-orders/<uuid:order_id>/ship/', TailorShipDesignOrderAPIView.as_view(), name='tailor_ship_design_order'),
    path('admin/design-orders/', AdminDesignOrdersAPIView.as_view(), name='admin_design_orders'),
    path('tailor/design-orders/<uuid:order_id>/cancel/', TailorCancelDesignOrderAPIView.as_view(), name='tailor_cancel_design_order'),
    path('admin/design-orders/<uuid:order_id>/cancel/', AdminCancelDesignOrderAPIView.as_view(), name='admin_cancel_design_order'),
    path('tailor/requests/<uuid:stitch_request_id>/cancel/', TailorCancelRequestAPIView.as_view(), name='tailor_cancel_request'),
    path('admin/requests/<uuid:stitch_request_id>/cancel/', AdminCancelRequestAPIView.as_view(), name='admin_cancel_request'),
]
