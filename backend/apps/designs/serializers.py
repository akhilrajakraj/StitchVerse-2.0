from rest_framework import serializers

from .models import (
    Design,
    DesignCategory,
    DesignImage,
    DesignTag,
    DesignTagMap,
    DesignOrderStatus,
)

from apps.accounts.serializers import (
    UserSerializer,
)

class DesignCategorySerializer(serializers.ModelSerializer):
    
    """
    Serialzer for Design category.
    """
    class Meta:
        
        model = DesignCategory
        
        fields = [
            'id',
            'name',
            'slug',
            'parent',
        ]
        
        read_only_fields = [
            'id',
        ]



class DesignImageSerializer(serializers.ModelSerializer):
    
    """
    Serializers for Design Image.
    """
    
    class Meta:
        
        model = DesignImage
        
        fields = [
            'id',
            'image',
            'is_primary',
            'order',
            'uploaded_at',
        ]
        
        read_only_fields = [
            'id',
            'uploaded_at',
        ]

class DesignTagSerializer(serializers.ModelSerializer):
    
    """
    Serializer for Design Tag.
    """
    class Meta:
        
        model = DesignTag
        
        fields = [
            'id',
            'name',
            'slug',
        ]
        
        read_only_fields=[
            'id',
        ]

class DesignTagMapSerializer(serializers.ModelSerializer):
    
    """
    Serializer for Design Tag Map.
    """
    tag = DesignTagSerializer()

    class Meta:
        
        model = DesignTagMap
        
        fields = [
            'design',
            'tag',
        ]
        read_only_fields =[
            'design',
            'tag',
        ]


class DesignSerializer(serializers.ModelSerializer):
    
    """
    Serializer for Tailors design.
    """
    tailor = UserSerializer(read_only=True)
    category = DesignCategorySerializer()
    images = DesignImageSerializer(read_only=True, many=True )
    
    class Meta:
        
        model = Design
        
        fields = [
            'id',
            'tailor',
            'category',
            'name',
            'description',
            'price',
            'is_active',
            'created_at',
            'updated_at',
            'images',
        ]
        
        read_only_fields = [
            'id',
            'tailor',
            'created_at',
            'updated_at',
        ]

class CreateDesignSerializer(serializers.ModelSerializer):
    
    """
    Serializer for creating design.
    """
    
    name = serializers.CharField(
        max_length=255,
        required=True,
    )

    description = serializers.CharField(
        required=True,
        allow_blank=False,
    )

    price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
    )
    class Meta:
        
        model = Design
        
        fields = [
            'category',
            'name',
            'description',
            'price',
        ]
    
    def validate_category(self, value):
        if not value:
            raise serializers.ValidationError("Category is required.")
        return value
    
    def validate_name(self, value):
        if value is None:
            raise serializers.ValidationError("Name is required.")
        if len(value) < 3:
            raise serializers.ValidationError("Name must be at least 3 characters long.")
        return value
    
    def validate_price(self, value):
        if value is None:
            raise serializers.ValidationError("Price is required.")
        if value < 0:
            raise serializers.ValidationError("Price cannot be negative.")
        return value
    
    def validate_description(self, value):
        if value is None:
            raise serializers.ValidationError("Description is required.")
        if len(value) < 10:
            raise serializers.ValidationError("Description should not be short.")
        return value



class BrowseDesignSerializer(serializers.ModelSerializer):
    """Customer-facing design card/detail. Context may carry `wishlist_ids` and `cart_ids`."""
    category = DesignCategorySerializer(read_only=True)
    images = DesignImageSerializer(read_only=True, many=True)
    tailor_id = serializers.UUIDField(source='tailor.id', read_only=True)
    tailor_name = serializers.SerializerMethodField()
    tailor_rating = serializers.SerializerMethodField()
    tailor_city = serializers.SerializerMethodField()
    in_wishlist = serializers.SerializerMethodField()
    in_cart = serializers.SerializerMethodField()

    class Meta:
        model = Design
        fields = [
            'id', 'name', 'description', 'price', 'category', 'images',
            'tailor_id', 'tailor_name', 'tailor_rating', 'tailor_city',
            'in_wishlist', 'in_cart', 'created_at',
        ]

    def _profile(self, obj):
        return getattr(obj.tailor, 'tailor_profile', None)

    def get_tailor_name(self, obj):
        p = self._profile(obj)
        return p.full_name if p else obj.tailor.email

    def get_tailor_rating(self, obj):
        p = self._profile(obj)
        return p.average_rating if p else 0

    def get_tailor_city(self, obj):
        p = self._profile(obj)
        return p.address.city if p and p.address else ''

    def get_in_wishlist(self, obj):
        return obj.id in self.context.get('wishlist_ids', ())

    def get_in_cart(self, obj):
        return obj.id in self.context.get('cart_ids', ())
