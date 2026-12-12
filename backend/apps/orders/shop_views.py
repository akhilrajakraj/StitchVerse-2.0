from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsCustomer, IsTailor, IsAdminOrStaff
from apps.designs.serializers import BrowseDesignSerializer

from .models import CartItem, WishlistItem, DesignOrder
from .services import ShopServices


def _design_ctx(request):
    return {
        'request': request,
        'wishlist_ids': set(WishlistItem.objects.filter(customer=request.user).values_list('design_id', flat=True)),
        'cart_ids': set(CartItem.objects.filter(customer=request.user).values_list('design_id', flat=True)),
    }


def _img(request, design):
    imgs = list(design.images.all())
    img = next((i for i in imgs if i.is_primary), None) or (imgs[0] if imgs else None)
    return request.build_absolute_uri(img.image.url) if img else None


def serialize_order(request, o, for_tailor=False):
    d = o.design
    tp = getattr(d.tailor, 'tailor_profile', None)
    cp = getattr(o.customer, 'customer_profile', None)
    pay = max(o.payments.all(), key=lambda p: p.created_at, default=None)
    a = o.delivery_address
    return {
        'id': str(o.id), 'status': o.status, 'quantity': o.quantity,
        'unit_price': o.unit_price, 'total_amount': o.total_amount,
        'order_date': o.order_date, 'ordered_at': o.ordered_at,
        'shipping_provider': o.shipping_provider, 'tracking_number': o.tracking_number,
        'design': {'id': str(d.id), 'name': d.name, 'image': _img(request, d)},
        'tailor_name': tp.full_name if tp else d.tailor.email,
        'customer_name': cp.full_name if cp else o.customer.email,
        'customer_phone': (cp.phone if cp else '') if o.status != 'payment_pending' or not for_tailor else '',
        'delivery_address': (f'{a.line1}, {a.city}, {a.district} - {a.pincode}' if a and
                             (not for_tailor or o.status != 'payment_pending') else ''),
        'payment_id': str(pay.id) if pay else None,
        'payment_mode': pay.payment_mode if pay else None,
        'has_review': any(True for _ in o.reviews.all()),
        'tailor_id': str(d.tailor_id),
    }


def _orders_qs():
    return DesignOrder.objects.select_related(
        'design', 'design__tailor', 'design__tailor__tailor_profile', 'customer',
        'customer__customer_profile', 'delivery_address',
    ).prefetch_related('design__images', 'payments', 'reviews')


# ───────── wishlist ─────────
class WishlistAPIView(APIView):
    permission_classes = [IsCustomer]

    def get(self, request):
        from apps.designs.selectors import DesignBrowseSelectors
        ids = list(WishlistItem.objects.filter(customer=request.user).values_list('design_id', flat=True))
        designs = DesignBrowseSelectors.catalogue().filter(id__in=ids)
        return Response({'success': True,
                         'designs': BrowseDesignSerializer(designs, many=True, context=_design_ctx(request)).data})

    def post(self, request):
        ShopServices.wishlist_add(request.user, request.data.get('design'))
        return Response({'success': True, 'message': 'Added to wishlist.'}, status=status.HTTP_201_CREATED)


class WishlistItemAPIView(APIView):
    permission_classes = [IsCustomer]

    def delete(self, request, design_id):
        ShopServices.wishlist_remove(request.user, design_id)
        return Response({'success': True, 'message': 'Removed from wishlist.'})


# ───────── cart ─────────
def _cart_payload(request):
    items = CartItem.objects.filter(customer=request.user).select_related(
        'design', 'design__category', 'design__tailor', 'design__tailor__tailor_profile',
        'design__tailor__tailor_profile__address').prefetch_related('design__images')
    rows, total = [], 0
    for it in items:
        d = BrowseDesignSerializer(it.design, context=_design_ctx(request)).data
        line = it.design.price * it.quantity
        total += line
        rows.append({'design': d, 'quantity': it.quantity, 'line_total': line,
                     'available': it.design.is_active})
    return {'success': True, 'items': rows, 'total': total, 'count': sum(r['quantity'] for r in rows)}


class CartAPIView(APIView):
    permission_classes = [IsCustomer]

    def get(self, request):
        return Response(_cart_payload(request))

    def post(self, request):
        ShopServices.cart_add(request.user, request.data.get('design'), request.data.get('quantity', 1))
        return Response({**_cart_payload(request), 'message': 'Added to cart.'}, status=status.HTTP_201_CREATED)


class CartItemAPIView(APIView):
    permission_classes = [IsCustomer]

    def patch(self, request, design_id):
        ShopServices.cart_set_quantity(request.user, design_id, request.data.get('quantity'))
        return Response(_cart_payload(request))

    def delete(self, request, design_id):
        ShopServices.cart_remove(request.user, design_id)
        return Response(_cart_payload(request))


class CheckoutAPIView(APIView):
    permission_classes = [IsCustomer]

    def post(self, request):
        orders, skipped = ShopServices.checkout(request.user)
        ids = [o.id for o in orders]
        data = [serialize_order(request, o) for o in _orders_qs().filter(id__in=ids)]
        return Response({'success': True, 'message': 'Order placed. Please complete payment.',
                         'orders': data, 'skipped': skipped}, status=status.HTTP_201_CREATED)


# ───────── customer design orders ─────────
class MyDesignOrdersAPIView(APIView):
    permission_classes = [IsCustomer]

    def get(self, request):
        qs = _orders_qs().filter(customer=request.user).order_by('-ordered_at')
        return Response({'success': True, 'orders': [serialize_order(request, o) for o in qs]})


class MyDesignOrderDetailAPIView(APIView):
    permission_classes = [IsCustomer]

    def get(self, request, order_id):
        o = _orders_qs().filter(id=order_id, customer=request.user).first()
        if not o:
            return Response({'success': False, 'message': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response({'success': True, 'order': serialize_order(request, o)})


class CancelDesignOrderAPIView(APIView):
    permission_classes = [IsCustomer]

    def post(self, request, order_id):
        ShopServices.customer_cancel(request.user, order_id)
        return Response({'success': True, 'message': 'Order cancelled.'})


class ConfirmDesignDeliveryAPIView(APIView):
    permission_classes = [IsCustomer]

    def post(self, request, order_id):
        ShopServices.customer_confirm_delivery(request.user, order_id)
        return Response({'success': True, 'message': 'Delivery confirmed. Thank you!'})


# ───────── tailor ─────────
class TailorDesignOrdersAPIView(APIView):
    permission_classes = [IsTailor]

    def get(self, request):
        qs = _orders_qs().filter(design__tailor=request.user).order_by('-ordered_at')
        st = request.query_params.get('status')
        if st:
            qs = qs.filter(status=st)
        return Response({'success': True, 'orders': [serialize_order(request, o, True) for o in qs]})


class TailorShipDesignOrderAPIView(APIView):
    permission_classes = [IsTailor]

    def post(self, request, order_id):
        ShopServices.tailor_ship(request.user, order_id,
                                 request.data.get('shipping_provider', ''), request.data.get('tracking_number', ''))
        return Response({'success': True, 'message': 'Marked as shipped.'})


# ───────── admin ─────────
class AdminDesignOrdersAPIView(APIView):
    permission_classes = [IsAdminOrStaff]

    def get(self, request):
        qs = _orders_qs().order_by('-ordered_at')
        st = request.query_params.get('status')
        if st:
            qs = qs.filter(status=st)
        return Response({'success': True, 'orders': [serialize_order(request, o) for o in qs]})


class TailorCancelDesignOrderAPIView(APIView):
    permission_classes = [IsTailor]

    def post(self, request, order_id):
        ShopServices.cancel_by_staff(request.user, order_id, request.data.get('reason', ''), as_tailor=True)
        return Response({'success': True, 'message': 'Order cancelled and customer notified.'})


class AdminCancelDesignOrderAPIView(APIView):
    permission_classes = [IsAdminOrStaff]

    def post(self, request, order_id):
        ShopServices.cancel_by_staff(request.user, order_id, request.data.get('reason', ''))
        return Response({'success': True, 'message': 'Order cancelled and parties notified.'})
