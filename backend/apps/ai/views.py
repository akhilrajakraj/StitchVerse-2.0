from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from . import services


class AIStatusAPIView(APIView):
    """Lets the frontend feature-flag AI UI without hard-coding it."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({'success': True, **services.status()})
