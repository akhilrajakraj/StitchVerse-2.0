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
