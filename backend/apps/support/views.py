from django.conf import settings
from django.core.mail import send_mail
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from apps.accounts.models import CustomUser, UserRole
from apps.accounts.permissions import IsAdminOrStaff
from apps.notifications.services import NotificationService

from .models import ContactMessage


class ContactThrottle(AnonRateThrottle):
    scope = 'contact'
    rate = '5/hour'


class ContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ['name', 'email', 'subject', 'message']

    def validate_message(self, v):
        if len(v.strip()) < 10:
            raise serializers.ValidationError('Please write at least 10 characters.')
        return v.strip()


class ContactAPIView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ContactThrottle]

    def post(self, request):
        s = ContactSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        msg = s.save()

        for admin in CustomUser.objects.filter(role=UserRole.ADMIN, is_active=True):
            NotificationService.notify(
                admin, f'Contact: {msg.subject}',
                f'From {msg.name} <{msg.email}>: {msg.message[:300]}', 'contact', msg.id, email=False)
            try:
                send_mail(f'[StitchVerse contact] {msg.subject}',
                          f'From: {msg.name} <{msg.email}>\n\n{msg.message}',
                          settings.DEFAULT_FROM_EMAIL, [admin.email])
            except Exception:  # noqa: BLE001
                pass
        try:  # acknowledgement to the sender
            send_mail('We received your message – StitchVerse',
                      f'Hi {msg.name},\n\nThanks for contacting StitchVerse. We will get back to you soon.\n\n— The StitchVerse Team',
                      settings.DEFAULT_FROM_EMAIL, [msg.email])
        except Exception:  # noqa: BLE001
            pass
        return Response({'success': True, 'message': 'Thanks! Your message has been sent.'},
                        status=status.HTTP_201_CREATED)


class AdminContactListAPIView(APIView):
    permission_classes = [IsAdminOrStaff]

    def get(self, request):
        rows = [{'id': str(m.id), 'name': m.name, 'email': m.email, 'subject': m.subject,
                 'message': m.message, 'is_handled': m.is_handled, 'created_at': m.created_at}
                for m in ContactMessage.objects.all()[:200]]
        return Response({'success': True, 'messages': rows})

    def post(self, request):
        ContactMessage.objects.filter(id=request.data.get('id')).update(
            is_handled=bool(request.data.get('handled', True)))
        return Response({'success': True, 'message': 'Updated.'})
