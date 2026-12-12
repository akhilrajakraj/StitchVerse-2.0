from decimal import Decimal

from django.db import transaction
from django.db.models import Avg
from rest_framework.exceptions import ValidationError, NotFound

from apps.notifications.services import NotificationService
from apps.orders.models import StitchRequest, DesignOrder, OrderStatus, DesignOrderStatus
from apps.tailors.models import TailorProfile

from .models import Review, FeedbackType


class ReviewService:

    @staticmethod
    def recompute_rating(tailor_user):
        avg = Review.objects.filter(tailor=tailor_user, is_visible=True).aggregate(a=Avg('rating'))['a']
        TailorProfile.objects.filter(user=tailor_user).update(
            average_rating=Decimal(str(round(avg, 2))) if avg else Decimal('0.00'))

    @classmethod
    @transaction.atomic
    def create(cls, customer, rating, comment, stitch_request_id=None, design_order_id=None):
        try:
            rating = int(rating)
        except (TypeError, ValueError):
            raise ValidationError({'rating': 'Choose a rating from 1 to 5.'})
        if not 1 <= rating <= 5:
            raise ValidationError({'rating': 'Choose a rating from 1 to 5.'})
        comment = (comment or '').strip()
        if len(comment) < 5:
            raise ValidationError({'comment': 'Please write a few words of feedback.'})
        if bool(stitch_request_id) == bool(design_order_id):
            raise ValidationError('Review either a stitch request or a design order.')

        if stitch_request_id:
            obj = StitchRequest.objects.filter(id=stitch_request_id, customer=customer).first()
            delivered = obj and obj.status == OrderStatus.DELIVERED
            tailor, kind = (obj.tailor if obj else None), FeedbackType.STITCH_REQUEST
            link = {'stitch_request': obj}
        else:
            obj = DesignOrder.objects.select_related('design__tailor').filter(
                id=design_order_id, customer=customer).first()
            delivered = obj and obj.status == DesignOrderStatus.DELIVERED
            tailor, kind = (obj.design.tailor if obj else None), FeedbackType.DESIGN_PURCHASE
            link = {'design_order': obj}

        if not obj:
            raise NotFound('Order not found.')
        if not delivered or not tailor:
            raise ValidationError('You can review an order once it has been delivered.')
        if Review.objects.filter(**link).exists():
            raise ValidationError('You have already reviewed this order.')

        review = Review.objects.create(
            reviewer=customer, tailor=tailor, feedback_type=kind,
            rating=rating, comment=comment, **link)
        cls.recompute_rating(tailor)
        NotificationService.notify(
            tailor, 'New review received', f'You received a {rating}★ review: "{comment[:120]}"',
            'review', review.id)
        return review

    @classmethod
    @transaction.atomic
    def set_visibility(cls, review_id, visible):
        review = Review.objects.select_related('tailor').filter(id=review_id).first()
        if not review:
            raise NotFound('Review not found.')
        review.is_visible = bool(visible)
        review.save(update_fields=['is_visible'])
        cls.recompute_rating(review.tailor)
        return review
