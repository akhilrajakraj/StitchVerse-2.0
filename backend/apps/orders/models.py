import uuid
from django.db import models

from apps.accounts.models import (
    CustomUser,
    Measurement,
    Address
)

from apps.designs.models import Design

# Create your models here.

class OrderStatus(models.TextChoices):
    PENDING             = 'pending',             'Pending'
    ACCEPTED            = 'accepted',            'Accepted (Payment Pending)'
    REJECTED            = 'rejected',            'Rejected'
    PAID                = 'paid',                'Paid'
    SHIPPED             = 'shipped',             'Shipped'
    STITCHING           = 'stitching',           'Stitching'
    QUALITY_CHECK       = 'quality_check',       'Quality Check'
    READY_FOR_DELIVERY  = 'ready_for_delivery',  'Ready for Delivery'
    OUT_FOR_DELIVERY    = 'out_for_delivery',     'Out for Delivery'
    DELIVERED           = 'delivered',           'Delivered'
    CANCELLED           = 'cancelled',           'Cancelled'

class DesignOrderStatus(models.TextChoices):
    PAYMENT_PENDING = 'payment_pending', 'Payment Pending'
    PAID            = 'paid',            'Paid'
    SHIPPED         = 'shipped',         'Shipped'
    DELIVERED       = 'delivered',       'Delivered'
    CANCELLED       = 'cancelled',       'Cancelled'
    

# ──────────────────────────────────────────────
# THE OUTFIT CONFIGURATION (New Model)
# ──────────────────────────────────────────────
class GarmentCategory(models.Model):
    """
    Stores the configuration for each outfit type, including the 
    specific measurements required when a customer selects it.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100)        # e.g., "Anarkali Suit"
    department = models.CharField(max_length=50)   # e.g., "Women's Wear"
    
    # This JSON array tells the frontend exactly which input boxes to pop out!
    # Example: ["height", "shoulder", "chest", "bust", "waist", "hip"]
    required_measurements = models.JSONField(default=list)
    
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'garment_categories'
        verbose_name_plural = 'Garment Categories'

    def __str__(self):
        return f"{self.department} - {self.name}"

# ──────────────────────────────────────────────
# STITCH REQUESTS — Custom tailoring orders (orders app)
# ──────────────────────────────────────────────

class StitchRequest(models.Model):
    """
    Customer's custom stitching order. Replaces legacy `stitchreq` table.
    Fully normalised: measurements referenced by FK, not embedded text.
    """
    id               = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    customer         = models.ForeignKey(CustomUser, on_delete=models.CASCADE,
                                         related_name='stitch_requests')
    tailor           = models.ForeignKey(CustomUser, on_delete=models.SET_NULL,
                                         null=True, blank=True, related_name='received_requests')
    name             = models.CharField(max_length=255)           # garment name / title
    garment_type     = models.ForeignKey(GarmentCategory, on_delete=models.PROTECT, related_name='stitch_requests')
    fabric           = models.CharField(max_length=100)
    color            = models.CharField(max_length=80, blank=True)
    pattern          = models.CharField(max_length=80, blank=True)
    design_details   = models.JSONField(default=dict, blank=True)  # Additional design instructions or preferences
    instructions     = models.TextField(blank=True)
    measurement      = models.ForeignKey(Measurement, on_delete=models.SET_NULL, null=True, blank=True)
    reference_design = models.ForeignKey(Design, on_delete=models.SET_NULL, null=True, blank=True)
    expected_date    = models.DateField(null=True, blank=True)
    quoted_price     = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    shipping_provider = models.CharField(max_length=100, blank=True)
    tracking_number  = models.CharField(max_length=100, blank=True)
    priority         = models.CharField(max_length=20, choices=[('standard', 'Standard'), ('expedited', 'Expedited')],
                                        default='standard')
    status           = models.CharField(max_length=30, choices=OrderStatus.choices,
                                        default=OrderStatus.PENDING, db_index=True)
    submitted_at     = models.DateTimeField(auto_now_add=True)
    updated_at       = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'stitch_requests'
        indexes  = [
            models.Index(fields=['customer', 'status']),
            models.Index(fields=['tailor', 'status']),
        ]

    def __str__(self):
        return f'#{self.id} – {self.name} ({self.status})'


class StitchRequestImage(models.Model):
    id              = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    stitch_request  = models.ForeignKey(StitchRequest, on_delete=models.CASCADE, related_name='images')
    image           = models.ImageField(upload_to='stitch_requests/')
    uploaded_at     = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'stitch_request_images'


class OrderStatusLog(models.Model):
    """
    Immutable audit trail of every status transition on a stitch request.
    """
    id              = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    stitch_request  = models.ForeignKey(StitchRequest, on_delete=models.CASCADE,
                                         related_name='status_logs')
    from_status     = models.CharField(max_length=30, choices=OrderStatus.choices, blank=True)
    to_status       = models.CharField(max_length=30, choices=OrderStatus.choices)
    changed_by      = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True)
    note            = models.TextField(blank=True)
    changed_at      = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'order_status_logs'
        ordering = ['changed_at']


# ──────────────────────────────────────────────
# DESIGN ORDERS — Purchase of a tailor's design (orders app)
# ──────────────────────────────────────────────

class DesignOrder(models.Model):
    """
    Replaces legacy `orderdesign` table.
    A customer buys a ready design from a tailor's portfolio.
    """
    id           = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    customer     = models.ForeignKey(CustomUser, on_delete=models.CASCADE,
                                      related_name='design_orders')
    design       = models.ForeignKey(Design, on_delete=models.PROTECT, related_name='orders')
    quantity     = models.PositiveSmallIntegerField(default=1)
    unit_price   = models.DecimalField(max_digits=10, decimal_places=2)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    status       = models.CharField(max_length=20, choices=DesignOrderStatus.choices,
                                     default=DesignOrderStatus.PAYMENT_PENDING, db_index=True)
    delivery_address = models.ForeignKey(Address, on_delete=models.SET_NULL, null=True)
    shipping_provider = models.CharField(max_length=100, blank=True)
    tracking_number   = models.CharField(max_length=100, blank=True)
    order_date   = models.DateField()
    ordered_at   = models.DateTimeField(auto_now_add=True)
    updated_at   = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'design_orders'
        indexes  = [models.Index(fields=['customer', 'status'])]

    def __str__(self):
        return f'DesignOrder #{self.id} – {self.status}'


# ──────────────────────────────────────────────
# CART & WISHLIST — ready-made design shopping (orders app)
# ──────────────────────────────────────────────

class CartItem(models.Model):
    """Replaces legacy `cart` table."""
    id        = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    customer  = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='cart_items')
    design    = models.ForeignKey(Design, on_delete=models.CASCADE, related_name='cart_items')
    quantity  = models.PositiveSmallIntegerField(default=1)
    added_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'cart_items'
        unique_together = ('customer', 'design')
        ordering = ['-added_at']


class WishlistItem(models.Model):
    id        = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    customer  = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='wishlist_items')
    design    = models.ForeignKey(Design, on_delete=models.CASCADE, related_name='wishlist_items')
    added_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'wishlist_items'
        unique_together = ('customer', 'design')
        ordering = ['-added_at']
