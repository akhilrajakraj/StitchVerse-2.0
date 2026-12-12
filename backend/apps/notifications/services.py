import logging

from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone

from .models import Notification, NotificationChannel

logger = logging.getLogger(__name__)


class NotificationService:
    """
    Creates an in-app notification and (optionally) emails the recipient.
    Email failures never break the business action that triggered them.
    """

    @staticmethod
    def notify(recipient, title, body, related_type='', related_id='', email=True):
        Notification.objects.create(
            recipient=recipient,
            channel=NotificationChannel.IN_APP,
            title=title,
            body=body,
            related_object_type=related_type,
            related_object_id=str(related_id or ''),
            sent_at=timezone.now(),
        )
        if email and recipient.email:
            try:
                send_mail(
                    subject=f'StitchVerse – {title}',
                    message=f'{body}\n\n— The StitchVerse Team',
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[recipient.email],
                    fail_silently=False,
                )
            except Exception:  # noqa: BLE001
                logger.exception('Failed to send email to %s', recipient.email)
