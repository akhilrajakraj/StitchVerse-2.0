from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from apps.accounts.permissions import IsTailor, IsCustomer
from .serializers import (
    TailorStitchRequestSerializer,
    CreateStitchRequestSerializer,
    GarmentCategorySerializer,
    StitchRequestDetailSerializer,
)
from .services import (
    StitchRequestServices,
    StitchWorkflowServices,
)

from .selectors import (
    StitchRequestSelectors,
    TailorRequestSelectors,
)

class GarmentCategoryListAPIView(APIView):

    """
    API to list all garment categories.
    """

    def get(self, request):

        categories = StitchRequestServices.list_garment_categories()

        serializer = GarmentCategorySerializer(
            categories,
            many=True
        )

        return Response(
            {
                'success': True,
                'categories': serializer.data,
            },
            status=status.HTTP_200_OK
        )

class CreateStitchRequestAPIView(APIView):
    
    """
    API for customers to create stitch requests.
    """
    
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        
        serializer = CreateStitchRequestSerializer(
            data=request.data
        )
        
        if not serializer.is_valid():
            print("Validation Failed", serializer.errors)
        
        serializer.is_valid(
            raise_exception=True
        )
        
        stitch_request = StitchRequestServices.create_stitch_request(
            customer=request.user,
            tailor=serializer.validated_data.get('tailor'),
            name=serializer.validated_data['name'],
            garment_type=serializer.validated_data['garment_type'],
            fabric=serializer.validated_data['fabric'],
            color=serializer.validated_data.get('color', ''),
            pattern=serializer.validated_data.get('pattern', ''),
            design_details=serializer.validated_data.get('design_details', {}),
            instructions=serializer.validated_data.get('instructions', ''),
            measurement=serializer.validated_data.get('measurement')
            or request.user.measurements.order_by('-updated_at').first(),
            reference_design=serializer.validated_data.get('reference_design'),
            expected_date=serializer.validated_data.get('expected_date'),
            uploaded_images=request.FILES.getlist('uploaded_images'),
            priority=serializer.validated_data.get('priority', 'standard'),
        )
        
        return Response(
            {
                'success': True,
                'message': 'Stitch request created successfully.',
                'stitch_request_id': stitch_request.id,
            },
            status=status.HTTP_201_CREATED
        )

class CustomerStitchRequestDetailAPIView(APIView):
    
    """
    API for customers to view details of their stitch requests.
    """
    
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        
        stitch_request = StitchRequestSelectors.get_stitch_requests_by_customer(
            customer=request.user
        )
        
        if not stitch_request:
            return Response(
                {
                    'success': False,
                    'message': 'Stitch request not found or access denied.',
                },
                status=status.HTTP_404_NOT_FOUND
            )
        
        serializer = StitchRequestDetailSerializer(
            stitch_request,
            many=True,
            context={'request': request}
        )
        
        return Response(
            {
                'success': True,
                'stitch_requests': serializer.data,
            },
            status=status.HTTP_200_OK
        )
        
class DetailedStitchRequestAPIView(APIView):
    
    """
    API for customers to view details of a specific stitch request.
    """
    
    permission_classes = [IsAuthenticated]
    
    def get(self, request, stitch_request_id):
        
        stitch_request = StitchRequestSelectors.get_stitch_request_by_id(
            stitch_request_id=stitch_request_id
        )
        
        if not stitch_request or stitch_request.customer != request.user:
            return Response(
                {
                    'success': False,
                    'message': 'Stitch request not found or access denied.',
                },
                status=status.HTTP_404_NOT_FOUND
            )
        
        serializer = StitchRequestDetailSerializer(
            stitch_request,
            context={'request': request}
        )
        
        return Response(
            {
                'success': True,
                'stitch_request': serializer.data,
            },
            status=status.HTTP_200_OK
        )
    


# ──────────────────────────────────────────────
# TAILOR WORKFLOW
# ──────────────────────────────────────────────

def _ok(message, **extra):
    return Response({'success': True, 'message': message, **extra})


class TailorRequestListAPIView(APIView):
    """Tailor inbox. ?scope=personal|general|all  &status=pending|accepted|..."""
    permission_classes = [IsTailor]

    def get(self, request):
        scope = request.query_params.get('scope', 'all')
        status_filter = request.query_params.get('status') or None
        qs = TailorRequestSelectors.list_for_tailor(request.user, scope, status_filter)
        return Response({
            'success': True,
            'stitch_requests': TailorStitchRequestSerializer(
                qs, many=True, context={'request': request}).data,
        })


class TailorRequestStatsAPIView(APIView):
    permission_classes = [IsTailor]

    def get(self, request):
        return Response({'success': True, 'counts': TailorRequestSelectors.counts_for_tailor(request.user)})


class TailorRequestDetailAPIView(APIView):
    permission_classes = [IsTailor]

    def get(self, request, stitch_request_id):
        sr = TailorRequestSelectors.get_visible_to_tailor(request.user, stitch_request_id)
        if not sr:
            return Response({'success': False, 'message': 'Stitch request not found.'},
                            status=status.HTTP_404_NOT_FOUND)
        return Response({
            'success': True,
            'stitch_request': TailorStitchRequestSerializer(sr, context={'request': request}).data,
        })


class TailorAcceptRequestAPIView(APIView):
    permission_classes = [IsTailor]

    def post(self, request, stitch_request_id):
        StitchWorkflowServices.tailor_accept(
            request.user, stitch_request_id,
            price=request.data.get('price'), note=request.data.get('note', ''),
        )
        return _ok('Request accepted. The customer has been asked to pay.')


class TailorRejectRequestAPIView(APIView):
    permission_classes = [IsTailor]

    def post(self, request, stitch_request_id):
        StitchWorkflowServices.tailor_reject(
            request.user, stitch_request_id, request.data.get('reason', ''))
        return _ok('Request rejected.')


class TailorAdvanceRequestAPIView(APIView):
    """Mark a paid request as stitching, or a stitching/paid request as shipped."""
    permission_classes = [IsTailor]

    def post(self, request, stitch_request_id):
        StitchWorkflowServices.tailor_advance(
            request.user, stitch_request_id,
            request.data.get('status', ''), request.data.get('note', ''),
            request.data.get('shipping_provider', ''), request.data.get('tracking_number', ''))
        return _ok('Status updated.')


# ──────────────────────────────────────────────
# CUSTOMER ACTIONS
# ──────────────────────────────────────────────

class CustomerCancelRequestAPIView(APIView):
    permission_classes = [IsCustomer]

    def post(self, request, stitch_request_id):
        StitchWorkflowServices.customer_cancel(
            request.user, stitch_request_id, request.data.get('reason', ''))
        return _ok('Request cancelled.')


class CustomerConfirmDeliveryAPIView(APIView):
    permission_classes = [IsCustomer]

    def post(self, request, stitch_request_id):
        StitchWorkflowServices.customer_confirm_delivery(request.user, stitch_request_id)
        return _ok('Delivery confirmed. Thank you!')


class RequestMessageAPIView(APIView):
    """
    Send a free-text message (in-app + email) about a stitch request.
    Tailor of the request -> its customer; admin -> customer or tailor (PHP: send_admin_email /
    "Send Email to Customer" modal).
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, stitch_request_id):
        from django.shortcuts import get_object_or_404
        from apps.notifications.services import NotificationService
        from .models import StitchRequest

        sr = get_object_or_404(StitchRequest, id=stitch_request_id)
        subject = (request.data.get('subject') or '').strip()[:150]
        message = (request.data.get('message') or '').strip()
        if not subject or not message:
            return Response({'success': False, 'message': 'Subject and message are required.'},
                            status=status.HTTP_400_BAD_REQUEST)

        user = request.user
        if user.role == 'admin':
            target = sr.tailor if request.data.get('to') == 'tailor' else sr.customer
        elif user.role == 'tailor' and sr.tailor_id == user.id:
            target = sr.customer
        else:
            return Response({'success': False, 'message': 'Not allowed.'}, status=status.HTTP_403_FORBIDDEN)
        if target is None:
            return Response({'success': False, 'message': 'This request has no tailor yet.'},
                            status=status.HTTP_400_BAD_REQUEST)

        sender = 'StitchVerse Admin' if user.role == 'admin' else (getattr(user, 'full_name', '') or 'Your tailor')
        NotificationService.notify(target, subject, f'{message}\n\n— {sender}', 'stitch_request', sr.id)
        return Response({'success': True, 'message': 'Message sent.'})


class TailorCancelRequestAPIView(APIView):
    """Tailor withdraws a quoted request that the customer has not paid for."""
    permission_classes = [IsTailor]

    def post(self, request, stitch_request_id):
        StitchWorkflowServices.cancel_by_staff(request.user, stitch_request_id, request.data.get('reason', ''), as_tailor=True)
        return _ok('Request removed.')


class AdminCancelRequestAPIView(APIView):
    from apps.accounts.permissions import IsAdminOrStaff as _P
    permission_classes = [_P]

    def post(self, request, stitch_request_id):
        StitchWorkflowServices.cancel_by_staff(request.user, stitch_request_id, request.data.get('reason', ''))
        return _ok('Request cancelled and parties notified.')
