from django.db.models import Count, Avg
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsCustomer, IsTailor, IsAdminOrStaff
from apps.accounts.models import CustomUser, UserRole

from .models import Review
from .serializers import ReviewSerializer
from .services import ReviewService


def _qs():
    return Review.objects.select_related(
        'reviewer', 'reviewer__customer_profile', 'tailor', 'tailor__tailor_profile',
        'stitch_request', 'design_order', 'design_order__design').order_by('-created_at')


def _summary(qs):
    agg = qs.aggregate(avg=Avg('rating'), n=Count('id'))
    dist = {str(i): 0 for i in range(1, 6)}
    for r in qs.values('rating').annotate(n=Count('id')):
        dist[str(r['rating'])] = r['n']
    return {'average': round(agg['avg'] or 0, 2), 'count': agg['n'], 'distribution': dist}


class CreateReviewAPIView(APIView):
    permission_classes = [IsCustomer]

    def post(self, request):
        d = request.data
        review = ReviewService.create(
            request.user, d.get('rating'), d.get('comment'),
            stitch_request_id=d.get('stitch_request') or None,
            design_order_id=d.get('design_order') or None)
        return Response({'success': True, 'message': 'Thanks for your feedback!',
                         'review': ReviewSerializer(_qs().get(pk=review.pk)).data},
                        status=status.HTTP_201_CREATED)


class MyReviewsAPIView(APIView):
    permission_classes = [IsCustomer]

    def get(self, request):
        qs = _qs().filter(reviewer=request.user)
        return Response({'success': True, 'reviews': ReviewSerializer(qs, many=True).data})


class TailorReviewsAPIView(APIView):
    """Visible reviews for one tailor. `/tailor/me/` for the logged-in tailor."""

    def get(self, request, tailor_id=None):
        if tailor_id is None:
            if request.user.role != UserRole.TAILOR:
                return Response({'success': False, 'message': 'Tailors only.'}, status=status.HTTP_403_FORBIDDEN)
            tailor = request.user
        else:
            tailor = CustomUser.objects.filter(id=tailor_id, role=UserRole.TAILOR).first()
            if not tailor:
                return Response({'success': False, 'message': 'Tailor not found.'}, status=status.HTTP_404_NOT_FOUND)
        qs = _qs().filter(tailor=tailor, is_visible=True)
        return Response({'success': True, 'summary': _summary(qs),
                         'reviews': ReviewSerializer(qs, many=True).data})


class AdminReviewListAPIView(APIView):
    permission_classes = [IsAdminOrStaff]

    def get(self, request):
        qs = _qs()
        if request.query_params.get('rating'):
            qs = qs.filter(rating=request.query_params['rating'])
        return Response({'success': True, 'reviews': ReviewSerializer(qs, many=True).data})


class AdminReviewVisibilityAPIView(APIView):
    permission_classes = [IsAdminOrStaff]

    def post(self, request, review_id):
        r = ReviewService.set_visibility(review_id, request.data.get('visible'))
        return Response({'success': True, 'message': 'Review shown.' if r.is_visible else 'Review hidden.'})
