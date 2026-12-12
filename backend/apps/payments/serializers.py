from rest_framework import serializers

from .models import Payment


class PaymentSerializer(serializers.ModelSerializer):
    request_id = serializers.SerializerMethodField()
    request_name = serializers.SerializerMethodField()
    order_kind = serializers.SerializerMethodField()
    customer_name = serializers.SerializerMethodField()
    tailor_name = serializers.SerializerMethodField()
    receipt_no = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = [
            'id', 'receipt_no', 'request_id', 'request_name', 'order_kind', 'customer_name', 'tailor_name',
            'amount', 'currency', 'payment_mode', 'status', 'escrow_status',
            'card_holder', 'card_last4', 'gateway_payment_id', 'paid_at', 'created_at',
        ]

    def get_request_id(self, obj):
        return str(obj.stitch_request_id or obj.design_order_id or '')

    def get_order_kind(self, obj):
        return 'design_order' if obj.design_order_id else 'stitch_request'

    def get_request_name(self, obj):
        if obj.design_order_id:
            return f'{obj.design_order.design.name} × {obj.design_order.quantity}'
        return obj.stitch_request.name if obj.stitch_request else ''

    def get_receipt_no(self, obj):
        return f'SV-{str(obj.id).split("-")[0].upper()}'

    def get_customer_name(self, obj):
        p = getattr(obj.payer, 'customer_profile', None)
        return p.full_name if p else obj.payer.email

    def get_tailor_name(self, obj):
        t = obj.design_order.design.tailor if obj.design_order_id else (
            obj.stitch_request.tailor if obj.stitch_request else None)
        if t:
            p = getattr(t, 'tailor_profile', None)
            return p.full_name if p else t.email
        return ''


class PayRequestSerializer(serializers.Serializer):
    stitch_request = serializers.UUIDField(required=False)
    design_order = serializers.UUIDField(required=False)
    mode = serializers.ChoiceField(choices=['card', 'cod'])
    card_number = serializers.CharField(required=False, allow_blank=True, write_only=True)
    card_holder = serializers.CharField(required=False, allow_blank=True, write_only=True)
    expiry = serializers.CharField(required=False, allow_blank=True, write_only=True)
    cvv = serializers.CharField(required=False, allow_blank=True, write_only=True)

    def validate(self, data):
        if bool(data.get('stitch_request')) == bool(data.get('design_order')):
            raise serializers.ValidationError('Provide either a stitch request or a design order.')
        return data
