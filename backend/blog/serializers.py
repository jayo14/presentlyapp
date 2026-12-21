from django.utils import timezone
from rest_framework import serializers

from .models import Category, NewsletterSubscriber, Post, Tag


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ['id', 'name', 'slug']


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'description']


class PostListSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    tags = TagSerializer(read_only=True, many=True)

    class Meta:
        model = Post
        fields = [
            'id',
            'title',
            'slug',
            'excerpt',
            'cover_image',
            'author_name',
            'author_avatar',
            'category',
            'tags',
            'reading_time',
            'published_at',
            'is_featured',
        ]


class AdminPostListSerializer(PostListSerializer):
    class Meta(PostListSerializer.Meta):
        fields = PostListSerializer.Meta.fields + ['status', 'views', 'seo_description', 'created_at']


class PostDetailSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    tags = TagSerializer(read_only=True, many=True)
    category_id = serializers.PrimaryKeyRelatedField(
        source='category',
        queryset=Category.objects.all(),
        required=False,
        allow_null=True,
        write_only=True,
    )
    tag_ids = serializers.PrimaryKeyRelatedField(
        source='tags',
        queryset=Tag.objects.all(),
        many=True,
        required=False,
        write_only=True,
    )

    class Meta:
        model = Post
        fields = [
            'id',
            'title',
            'slug',
            'excerpt',
            'content',
            'cover_image',
            'author_name',
            'author_avatar',
            'category',
            'tags',
            'category_id',
            'tag_ids',
            'status',
            'is_featured',
            'reading_time',
            'views',
            'published_at',
            'created_at',
            'updated_at',
            'seo_title',
            'seo_description',
        ]

    def _stamp_published(self, validated_data, instance):
        published = validated_data.get('status') == Post.STATUS_PUBLISHED
        current = validated_data.get('published_at') or getattr(instance, 'published_at', None)
        if published and not current:
            validated_data['published_at'] = timezone.now()

    def create(self, validated_data):
        tags = validated_data.pop('tags', None)
        self._stamp_published(validated_data, None)
        post = super().create(validated_data)
        if tags is not None:
            post.tags.set(tags)
        return post

    def update(self, instance, validated_data):
        tags = validated_data.pop('tags', None)
        self._stamp_published(validated_data, instance)
        post = super().update(instance, validated_data)
        if tags is not None:
            post.tags.set(tags)
        return post


class AdminSubscriberSerializer(serializers.ModelSerializer):
    class Meta:
        model = NewsletterSubscriber
        fields = ['id', 'email', 'source', 'is_active', 'subscribed_at']
        read_only_fields = ['subscribed_at']


class NewsletterSerializer(serializers.ModelSerializer):
    class Meta:
        model = NewsletterSubscriber
        fields = ['email', 'source']

    def validate_email(self, value: str) -> str:
        email = value.strip().lower()
        if NewsletterSubscriber.objects.filter(email=email, is_active=True).exists():
            raise serializers.ValidationError('Already subscribed')
        return email
