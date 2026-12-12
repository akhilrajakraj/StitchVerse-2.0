from rest_framework import serializers
import datetime

from .models import (
    GarmentCategory,
    StitchRequest,
    StitchRequestImage,
    DesignOrder,
    OrderStatusLog,
)
from apps.accounts.serializers import (
    UserSerializer,
)

class StitchRequestImageSerializer(serializers.ModelSerializer):

    """
    Serializer for stitch request images.
    """

    class Meta:

        model = StitchRequestImage

        fields = [
            'id',
            'image',
            'uploaded_at',
        ]

        read_only_fields = [
            'id',
            'uploaded_at',
        ]
        
class StitchRequestSerializer(serializers.ModelSerializer):

    """
    Serializer for stitch request.
    """

    images = StitchRequestImageSerializer(many=True, read_only=True)

    class Meta:

        model = StitchRequest

        fields = [
            'id',
            'customer',
            'tailor',
            'name',
            'description',
            'fabric',
            'color',
            'pattern',
            'design_details',
            'instructions',
            'measurement',
            'reference_design',
            'expected_date',
            'priority',
            'shipping_provider',
            'tracking_number',
            'quoted_price',
            'status',
            'submitted_at',
            'updated_at',
            'images',  # Nested images
        ]

        read_only_fields = [
            'id',
            'customer',  # Set from request.user in view
            'submitted_at',
            'updated_at',
        ]

class DesignOrderSerializer(serializers.ModelSerializer):

    """
    Serializer for design order.
    """

    class Meta:

        model = DesignOrder

        fields = [
            'id',
            'customer',
            'tailor',
            'design',
            'quoted_price',
            'status',
            'ordered_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'customer',  # Set from request.user in view
            'ordered_at',
            'updated_at',
        ]
    
class OrderStatusLogSerializer(serializers.ModelSerializer):

    """
    Serializer for order status log.
    """

    changed_by = UserSerializer(read_only=True)

    class Meta:

        model = OrderStatusLog

        fields = [
            'id',
            'stitch_request',
            'from_status',
            'to_status',
            'changed_by',
            'note',
            'changed_at',
        ]

        read_only_fields = [
            'id',
            'stitch_request',  # Set from context in view
            'changed_by',     # Set from request.user in view
            'changed_at',
        ]
        
class GarmentCategorySerializer(serializers.ModelSerializer):

    """
    Serializer for garment category.
    """

    class Meta:

        model = GarmentCategory

        fields = [
            'id',
            'name',
            'department',
            'required_measurements',
        ]

        read_only_fields = [
            'id',
        ]

class CreateStitchRequestSerializer(serializers.ModelSerializer):

    """
    Serializer for creating stitch request.
    """

    name = serializers.CharField(
        max_length=100,
        required=True,
    )
    
    garment_type = serializers.PrimaryKeyRelatedField(
        queryset=GarmentCategory.objects.all(),
    )
    
    fabric = serializers.CharField(
        max_length=100,
        required=True,
    )
    color = serializers.CharField(
        max_length=80,
        required=False,
        allow_blank=True,
    )
    pattern = serializers.CharField(
        max_length=80,
        required=False,
        allow_blank=True,
    )
    design_details = serializers.JSONField(
        required=False,
    )
    instructions = serializers.CharField(
        required=False,
        allow_blank=True,
    )
    expected_date = serializers.DateField(
        required=False,
    )
    quoted_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        required=False,
    )
    priority = serializers.ChoiceField(
        choices=['standard', 'expedited'],
        required=False,
    )
    
    class Meta:

        model = StitchRequest

        fields = [
            'id',
            'customer',
            'tailor',
            'name',
            'garment_type',
            'fabric',
            'color',
            'pattern',
            'design_details',
            'instructions',
            'measurement',
            'reference_design',
            'expected_date',
            'quoted_price',
            'priority',
            'shipping_provider',
            'tracking_number',
        ]
        read_only_fields = [
            'id',
            'customer',  # Set from request.user in view
            'measurement',  # Set from separate endpoint
            'shipping_provider',
            'tracking_number',
            'reference_design',  # Set from separate endpoint
        ]
    
    def validate(self, data):
        """
        Custom validation to ensure expected_date is in the future.
        """
        expected_date = data.get('expected_date')
        if expected_date and expected_date < datetime.date.today():
            raise serializers.ValidationError("Expected date must be in the future.")
        return data
    
    def validate_quoted_price(self, value):

        if value is not None and value < 0:

            raise serializers.ValidationError(
                'Quoted price cannot be negative.'
            )

        return value

class StitchRequestDetailSerializer(serializers.ModelSerializer):

    """
    Serializer for stitch request details.
    """

    images = StitchRequestImageSerializer(many=True, read_only=True)
    customer = UserSerializer(read_only=True)
    tailor = UserSerializer(read_only=True)
    garment_type = GarmentCategorySerializer(read_only=True)
    status_logs = serializers.SerializerMethodField()
    tailor_name = serializers.SerializerMethodField()
    payment_id = serializers.SerializerMethodField()
    has_review = serializers.SerializerMethodField()

    def get_has_review(self, obj):
        return obj.reviews.exists()

    def get_status_logs(self, obj):
        return [
            {
                'from_status': l.from_status,
                'to_status': l.to_status,
                'note': l.note,
                'changed_at': l.changed_at,
            }
            for l in obj.status_logs.all()
        ]

    def get_tailor_name(self, obj):
        p = getattr(obj.tailor, 'tailor_profile', None) if obj.tailor else None
        return p.full_name if p else ''

    def get_payment_id(self, obj):
        pay = obj.payments.order_by('-created_at').first()
        return str(pay.id) if pay else None

    class Meta:

        model = StitchRequest

        fields = [
            'id',
            'customer',
            'tailor',
            'tailor_name',
            'name',
            'garment_type',
            'fabric',
            'color',
            'pattern',
            'design_details',
            'instructions',
            'measurement',
            'reference_design',
            'expected_date',
            'priority',
            'shipping_provider',
            'tracking_number',
            'quoted_price',
            'status',
            'submitted_at',
            'updated_at',
            'images',  # Nested images
            'status_logs',
            'payment_id',
            'has_review',
        ]

        read_only_fields = [
            'id',
            'customer',  # Set from request.user in view
            'tailor',    # Set from view logic
            'submitted_at',
            'updated_at',
        ]




class TailorStitchRequestSerializer(StitchRequestDetailSerializer):
    """Tailor-facing view: adds customer contact info and the full measurement set."""

    customer_info = serializers.SerializerMethodField()
    measurements = serializers.SerializerMethodField()
    is_general_pool = serializers.SerializerMethodField()

    class Meta(StitchRequestDetailSerializer.Meta):
        fields = StitchRequestDetailSerializer.Meta.fields + [
            'customer_info', 'measurements', 'is_general_pool',
        ]

    def get_is_general_pool(self, obj):
        return obj.tailor_id is None

    def get_customer_info(self, obj):
        p = getattr(obj.customer, 'customer_profile', None)
        if not p:
            return {'name': obj.customer.email}
        # contact details are only revealed once the tailor owns the request
        owned = obj.tailor_id is not None
        return {
            'name': p.full_name,
            'phone': p.phone if owned else '',
            'city': p.address.city if p.address else '',
            'district': p.address.district if p.address else '',
        }

    def get_measurements(self, obj):
        m = obj.measurement
        if not m:
            return {}
        skip = {'id', 'customer', 'customer_id', 'created_at', 'updated_at', 'is_default', 'label'}
        out = {}
        for f in m._meta.fields:
            if f.name in skip or f.name.endswith('_id'):
                continue
            v = getattr(m, f.name)
            if v not in (None, ''):
                out[f.name] = str(v)
        return out
