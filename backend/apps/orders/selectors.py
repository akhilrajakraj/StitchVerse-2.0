from .models import (
    StitchRequest,
    DesignOrder,
)

class StitchRequestSelectors:
    
    @staticmethod
    def get_stitch_request_by_id(
        stitch_request_id
    ):
        
        return StitchRequest.objects.filter(
            id=stitch_request_id
        ).first()
    
    @staticmethod
    def get_stitch_requests_by_customer(
        customer
    ):
        
        return StitchRequest.objects.filter(
            customer=customer
        )
    
    @staticmethod
    def get_stitch_requests_by_tailor(
        tailor
    ):
        
        return StitchRequest.objects.filter(
            tailor=tailor
        )
        
class DesignOrderSelectors:
    
    @staticmethod
    def get_design_order_by_id(
        design_order_id
    ):
        
        return DesignOrder.objects.filter(
            id=design_order_id
        ).first()
    
    @staticmethod
    def get_design_orders_by_customer(
        customer
    ):
        
        return DesignOrder.objects.filter(
            customer=customer
        )

class TailorRequestSelectors:
    """Queries for the tailor-side request inboxes."""

    @staticmethod
    def base_queryset():
        return StitchRequest.objects.select_related(
            'customer', 'customer__customer_profile', 'garment_type', 'measurement',
        ).prefetch_related('images', 'status_logs')

    @classmethod
    def list_for_tailor(cls, tailor, scope='all', status=None):
        """
        scope:
          personal – sent directly to this tailor
          general  – open pool (no tailor yet, still pending)
          all      – both
        """
        from django.db.models import Q

        personal = Q(tailor=tailor)
        general = Q(tailor__isnull=True, status='pending')

        if scope == 'personal':
            q = personal
        elif scope == 'general':
            q = general
        else:
            q = personal | general

        qs = cls.base_queryset().filter(q)
        if status:
            qs = qs.filter(status=status)
        return qs.order_by('-submitted_at')

    @classmethod
    def get_visible_to_tailor(cls, tailor, stitch_request_id):
        from django.db.models import Q
        return cls.base_queryset().filter(
            Q(tailor=tailor) | Q(tailor__isnull=True, status='pending'),
            id=stitch_request_id,
        ).first()

    @staticmethod
    def counts_for_tailor(tailor):
        from django.db.models import Count
        rows = (
            StitchRequest.objects.filter(tailor=tailor)
            .values('status').annotate(n=Count('id'))
        )
        counts = {r['status']: r['n'] for r in rows}
        counts['general_pool'] = StitchRequest.objects.filter(
            tailor__isnull=True, status='pending').count()
        return counts
