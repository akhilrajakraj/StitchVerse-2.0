from django.db import transaction

from .models import (
    StitchRequest,
    DesignOrder,
    GarmentCategory,
)

class StitchRequestServices:
    
    
    """
    List out the garment categories available for stitch requests.
    """
    @staticmethod
    def list_garment_categories():
        return GarmentCategory.objects.all()

    """
    Handles the stitch request related business workflow.
    """
    
    @staticmethod
    @transaction.atomic
    def create_stitch_request(
        customer,
        tailor,
        name,
        garment_type,
        fabric,
        color,
        pattern,
        design_details,
        instructions,
        measurement,
        reference_design,
        expected_date,
        uploaded_images=None, # 🚨 ADDED: Parameter to catch the files
        priority='standard',
    ):
        
        # 1. Create the main Order
        stitch_request = StitchRequest.objects.create(
            customer=customer,
            tailor=tailor,
            name=name,
            garment_type=garment_type,
            fabric=fabric,
            color=color,
            pattern=pattern,
            design_details=design_details,
            instructions=instructions,
            measurement=measurement,
            reference_design=reference_design,
            expected_date=expected_date,
            priority=priority,
        )
        
        # 2. Loop through the array of files and save them to the Image table!
        if uploaded_images:
            # We import it here locally if it isn't imported at the top of your file
            from .models import StitchRequestImage 
            
            for image_file in uploaded_images:
                StitchRequestImage.objects.create(
                    stitch_request=stitch_request,
                    image=image_file
                )
                
        from apps.tailors.models import TailorProfile, TailorApprovalStatus
        NotificationService.notify(
            customer, f'Request sent: {name}',
            'Your stitch request was submitted. You will be notified when a tailor responds.',
            'stitch_request', stitch_request.id)
        if tailor:
            recipients = [tailor]
            heading, extra = f'New personal request: {name}', 'A customer sent you a private stitch request.'
        else:
            recipients = [p.user for p in TailorProfile.objects.filter(
                approval_status=TailorApprovalStatus.APPROVED).select_related('user')]
            heading, extra = f'New request in the general pool: {name}', 'A new request is open for any tailor to claim.'
        for r in recipients:
            NotificationService.notify(r, heading, extra, 'stitch_request', stitch_request.id)
        return stitch_request

# ──────────────────────────────────────────────
# STITCH REQUEST WORKFLOW (tailor + customer actions)
# ──────────────────────────────────────────────
from decimal import Decimal, InvalidOperation

from django.db.models import F
from rest_framework.exceptions import ValidationError, NotFound, PermissionDenied

from apps.notifications.services import NotificationService
from .models import OrderStatus, OrderStatusLog


class StitchWorkflowServices:
    """
    State machine for a stitch request:

        pending ─► accepted ─► paid ─► (stitching) ─► shipped ─► delivered
           │          │
           ├► rejected└► cancelled          (customer may also cancel while pending)
    """

    ALLOWED = {
        OrderStatus.PENDING:   {OrderStatus.ACCEPTED, OrderStatus.REJECTED, OrderStatus.CANCELLED},
        OrderStatus.ACCEPTED:  {OrderStatus.PAID, OrderStatus.CANCELLED},
        OrderStatus.PAID:      {OrderStatus.STITCHING, OrderStatus.SHIPPED},
        OrderStatus.STITCHING: {OrderStatus.SHIPPED},
        OrderStatus.SHIPPED:   {OrderStatus.DELIVERED},
    }

    # ---------- core ----------
    @classmethod
    def transition(cls, stitch_request, to_status, user, note=''):
        current = stitch_request.status
        if to_status not in cls.ALLOWED.get(current, set()):
            raise ValidationError(
                f'Cannot move a request from "{current}" to "{to_status}".'
            )
        stitch_request.status = to_status
        stitch_request.save(update_fields=['status', 'updated_at'])
        OrderStatusLog.objects.create(
            stitch_request=stitch_request,
            from_status=current,
            to_status=to_status,
            changed_by=user,
            note=note,
        )

    @staticmethod
    def _locked(stitch_request_id):
        sr = (StitchRequest.objects.select_for_update()
              .filter(id=stitch_request_id).first())
        if not sr:
            raise NotFound('Stitch request not found.')
        return sr

    @staticmethod
    def _require_approved_tailor(tailor):
        from apps.tailors.models import TailorApprovalStatus
        profile = getattr(tailor, 'tailor_profile', None)
        if not profile or profile.approval_status != TailorApprovalStatus.APPROVED:
            raise PermissionDenied('Your tailor account is not approved.')

    # ---------- tailor actions ----------
    @classmethod
    @transaction.atomic
    def tailor_accept(cls, tailor, stitch_request_id, price, note=''):
        cls._require_approved_tailor(tailor)
        sr = cls._locked(stitch_request_id)

        if sr.tailor_id not in (None, tailor.id):
            raise NotFound('Stitch request not found.')
        if sr.status != OrderStatus.PENDING:
            raise ValidationError('This request has already been processed.')

        try:
            price = Decimal(str(price))
        except (InvalidOperation, TypeError):
            raise ValidationError({'price': 'Enter a valid price.'})
        if price <= 0:
            raise ValidationError({'price': 'Price must be greater than zero.'})

        sr.tailor = tailor            # claims a general-pool request
        sr.quoted_price = price
        sr.save(update_fields=['tailor', 'quoted_price', 'updated_at'])
        cls.transition(sr, OrderStatus.ACCEPTED, tailor, note or f'Accepted with quote ₹{price}')

        NotificationService.notify(
            sr.customer,
            f'Request accepted: {sr.name}',
            f'Your stitch request "{sr.name}" was accepted for ₹{price}. '
            'Please complete the payment to start stitching.',
            'stitch_request', sr.id,
        )
        return sr

    @classmethod
    @transaction.atomic
    def tailor_reject(cls, tailor, stitch_request_id, reason):
        cls._require_approved_tailor(tailor)
        sr = cls._locked(stitch_request_id)
        if sr.tailor_id != tailor.id:
            raise NotFound('Stitch request not found.')
        if not (reason or '').strip():
            raise ValidationError({'reason': 'Please give a reason for rejecting.'})
        cls.transition(sr, OrderStatus.REJECTED, tailor, reason.strip())
        NotificationService.notify(
            sr.customer,
            f'Request rejected: {sr.name}',
            f'Your stitch request "{sr.name}" was declined by the tailor. Reason: {reason.strip()}',
            'stitch_request', sr.id,
        )
        return sr

    @classmethod
    @transaction.atomic
    def tailor_advance(cls, tailor, stitch_request_id, to_status, note='', provider='', tracking=''):
        if to_status not in (OrderStatus.STITCHING, OrderStatus.SHIPPED):
            raise ValidationError({'status': 'Tailors can only mark a request as stitching or shipped.'})
        sr = cls._locked(stitch_request_id)
        if sr.tailor_id != tailor.id:
            raise NotFound('Stitch request not found.')
        if to_status == OrderStatus.SHIPPED:
            sr.shipping_provider = (provider or '').strip()[:100]
            sr.tracking_number = (tracking or '').strip()[:100]
            sr.save(update_fields=['shipping_provider', 'tracking_number'])
            if sr.tracking_number:
                note = (note + ' ' if note else '') + f'Courier: {sr.shipping_provider}, tracking no. {sr.tracking_number}'
        cls.transition(sr, to_status, tailor, note)
        label = 'is being stitched' if to_status == OrderStatus.STITCHING else 'has been shipped'
        if to_status == OrderStatus.SHIPPED and sr.tracking_number:
            label += f' (courier: {sr.shipping_provider}, tracking no. {sr.tracking_number})'
        NotificationService.notify(
            sr.customer, f'Order update: {sr.name}',
            f'Your order "{sr.name}" {label}.', 'stitch_request', sr.id,
        )
        return sr

    @classmethod
    @transaction.atomic
    def cancel_by_staff(cls, actor, stitch_request_id, reason, as_tailor=False):
        """Tailor withdraws an accepted-but-unpaid request, or admin cancels any open request."""
        from apps.payments.services import PaymentService
        sr = cls._locked(stitch_request_id)
        if as_tailor:
            if sr.tailor_id != actor.id:
                raise NotFound('Stitch request not found.')
            allowed = {OrderStatus.ACCEPTED}
        else:
            allowed = {OrderStatus.PENDING, OrderStatus.ACCEPTED, OrderStatus.PAID,
                       OrderStatus.STITCHING, OrderStatus.SHIPPED}
        if sr.status not in allowed:
            raise ValidationError('This request can no longer be cancelled.')
        if not (reason or '').strip():
            raise ValidationError({'reason': 'A reason is required.'})
        previous = sr.status
        sr.status = OrderStatus.CANCELLED
        sr.save(update_fields=['status', 'updated_at'])
        OrderStatusLog.objects.create(stitch_request=sr, from_status=previous, to_status=OrderStatus.CANCELLED,
                                      changed_by=actor, note=reason)
        PaymentService.refund(stitch_request=sr)
        who = 'your tailor' if as_tailor else 'StitchVerse admin'
        NotificationService.notify(
            sr.customer, f'Request cancelled: {sr.name}',
            f'Your request "{sr.name}" was cancelled by {who}. Reason: {reason}. Any payment is refunded.',
            'stitch_request', sr.id)
        if not as_tailor and sr.tailor:
            NotificationService.notify(
                sr.tailor, f'Request cancelled: {sr.name}',
                f'Admin cancelled request "{sr.name}". Reason: {reason}.', 'stitch_request', sr.id)
        return sr

    # ---------- customer actions ----------
    @classmethod
    @transaction.atomic
    def customer_cancel(cls, customer, stitch_request_id, reason=''):
        sr = cls._locked(stitch_request_id)
        if sr.customer_id != customer.id:
            raise NotFound('Stitch request not found.')
        cls.transition(sr, OrderStatus.CANCELLED, customer, reason or 'Cancelled by customer')
        if sr.tailor:
            NotificationService.notify(
                sr.tailor, f'Request cancelled: {sr.name}',
                f'The customer cancelled request "{sr.name}".', 'stitch_request', sr.id,
            )
        return sr

    @classmethod
    @transaction.atomic
    def customer_confirm_delivery(cls, customer, stitch_request_id):
        from apps.payments.services import PaymentService
        sr = cls._locked(stitch_request_id)
        if sr.customer_id != customer.id:
            raise NotFound('Stitch request not found.')
        cls.transition(sr, OrderStatus.DELIVERED, customer, 'Customer confirmed delivery')
        PaymentService.settle_on_delivery(sr)
        if sr.tailor and hasattr(sr.tailor, 'tailor_profile'):
            type(sr.tailor.tailor_profile).objects.filter(
                pk=sr.tailor.tailor_profile.pk
            ).update(total_orders=F('total_orders') + 1)
        if sr.tailor:
            NotificationService.notify(
                sr.tailor, f'Delivered: {sr.name}',
                f'The customer confirmed delivery of "{sr.name}". Payment has been released.',
                'stitch_request', sr.id,
            )
        return sr


# ──────────────────────────────────────────────
# SHOP: wishlist, cart, design orders
# ──────────────────────────────────────────────
import datetime

from .models import CartItem, WishlistItem, DesignOrder, DesignOrderStatus

MAX_QTY = 20


class ShopServices:

    @staticmethod
    def _buyable_design(design_id):
        import uuid
        from apps.designs.selectors import DesignBrowseSelectors
        try:
            design_id = uuid.UUID(str(design_id))
        except ValueError:
            raise NotFound('This design is no longer available.')
        d = DesignBrowseSelectors.catalogue().filter(id=design_id).first()
        if not d:
            raise NotFound('This design is no longer available.')
        return d

    @staticmethod
    def _qty(value):
        try:
            q = int(value)
        except (TypeError, ValueError):
            raise ValidationError({'quantity': 'Enter a valid quantity.'})
        if not 1 <= q <= MAX_QTY:
            raise ValidationError({'quantity': f'Quantity must be between 1 and {MAX_QTY}.'})
        return q

    # ----- wishlist -----
    @classmethod
    def wishlist_add(cls, customer, design_id):
        design = cls._buyable_design(design_id)
        WishlistItem.objects.get_or_create(customer=customer, design=design)

    @staticmethod
    def wishlist_remove(customer, design_id):
        WishlistItem.objects.filter(customer=customer, design_id=design_id).delete()

    # ----- cart -----
    @classmethod
    def cart_add(cls, customer, design_id, quantity=1):
        design = cls._buyable_design(design_id)
        qty = cls._qty(quantity)
        item, created = CartItem.objects.get_or_create(
            customer=customer, design=design, defaults={'quantity': qty})
        if not created:
            item.quantity = min(item.quantity + qty, MAX_QTY)
            item.save(update_fields=['quantity'])
        return item

    @classmethod
    def cart_set_quantity(cls, customer, design_id, quantity):
        item = CartItem.objects.filter(customer=customer, design_id=design_id).first()
        if not item:
            raise NotFound('Item not in cart.')
        item.quantity = cls._qty(quantity)
        item.save(update_fields=['quantity'])
        return item

    @staticmethod
    def cart_remove(customer, design_id):
        CartItem.objects.filter(customer=customer, design_id=design_id).delete()

    @classmethod
    @transaction.atomic
    def checkout(cls, customer):
        """Turn every cart item into a DesignOrder (one per design) awaiting payment."""
        profile = getattr(customer, 'customer_profile', None)
        address = profile.address if profile else None
        if not address:
            raise ValidationError('Add a delivery address to your profile before checking out.')

        items = list(CartItem.objects.select_for_update().filter(customer=customer).select_related('design'))
        if not items:
            raise ValidationError('Your cart is empty.')

        orders, skipped = [], []
        for it in items:
            try:
                design = cls._buyable_design(it.design_id)
            except NotFound:
                skipped.append(it.design.name)
                continue
            orders.append(DesignOrder.objects.create(
                customer=customer, design=design, quantity=it.quantity,
                unit_price=design.price, total_amount=design.price * it.quantity,
                delivery_address=address, order_date=datetime.date.today(),
            ))
            NotificationService.notify(
                design.tailor, f'New order: {design.name}',
                f'You have a new order for {it.quantity} × "{design.name}". '
                'You can ship it once the customer pays.',
                'design_order', orders[-1].id)
        if not orders:
            raise ValidationError('None of the items in your cart are available any more.')
        CartItem.objects.filter(customer=customer).delete()
        return orders, skipped

    # ----- design order lifecycle -----
    @staticmethod
    def _locked_order(order_id, **filters):
        o = DesignOrder.objects.select_for_update().filter(id=order_id, **filters).first()
        if not o:
            raise NotFound('Order not found.')
        return o

    @classmethod
    @transaction.atomic
    def customer_cancel(cls, customer, order_id):
        o = cls._locked_order(order_id, customer=customer)
        if o.status != DesignOrderStatus.PAYMENT_PENDING:
            raise ValidationError('Only unpaid orders can be cancelled.')
        o.status = DesignOrderStatus.CANCELLED
        o.save(update_fields=['status', 'updated_at'])
        return o

    @classmethod
    @transaction.atomic
    def tailor_ship(cls, tailor, order_id, provider='', tracking=''):
        o = cls._locked_order(order_id, design__tailor=tailor)
        if o.status != DesignOrderStatus.PAID:
            raise ValidationError('Only paid orders can be shipped.')
        o.status = DesignOrderStatus.SHIPPED
        o.shipping_provider = (provider or '').strip()[:100]
        o.tracking_number = (tracking or '').strip()[:100]
        o.save(update_fields=['status', 'shipping_provider', 'tracking_number', 'updated_at'])
        extra = f' Courier: {o.shipping_provider}, tracking no. {o.tracking_number}.' if o.tracking_number else ''
        NotificationService.notify(
            o.customer, f'Order shipped: {o.design.name}',
            f'Your order for "{o.design.name}" has been shipped.{extra}', 'design_order', o.id)
        return o

    @classmethod
    @transaction.atomic
    def cancel_by_staff(cls, actor, order_id, reason, as_tailor=False):
        """Tailor (own order) or admin cancels an order with a reason; paid money is refunded."""
        from apps.payments.services import PaymentService
        o = cls._locked_order(order_id, **({'design__tailor': actor} if as_tailor else {}))
        if o.status not in (DesignOrderStatus.PAYMENT_PENDING, DesignOrderStatus.PAID):
            raise ValidationError('Only unpaid or paid (not yet shipped) orders can be cancelled.')
        if not (reason or '').strip():
            raise ValidationError({'reason': 'A reason is required.'})
        o.status = DesignOrderStatus.CANCELLED
        o.save(update_fields=['status', 'updated_at'])
        PaymentService.refund(design_order=o)
        who = 'the seller' if as_tailor else 'StitchVerse admin'
        NotificationService.notify(
            o.customer, f'Order cancelled: {o.design.name}',
            f'Your order for "{o.design.name}" was cancelled by {who}. Reason: {reason}. Any payment is refunded.',
            'design_order', o.id)
        if not as_tailor:
            NotificationService.notify(
                o.design.tailor, f'Order cancelled: {o.design.name}',
                f'Admin cancelled an order for "{o.design.name}". Reason: {reason}.', 'design_order', o.id)
        return o

    @classmethod
    @transaction.atomic
    def customer_confirm_delivery(cls, customer, order_id):
        from apps.payments.services import PaymentService
        o = cls._locked_order(order_id, customer=customer)
        if o.status != DesignOrderStatus.SHIPPED:
            raise ValidationError('This order has not been shipped yet.')
        o.status = DesignOrderStatus.DELIVERED
        o.save(update_fields=['status', 'updated_at'])
        PaymentService.settle_on_delivery(design_order=o)
        NotificationService.notify(
            o.design.tailor, f'Delivered: {o.design.name}',
            'The customer confirmed delivery. Payment has been released.', 'design_order', o.id)
        return o
