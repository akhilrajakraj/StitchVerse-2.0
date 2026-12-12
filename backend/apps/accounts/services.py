from django.db import transaction

from .models import (
    CustomUser,
    CustomerProfile,
    Address,
    UserRole,
    UserStatus,
    Measurement,
)

class AccountService:
    
    """
    Handles account-related business workflows.
    """
    
    @staticmethod
    @transaction.atomic
    def register_customer(
        email,
        password,
        full_name,
        phone,
        address_data,
    ):
        """
        Register a new Customer Account.
        """
        # Create address
        address = Address.objects.create(
            line1=address_data.get('line1'),
            line2=address_data.get('line2', ''),
            city=address_data.get('city'),
            district=address_data.get('district'),
            state=address_data.get('state','Kerala'),
            pincode=address_data.get('pincode'),
            country=address_data.get('country','India'),
        )
        
        # Create Authentication User
        user = CustomUser.objects.create_user(
            email=email,
            password=password,
            role=UserRole.CUSTOMER,
            status=UserStatus.ACTIVE,
            is_verified=True,
        )
        
        # Create Custom Profile
        customer_profile = CustomerProfile.objects.create(
            user=user,
            full_name=full_name,
            phone=phone,
            address=address,
        )
        
        from apps.notifications.services import NotificationService
        NotificationService.notify(
            user, 'Welcome to StitchVerse!',
            f'Hi {full_name}, your account is ready. Explore tailors and designs, or send a custom stitch request.',
            'customer', user.id)
        return customer_profile
    
    @staticmethod
    @transaction.atomic
    def create_measurement(customer, validated_data):
       
       """
       Creating customer measurements.
       """
       measurement = Measurement.objects.create(
           customer=customer,
           **validated_data
       )
       
       return measurement
   
    @staticmethod
    def update_measurement(measurement, updated_data):
        
        """
        Updating existing customer measurements.
        """
        for field, value in updated_data.items():
            
            setattr(
                measurement,
                field,
                value
            )
        
        measurement.save()
        
        return measurement
    
    @staticmethod
    def removing_measurement(measurement):
        
        """
        Removing existing measurement.
        """
        
        measurement.delete()
        
        return True
        
        
               

# ──────────────────────────────────────────────
# PASSWORD RESET
# ──────────────────────────────────────────────
import hashlib
import secrets
from datetime import timedelta
from urllib.parse import quote

from django.conf import settings
from django.utils import timezone
from rest_framework.exceptions import ValidationError


def _hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


class PasswordResetService:

    @staticmethod
    def request_reset(email):
        """Always silent about whether the email exists (no account enumeration)."""
        from apps.notifications.services import NotificationService
        user = CustomUser.objects.filter(email__iexact=(email or '').strip(), is_active=True).first()
        if not user or user.status in (UserStatus.REMOVED, UserStatus.SUSPENDED):
            return
        token = secrets.token_urlsafe(32)
        user.reset_token = _hash(token)
        user.reset_token_expiry = timezone.now() + timedelta(minutes=settings.PASSWORD_RESET_TIMEOUT_MINUTES)
        user.save(update_fields=['reset_token', 'reset_token_expiry'])
        link = f'{settings.FRONTEND_URL}/reset-password?email={quote(user.email)}&token={token}'
        NotificationService.notify(
            user, 'Reset your password',
            f'Use this link to choose a new password (valid for {settings.PASSWORD_RESET_TIMEOUT_MINUTES} minutes):\n{link}\n\n'
            'If you did not request this, you can ignore this email.',
            'account', user.id)

    @staticmethod
    def reset(email, token, password):
        if len(password or '') < 8:
            raise ValidationError({'password': 'Password must be at least 8 characters.'})
        user = CustomUser.objects.filter(email__iexact=(email or '').strip()).first()
        ok = (user and user.reset_token and token and user.reset_token_expiry
              and user.reset_token_expiry > timezone.now()
              and secrets.compare_digest(user.reset_token, _hash(token)))
        if not ok:
            raise ValidationError('This reset link is invalid or has expired.')
        user.set_password(password)
        user.reset_token = None
        user.reset_token_expiry = None
        user.save(update_fields=['password', 'reset_token', 'reset_token_expiry'])
