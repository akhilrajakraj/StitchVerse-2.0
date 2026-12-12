import re
import uuid
from datetime import date

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError, NotFound

from apps.notifications.services import NotificationService
from apps.orders.models import StitchRequest, OrderStatus, DesignOrder, DesignOrderStatus
from apps.orders.services import StitchWorkflowServices

from .models import Payment, PaymentMode, PaymentStatus, EscrowStatus


def luhn_ok(number: str) -> bool:
    total, alt = 0, False
    for ch in reversed(number):
        d = int(ch)
        if alt:
            d *= 2
            if d > 9:
                d -= 9
        total += d
        alt = not alt
    return total % 10 == 0


class PaymentService:
    """
    Mock payment gateway. Card details are validated and then DISCARDED —
    only the holder name and last four digits are stored (the legacy PHP app
    stored full card numbers and CVVs, which we deliberately do not copy).
    """

    @staticmethod
    def _validate_card(card_number, card_holder, expiry, cvv):
        number = re.sub(r'[\s-]', '', str(card_number or ''))
        errors = {}
        if not (number.isdigit() and 13 <= len(number) <= 19 and luhn_ok(number)):
            errors['card_number'] = 'Enter a valid card number.'
        if not (card_holder or '').strip():
            errors['card_holder'] = 'Cardholder name is required.'
        m = re.fullmatch(r'(\d{2})\s*/\s*(\d{2}|\d{4})', str(expiry or '').strip())
        if not m:
            errors['expiry'] = 'Use MM/YY format.'
        else:
            month, year = int(m.group(1)), int(m.group(2))
            year += 2000 if year < 100 else 0
            today = date.today()
            if not 1 <= month <= 12 or (year, month) < (today.year, today.month):
                errors['expiry'] = 'Card has expired or the date is invalid.'
        if not re.fullmatch(r'\d{3,4}', str(cvv or '')):
            errors['cvv'] = 'Enter a valid CVV.'
        if errors:
            raise ValidationError(errors)
        return number

    @classmethod
    @transaction.atomic
    def pay_for_stitch_request(cls, customer, stitch_request_id, mode, card=None):
        sr = (StitchRequest.objects.select_for_update()
              .filter(id=stitch_request_id, customer=customer).first())
        if not sr:
            raise NotFound('Stitch request not found.')
        if sr.status != OrderStatus.ACCEPTED or not sr.quoted_price:
            raise ValidationError('This request is not awaiting payment.')
        if Payment.objects.filter(stitch_request=sr).exclude(
                status=PaymentStatus.FAILED).exists():
            raise ValidationError('A payment already exists for this request.')

        if mode not in (PaymentMode.CARD, PaymentMode.COD):
            raise ValidationError({'mode': 'Choose card or cash on delivery.'})

        payment = Payment(
            payer=customer,
            stitch_request=sr,
            amount=sr.quoted_price,
            payment_mode=mode,
            escrow_status=EscrowStatus.HELD,
            gateway_name='mock',
            gateway_order_id=f'ord_{uuid.uuid4().hex[:14]}',
        )

        if mode == PaymentMode.CARD:
            card = card or {}
            number = cls._validate_card(
                card.get('card_number'), card.get('card_holder'),
                card.get('expiry'), card.get('cvv'),
            )
            payment.card_holder = card['card_holder'].strip()[:100]
            payment.card_last4 = number[-4:]
            payment.status = PaymentStatus.PAID
            payment.paid_at = timezone.now()
            payment.gateway_payment_id = f'pay_{uuid.uuid4().hex[:14]}'
        else:  # cash on delivery – collected when the customer confirms delivery
            payment.status = PaymentStatus.PENDING

        payment.save()
        StitchWorkflowServices.transition(
            sr, OrderStatus.PAID, customer,
            'Paid by card' if mode == PaymentMode.CARD else 'Cash on delivery chosen',
        )
        if sr.tailor:
            NotificationService.notify(
                sr.tailor, f'Payment received: {sr.name}',
                f'The customer has {"paid" if mode == PaymentMode.CARD else "confirmed cash on delivery"} '
                f'for "{sr.name}" (₹{payment.amount}). You can start stitching.',
                'stitch_request', sr.id,
            )
        return payment

    @staticmethod
    def settle_on_delivery(stitch_request=None, design_order=None):
        """Called when the customer confirms delivery: collect COD, release escrow."""
        qs = Payment.objects.select_for_update()
        qs = qs.filter(stitch_request=stitch_request) if stitch_request else qs.filter(design_order=design_order)
        for p in qs:
            if p.status == PaymentStatus.PENDING and p.payment_mode == PaymentMode.COD:
                p.status = PaymentStatus.PAID
                p.paid_at = timezone.now()
            if p.status == PaymentStatus.PAID:
                p.escrow_status = EscrowStatus.RELEASED
            p.save()

    @staticmethod
    def refund(stitch_request=None, design_order=None):
        """Return escrowed money to the customer when an order is cancelled after payment."""
        qs = Payment.objects.select_for_update()
        qs = qs.filter(stitch_request=stitch_request) if stitch_request else qs.filter(design_order=design_order)
        for p in qs:
            if p.status == PaymentStatus.PAID and p.escrow_status == EscrowStatus.HELD:
                p.status = PaymentStatus.REFUNDED
                p.escrow_status = EscrowStatus.REFUNDED
                p.save()
            elif p.status == PaymentStatus.PENDING:
                p.status = PaymentStatus.FAILED
                p.save()

    @classmethod
    @transaction.atomic
    def pay_for_design_order(cls, customer, design_order_id, mode, card=None):
        order = (DesignOrder.objects.select_for_update().select_related('design', 'design__tailor')
                 .filter(id=design_order_id, customer=customer).first())
        if not order:
            raise NotFound('Order not found.')
        if order.status != DesignOrderStatus.PAYMENT_PENDING:
            raise ValidationError('This order is not awaiting payment.')
        if Payment.objects.filter(design_order=order).exclude(status=PaymentStatus.FAILED).exists():
            raise ValidationError('A payment already exists for this order.')
        if mode not in (PaymentMode.CARD, PaymentMode.COD):
            raise ValidationError({'mode': 'Choose card or cash on delivery.'})

        payment = Payment(
            payer=customer, design_order=order, amount=order.total_amount, payment_mode=mode,
            escrow_status=EscrowStatus.HELD, gateway_name='mock',
            gateway_order_id=f'ord_{uuid.uuid4().hex[:14]}',
        )
        if mode == PaymentMode.CARD:
            card = card or {}
            number = cls._validate_card(card.get('card_number'), card.get('card_holder'),
                                        card.get('expiry'), card.get('cvv'))
            payment.card_holder = card['card_holder'].strip()[:100]
            payment.card_last4 = number[-4:]
            payment.status = PaymentStatus.PAID
            payment.paid_at = timezone.now()
            payment.gateway_payment_id = f'pay_{uuid.uuid4().hex[:14]}'
        else:
            payment.status = PaymentStatus.PENDING
        payment.save()

        order.status = DesignOrderStatus.PAID
        order.save(update_fields=['status', 'updated_at'])
        NotificationService.notify(
            order.design.tailor, f'Payment received: {order.design.name}',
            f'Order for {order.quantity} × "{order.design.name}" ({payment.amount}) is '
            f'{"paid" if mode == PaymentMode.CARD else "confirmed as cash on delivery"}. Please ship it.',
            'design_order', order.id)
        return payment
