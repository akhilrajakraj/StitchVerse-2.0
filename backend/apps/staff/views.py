from django.db.models import Count, Sum, Q
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import CustomUser, UserRole, UserStatus
from apps.accounts.permissions import IsAdminOrStaff
from apps.designs.models import Design
from apps.orders.models import StitchRequest
from apps.orders.serializers import TailorStitchRequestSerializer
from apps.payments.models import Payment, PaymentStatus
from apps.payments.serializers import PaymentSerializer
from apps.tailors.models import TailorProfile, TailorApprovalStatus

from .services import AdminTailorService, AdminCustomerService, AdminDesignService


def _addr(a):
    return {'city': a.city, 'district': a.district, 'pincode': a.pincode} if a else {}


def _tailor_row(p):
    return {
        'id': str(p.id), 'user_id': str(p.user_id), 'email': p.user.email,
        'full_name': p.full_name, 'phone': p.phone, 'address': _addr(p.address),
        'specialisation': p.specialisation, 'qualification': p.qualification,
        'bio': p.bio, 'approval_status': p.approval_status,
        'average_rating': p.average_rating, 'total_orders': p.total_orders,
        'applied_at': p.created_at,
    }


class AdminStatsAPIView(APIView):
    permission_classes = [IsAdminOrStaff]

    def get(self, request):
        t = dict(TailorProfile.objects.values_list('approval_status').annotate(n=Count('id')))
        r = dict(StitchRequest.objects.values_list('status').annotate(n=Count('id')))
        revenue = Payment.objects.filter(status=PaymentStatus.PAID).aggregate(s=Sum('amount'))['s'] or 0
        return Response({
            'success': True,
            'customers': {
                'active': CustomUser.objects.filter(role=UserRole.CUSTOMER, status=UserStatus.ACTIVE).count(),
                'removed': CustomUser.objects.filter(role=UserRole.CUSTOMER, status=UserStatus.REMOVED).count(),
            },
            'tailors': {k: t.get(k, 0) for k in ('pending', 'approved', 'rejected', 'removed')},
            'requests': {'total': sum(r.values()), 'by_status': r},
            'designs': Design.objects.filter(is_active=True).count(),
            'revenue': revenue,
        })


class AdminTailorListAPIView(APIView):
    permission_classes = [IsAdminOrStaff]

    def get(self, request):
        qs = TailorProfile.objects.select_related('user', 'address').order_by('-created_at')
        st = request.query_params.get('status')
        if st:
            qs = qs.filter(approval_status=st)
        return Response({'success': True, 'tailors': [_tailor_row(p) for p in qs]})


class AdminTailorActionAPIView(APIView):
    permission_classes = [IsAdminOrStaff]

    def post(self, request, profile_id):
        p = AdminTailorService.act(profile_id, request.data.get('action'), request.data.get('reason', ''))
        return Response({'success': True, 'message': f'Tailor is now {p.approval_status}.',
                         'tailor': _tailor_row(p)})


class AdminCustomerListAPIView(APIView):
    permission_classes = [IsAdminOrStaff]

    def get(self, request):
        qs = CustomUser.objects.filter(role=UserRole.CUSTOMER).select_related(
            'customer_profile', 'customer_profile__address').annotate(
            request_count=Count('stitch_requests')).order_by('-date_joined')
        st = request.query_params.get('status')
        if st:
            qs = qs.filter(status=st)
        rows = []
        for u in qs:
            p = getattr(u, 'customer_profile', None)
            rows.append({
                'id': str(u.id), 'email': u.email, 'status': u.status,
                'full_name': p.full_name if p else '', 'phone': p.phone if p else '',
                'address': _addr(p.address) if p else {},
                'joined_at': u.date_joined, 'request_count': u.request_count,
            })
        return Response({'success': True, 'customers': rows})


class AdminCustomerActionAPIView(APIView):
    permission_classes = [IsAdminOrStaff]

    def post(self, request, user_id):
        u = AdminCustomerService.act(user_id, request.data.get('action'), request.data.get('reason', ''))
        return Response({'success': True, 'message': f'Customer is now {u.status}.'})


class AdminRequestListAPIView(APIView):
    permission_classes = [IsAdminOrStaff]

    def get(self, request):
        qs = StitchRequest.objects.select_related(
            'customer', 'customer__customer_profile', 'tailor', 'tailor__tailor_profile',
            'garment_type', 'measurement').prefetch_related('images', 'status_logs', 'payments')
        st = request.query_params.get('status')
        if st:
            qs = qs.filter(status=st)
        qs = qs.order_by('-submitted_at')
        return Response({'success': True,
                         'stitch_requests': TailorStitchRequestSerializer(
                             qs, many=True, context={'request': request}).data})


class AdminPaymentListAPIView(APIView):
    permission_classes = [IsAdminOrStaff]

    def get(self, request):
        qs = Payment.objects.select_related(
            'payer', 'payer__customer_profile', 'stitch_request', 'stitch_request__tailor',
            'stitch_request__tailor__tailor_profile', 'design_order', 'design_order__design',
            'design_order__design__tailor', 'design_order__design__tailor__tailor_profile',
        ).order_by('-created_at')
        return Response({'success': True, 'payments': PaymentSerializer(qs, many=True).data})


class AdminDesignListAPIView(APIView):
    permission_classes = [IsAdminOrStaff]

    def get(self, request):
        qs = Design.objects.select_related('tailor', 'tailor__tailor_profile', 'category'
                                           ).prefetch_related('images').order_by('-created_at')
        rows = []
        for d in qs:
            img = next((i for i in d.images.all() if i.is_primary), None) or next(iter(d.images.all()), None)
            tp = getattr(d.tailor, 'tailor_profile', None)
            rows.append({
                'id': str(d.id), 'name': d.name, 'price': d.price, 'is_active': d.is_active,
                'category': d.category.name if d.category else '',
                'tailor_name': tp.full_name if tp else d.tailor.email,
                'image': request.build_absolute_uri(img.image.url) if img else None,
                'created_at': d.created_at,
            })
        return Response({'success': True, 'designs': rows})


class AdminDesignActionAPIView(APIView):
    permission_classes = [IsAdminOrStaff]

    def post(self, request, design_id):
        d = AdminDesignService.act(design_id, request.data.get('action'), request.data.get('reason', ''))
        return Response({'success': True, 'message': 'Design removed.' if not d.is_active else 'Design restored.'})


def _sr_row(r):
    return {'id': str(r.id), 'name': r.name, 'status': r.status, 'price': r.quoted_price,
            'submitted_at': r.submitted_at, 'customer': getattr(r.customer, 'email', ''),
            'tailor': getattr(r.tailor, 'email', '') if r.tailor_id else ''}


def _order_row(o):
    return {'id': str(o.id), 'design': o.design.name, 'quantity': o.quantity, 'status': o.status,
            'total': o.total_amount, 'ordered_at': o.ordered_at, 'customer': o.customer.email}


class AdminTailorDetailAPIView(APIView):
    """Everything about one tailor in a single response (PHP: viewapp_tailors.php)."""
    permission_classes = [IsAdminOrStaff]

    def get(self, request, profile_id):
        from django.shortcuts import get_object_or_404
        from apps.orders.models import DesignOrder
        from apps.reviews.models import Review
        p = get_object_or_404(TailorProfile.objects.select_related('user', 'address'), id=profile_id)
        u = p.user
        requests_ = StitchRequest.objects.filter(tailor=u).select_related('customer').order_by('-submitted_at')[:100]
        orders = DesignOrder.objects.filter(design__tailor=u).select_related('design', 'customer').order_by('-ordered_at')[:100]
        designs = Design.objects.filter(tailor=u).order_by('-created_at')[:100]
        reviews = Review.objects.filter(tailor=u).select_related('reviewer').order_by('-created_at')[:100]
        return Response({
            'success': True, 'tailor': _tailor_row(p),
            'stitch_requests': [_sr_row(r) for r in requests_],
            'design_orders': [_order_row(o) for o in orders],
            'designs': [{'id': str(d.id), 'name': d.name, 'price': d.price, 'is_active': d.is_active,
                         'created_at': d.created_at} for d in designs],
            'reviews': [{'id': str(r.id), 'reviewer': r.reviewer.email, 'rating': r.rating, 'comment': r.comment,
                         'type': 'design' if r.design_order_id else 'stitch', 'created_at': r.created_at} for r in reviews],
        })


class AdminCustomerDetailAPIView(APIView):
    """Contact info, saved measurements and history for one customer (PHP: activecustomdetails.php)."""
    permission_classes = [IsAdminOrStaff]

    def get(self, request, user_id):
        from django.shortcuts import get_object_or_404
        from apps.orders.models import DesignOrder
        u = get_object_or_404(CustomUser.objects.select_related('customer_profile', 'customer_profile__address'),
                              id=user_id, role=UserRole.CUSTOMER)
        prof = getattr(u, 'customer_profile', None)
        meas = [{k: (str(v) if v is not None else None) for k, v in m.items() if k.endswith('_cm') or k.endswith('_kg') or k in ('label', 'notes')}
                for m in u.measurements.values()]
        return Response({
            'success': True,
            'customer': {'id': str(u.id), 'email': u.email, 'status': u.status, 'joined_at': u.date_joined,
                         'full_name': prof.full_name if prof else '', 'phone': prof.phone if prof else '',
                         'address': _addr(prof.address) if prof else {}},
            'measurements': meas,
            'stitch_requests': [_sr_row(r) for r in StitchRequest.objects.filter(customer=u).select_related('tailor').order_by('-submitted_at')[:100]],
            'design_orders': [_order_row(o) for o in DesignOrder.objects.filter(customer=u).select_related('design', 'customer').order_by('-ordered_at')[:100]],
        })
