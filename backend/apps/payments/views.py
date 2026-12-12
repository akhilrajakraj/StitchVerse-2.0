from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsCustomer, IsTailor

from .models import Payment, PaymentStatus
from .serializers import PaymentSerializer, PayRequestSerializer
from .services import PaymentService


def _qs():
    return Payment.objects.select_related(
        'payer', 'payer__customer_profile', 'stitch_request',
        'stitch_request__tailor', 'stitch_request__tailor__tailor_profile',
        'design_order', 'design_order__design', 'design_order__design__tailor',
        'design_order__design__tailor__tailor_profile',
    )


class PayStitchRequestAPIView(APIView):
    """Customer pays for an accepted stitch request (card or COD)."""
    permission_classes = [IsCustomer]

    def post(self, request):
        s = PayRequestSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        card = {k: d.get(k) for k in ('card_number', 'card_holder', 'expiry', 'cvv')}
        if d.get('design_order'):
            payment = PaymentService.pay_for_design_order(
                request.user, d['design_order'], d['mode'], card)
        else:
            payment = PaymentService.pay_for_stitch_request(
                customer=request.user, stitch_request_id=d['stitch_request'],
                mode=d['mode'], card=card)
        payment = _qs().get(pk=payment.pk)
        return Response(
            {'success': True, 'message': 'Payment recorded.', 'payment': PaymentSerializer(payment).data},
            status=status.HTTP_201_CREATED,
        )


class MyPaymentsAPIView(APIView):
    permission_classes = [IsCustomer]

    def get(self, request):
        qs = _qs().filter(payer=request.user).order_by('-created_at')
        return Response({'success': True, 'payments': PaymentSerializer(qs, many=True).data})


class PaymentReceiptAPIView(APIView):
    """Receipt for one payment – visible to the payer, the tailor, or admin/staff."""

    def get(self, request, payment_id):
        p = _qs().filter(id=payment_id).first()
        u = request.user
        allowed = p and (
            p.payer_id == u.id
            or (p.stitch_request and p.stitch_request.tailor_id == u.id)
            or (p.design_order and p.design_order.design.tailor_id == u.id)
            or u.role in ('admin', 'staff')
        )
        if not allowed:
            return Response({'success': False, 'message': 'Payment not found.'},
                            status=status.HTTP_404_NOT_FOUND)
        return Response({'success': True, 'payment': PaymentSerializer(p).data})


class TailorEarningsAPIView(APIView):
    permission_classes = [IsTailor]

    def get(self, request):
        from django.db.models import Q
        qs = _qs().filter(Q(stitch_request__tailor=request.user)
                          | Q(design_order__design__tailor=request.user)).order_by('-created_at')
        data = PaymentSerializer(qs, many=True).data
        paid = [p for p in qs if p.status == PaymentStatus.PAID]
        released = sum(p.amount for p in paid if p.escrow_status == 'released')
        held = sum(p.amount for p in qs if p.escrow_status == 'held' and p.status != PaymentStatus.FAILED)
        return Response({
            'success': True,
            'summary': {'released': released, 'in_escrow': held, 'count': len(data)},
            'payments': data,
        })
