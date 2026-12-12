from .models import (
    Design,
)

class DesignSelectors:
    
    @staticmethod
    def get_all_designs():
        
        return Design.objects.all()
    
    @staticmethod
    def get_design_by_id(
        design_id
    ):
        
        return Design.objects.filter(
            id=design_id
        ).first()
        
    @staticmethod
    def get_tailor_designs(
        tailor
    ):
        return Design.objects.filter(
            tailor=tailor
        )
    
    @staticmethod
    def get_active_designs(
        is_active=True
    ):
        
        return Design.objects.filter(
            is_active=True
        )
    
    @staticmethod
    def get_design_by_slugs(
        slug
    ):
        
        return Design.objects.filter(
            slug=slug
        ).first()


    
    

class DesignBrowseSelectors:
    """Public catalogue: active designs from approved tailors only."""

    @staticmethod
    def catalogue():
        from apps.tailors.models import TailorApprovalStatus
        return Design.objects.filter(
            is_active=True,
            tailor__tailor_profile__approval_status=TailorApprovalStatus.APPROVED,
        ).select_related(
            'category', 'tailor', 'tailor__tailor_profile', 'tailor__tailor_profile__address',
        ).prefetch_related('images')

    @classmethod
    def search(cls, q=None, category=None, tailor=None, min_price=None, max_price=None, sort=None):
        from django.db.models import Q
        qs = cls.catalogue()
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(description__icontains=q)
                           | Q(tailor__tailor_profile__full_name__icontains=q))
        if category:
            qs = qs.filter(Q(category_id=category) | Q(category__parent_id=category))
        if tailor:
            qs = qs.filter(tailor_id=tailor)
        try:
            if min_price not in (None, ''):
                qs = qs.filter(price__gte=min_price)
            if max_price not in (None, ''):
                qs = qs.filter(price__lte=max_price)
        except (ValueError, ArithmeticError):
            pass
        order = {'price_asc': 'price', 'price_desc': '-price', 'oldest': 'created_at'}.get(sort, '-created_at')
        return qs.order_by(order)
