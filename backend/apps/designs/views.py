from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated

from .serializers import (
    CreateDesignSerializer,
    DesignCategorySerializer,
    DesignSerializer,
)

from .models import (
    Design,
    DesignCategory,
)

from .services import (
    DesignServices,
)

from .selectors import(
    DesignSelectors,
)
class CreateDesignAPIView(APIView):
    
    """
    API for tailor uploading design.
    """
    def post(self, request):
        
        serializer = CreateDesignSerializer(
            data = request.data
        )
        
        serializer.is_valid(
            raise_exception=True
        )
        
        design = DesignServices.create_design(
            tailor=request.user,
            category=serializer.validated_data['category'],
            name=serializer.validated_data['name'],
            description=serializer.validated_data['description'],
            price=serializer.validated_data['price']
        )
        
        images = request.FILES.getlist('images')
        if images:
            DesignServices.upload_design_images(
                design=design,
                images=images
            )
        
        return Response(
            {
                'success':True,
                'message': 'Design Uploaded Successfully.',
                'design_id': design.id,
            },
            status=status.HTTP_201_CREATED
        )
        
class DesignCategoryListAPIView(APIView):
    """
    API endpoint for public retrieval of the dynamic design categories taxonomy tree.
    """
    permission_classes = [AllowAny] # 🔓 No authentication required for reading categories

    def get(self, request):
        # Fetch root categories (categories without a parent) to handle nested trees,
        # or grab all categories directly. Let's pull all seeded entries:
        categories = DesignCategory.objects.all()
        
        # Serialize database entries into standard clean JSON formats
        serializer = DesignCategorySerializer(categories, many=True)
        
        return Response(serializer.data, status=status.HTTP_200_OK)

class TailorDesignListAPIView(APIView):
    
    """
    API Endpoint for retreiving respective tailors portfolio.
    """
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        
        designs = DesignSelectors.get_tailor_designs(
            tailor=request.user
        )
        
        serializer = DesignSerializer(
            designs,
            many=True
        )
        
        return Response(
            {
                'success':True,
                'data':serializer.data
            },
            status=status.HTTP_200_OK
        )
        
class TailorDesignDetailAPIView(APIView):
    
    """
    API endpoint of retreiving specific design details.
    """
    def _own(self, request, design_id):
        design = DesignSelectors.get_design_by_id(design_id)
        if not design or design.tailor != request.user:
            return None
        return design

    def get(self, request, design_id):
        design = self._own(request, design_id)
        if not design:
            return Response({'detail': 'Design not found or unauthorized'}, status=status.HTTP_404_NOT_FOUND)
        return Response({'success': True, 'data': DesignSerializer(design, context={'request': request}).data})

    def patch(self, request, design_id):
        """Edit name/description/price/category; optional new images replace the old ones."""
        design = self._own(request, design_id)
        if not design:
            return Response({'detail': 'Design not found or unauthorized'}, status=status.HTTP_404_NOT_FOUND)
        serializer = CreateDesignSerializer(design, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        new_images = request.FILES.getlist('images')
        if new_images:
            design.images.all().delete()
            DesignServices.upload_design_images(design, new_images)
        return Response({'success': True, 'message': 'Design updated successfully.',
                         'data': DesignSerializer(design, context={'request': request}).data})

    def delete(self, request, design_id):
        
        design = DesignSelectors.get_design_by_id(
            design_id
        )
        
        if not design or design.tailor != request.user:
            
            return Response(
                {
                    'detail':'Design not found or unauthorized'
                },
                status=status.HTTP_404_NOT_FOUND
            )
        
        DesignServices.delete_design(design)
        
        return Response(
            {
                'success':True,
                'message':'Design deleted successfully.'
            }
        )
    
    
    
    

# ──────────────────────────────────────────────
# CUSTOMER BROWSING
# ──────────────────────────────────────────────
from django.core.exceptions import ValidationError as DjangoValidationError

from apps.accounts.permissions import IsCustomer
from apps.orders.models import CartItem, WishlistItem
from .selectors import DesignBrowseSelectors
from .serializers import BrowseDesignSerializer


def _shop_context(request):
    return {
        'request': request,
        'wishlist_ids': set(WishlistItem.objects.filter(customer=request.user).values_list('design_id', flat=True)),
        'cart_ids': set(CartItem.objects.filter(customer=request.user).values_list('design_id', flat=True)),
    }


class BrowseDesignsAPIView(APIView):
    """GET ?q=&category=&tailor=&min_price=&max_price=&sort=price_asc|price_desc|oldest"""
    permission_classes = [IsCustomer]

    def get(self, request):
        p = request.query_params
        try:
            qs = DesignBrowseSelectors.search(
                p.get('q'), p.get('category') or None, p.get('tailor') or None,
                p.get('min_price'), p.get('max_price'), p.get('sort'))
            data = BrowseDesignSerializer(qs[:200], many=True, context=_shop_context(request)).data
        except DjangoValidationError:
            return Response({'success': False, 'message': 'Invalid filter value.'},
                            status=status.HTTP_400_BAD_REQUEST)
        return Response({'success': True, 'designs': data})


class BrowseDesignDetailAPIView(APIView):
    permission_classes = [IsCustomer]

    def get(self, request, design_id):
        d = DesignBrowseSelectors.catalogue().filter(id=design_id).first()
        if not d:
            return Response({'success': False, 'message': 'Design not found.'},
                            status=status.HTTP_404_NOT_FOUND)
        return Response({'success': True,
                         'design': BrowseDesignSerializer(d, context=_shop_context(request)).data})
