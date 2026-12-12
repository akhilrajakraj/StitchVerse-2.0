from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Notification


def _row(n):
    return {'id': str(n.id), 'title': n.title, 'body': n.body, 'is_read': n.is_read,
            'type': n.related_object_type, 'object_id': n.related_object_id,
            'created_at': n.created_at}


class NotificationListAPIView(APIView):
    """Latest 30 in-app notifications + unread count for the logged-in user."""

    def get(self, request):
        base = Notification.objects.filter(recipient=request.user, channel='in_app')
        return Response({
            'success': True,
            'unread_count': base.filter(is_read=False).count(),
            'notifications': [_row(n) for n in base.order_by('-created_at')[:30]],
        })


class NotificationReadAPIView(APIView):
    """POST {id} marks one read; POST {} marks all read."""

    def post(self, request):
        qs = Notification.objects.filter(recipient=request.user, is_read=False)
        if request.data.get('id'):
            qs = qs.filter(id=request.data['id'])
        qs.update(is_read=True, read_at=timezone.now())
        return Response({'success': True})
