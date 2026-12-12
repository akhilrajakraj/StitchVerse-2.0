from rest_framework import serializers

from .models import Review


class ReviewSerializer(serializers.ModelSerializer):
    reviewer_name = serializers.SerializerMethodField()
    tailor_name = serializers.SerializerMethodField()
    item = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ['id', 'reviewer_name', 'tailor_name', 'feedback_type', 'item',
                  'rating', 'comment', 'is_visible', 'created_at']

    def get_reviewer_name(self, obj):
        p = getattr(obj.reviewer, 'customer_profile', None)
        return p.full_name if p else 'Customer'

    def get_tailor_name(self, obj):
        p = getattr(obj.tailor, 'tailor_profile', None)
        return p.full_name if p else obj.tailor.email

    def get_item(self, obj):
        if obj.stitch_request_id:
            return obj.stitch_request.name
        if obj.design_order_id:
            return obj.design_order.design.name
        return ''
