from django.db import transaction
from rest_framework.exceptions import ValidationError, NotFound

from apps.accounts.models import CustomUser, UserRole, UserStatus
from apps.designs.models import Design
from apps.notifications.services import NotificationService
from apps.orders.models import StitchRequest, OrderStatus
from apps.tailors.models import TailorProfile, TailorApprovalStatus


class AdminTailorService:

    @staticmethod
    @transaction.atomic
    def act(profile_id, action, reason=''):
        profile = TailorProfile.objects.select_related('user').filter(id=profile_id).first()
        if not profile:
            raise NotFound('Tailor not found.')
        user = profile.user
        reason = (reason or '').strip()
        A = TailorApprovalStatus

        if action in ('approve', 'restore'):
            if profile.approval_status == A.APPROVED:
                raise ValidationError('Tailor is already approved.')
            profile.approval_status = A.APPROVED
            user.status, user.is_verified = UserStatus.ACTIVE, True
            title, body = ('Your tailor account is approved' if action == 'approve'
                           else 'Your tailor account is restored'), (
                'Welcome to StitchVerse! You can now log in, upload designs and receive requests.')
        elif action == 'reject':
            if profile.approval_status != A.PENDING:
                raise ValidationError('Only pending applications can be rejected.')
            if not reason:
                raise ValidationError({'reason': 'A reason is required.'})
            profile.approval_status = A.REJECTED
            title, body = 'Your tailor application was not approved', f'Reason: {reason}'
        elif action == 'remove':
            if profile.approval_status != A.APPROVED:
                raise ValidationError('Only approved tailors can be removed.')
            if not reason:
                raise ValidationError({'reason': 'A reason is required.'})
            profile.approval_status = A.REMOVED
            user.status = UserStatus.REMOVED
            Design.objects.filter(tailor=user).update(is_active=False)
            # return their unanswered requests to the general pool
            StitchRequest.objects.filter(tailor=user, status=OrderStatus.PENDING).update(tailor=None)
            title, body = 'Your tailor account was removed', f'Reason: {reason}'
        else:
            raise ValidationError({'action': 'Unknown action.'})

        profile.save()
        user.save()
        NotificationService.notify(user, title, body, 'tailor', profile.id)
        return profile


class AdminCustomerService:

    @staticmethod
    @transaction.atomic
    def act(user_id, action, reason=''):
        user = CustomUser.objects.filter(id=user_id, role=UserRole.CUSTOMER).first()
        if not user:
            raise NotFound('Customer not found.')
        reason = (reason or '').strip()
        if action == 'remove':
            if user.status == UserStatus.REMOVED:
                raise ValidationError('Customer is already removed.')
            if not reason:
                raise ValidationError({'reason': 'A reason is required.'})
            user.status = UserStatus.REMOVED
            title, body = 'Your StitchVerse account was removed', f'Reason: {reason}'
        elif action == 'restore':
            if user.status != UserStatus.REMOVED:
                raise ValidationError('Customer is not removed.')
            user.status = UserStatus.ACTIVE
            title, body = 'Your StitchVerse account is restored', 'You can log in again.'
        else:
            raise ValidationError({'action': 'Unknown action.'})
        user.save()
        NotificationService.notify(user, title, body, 'customer', user.id)
        return user


class AdminDesignService:

    @staticmethod
    @transaction.atomic
    def act(design_id, action, reason=''):
        design = Design.objects.select_related('tailor').filter(id=design_id).first()
        if not design:
            raise NotFound('Design not found.')
        if action == 'remove':
            design.is_active = False
            NotificationService.notify(
                design.tailor, 'A design was removed',
                f'Your design "{design.name}" was removed by moderation. {reason}'.strip(),
                'design', design.id)
        elif action == 'restore':
            design.is_active = True
        else:
            raise ValidationError({'action': 'Unknown action.'})
        design.save()
        return design
