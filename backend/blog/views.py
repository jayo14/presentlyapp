from django.db.models import F
from django.db.models import Q
from django.db.models.query import QuerySet
from django.utils import timezone
from rest_framework import generics, status, viewsets
from rest_framework.permissions import AllowAny, BasePermission, IsAuthenticated
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from institutions.models import UserRole
from institutions.rbac import user_has_permission

from .models import Category, NewsletterSubscriber, Post, Tag
from .serializers import (
    CategorySerializer,
    NewsletterSerializer,
    PostDetailSerializer,
    AdminPostListSerializer,
    AdminSubscriberSerializer,
    PostListSerializer,
    TagSerializer,
)


class BlogPostPagination(PageNumberPagination):
    page_size = 10


class RequireBlogPermission(BasePermission):
    def __init__(self, codename: str):
        self.codename = codename

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (user.role == UserRole.ADMIN or user_has_permission(user, self.codename))
        )


# --- PUBLIC VIEWS ---

class PostListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = PostListSerializer
    pagination_class = BlogPostPagination

    def get_queryset(self) -> QuerySet[Post]:
        queryset = (
            Post.objects.filter(status=Post.STATUS_PUBLISHED)
            .select_related('category')
            .prefetch_related('tags')
            .order_by('-is_featured', '-published_at', '-created_at')
        )

        category_slug = self.request.query_params.get('category')
        if category_slug:
            queryset = queryset.filter(category__slug=category_slug)

        tag_slug = self.request.query_params.get('tag')
        if tag_slug:
            queryset = queryset.filter(tags__slug=tag_slug)

        featured = self.request.query_params.get('featured')
        if featured and featured.lower() == 'true':
            queryset = queryset.filter(is_featured=True)

        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(Q(title__icontains=search) | Q(excerpt__icontains=search))

        return queryset.distinct()


class PostDetailView(generics.RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = PostDetailSerializer
    lookup_field = 'slug'

    def get_queryset(self) -> QuerySet[Post]:
        return Post.objects.filter(status=Post.STATUS_PUBLISHED).select_related('category').prefetch_related('tags')

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        Post.objects.filter(pk=instance.pk).update(views=F('views') + 1)
        instance.refresh_from_db()
        serializer = self.get_serializer(instance)
        return Response(serializer.data)


class TagListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = TagSerializer
    queryset = Tag.objects.all().order_by('name')
    pagination_class = None


class CategoryListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = CategorySerializer
    queryset = Category.objects.all().order_by('name')
    pagination_class = None


class NewsletterSubscribeView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request, *args, **kwargs):
        serializer = NewsletterSerializer(data=request.data)
        if not serializer.is_valid():
            message = serializer.errors.get('email', ['Invalid payload'])[0]
            status_code = status.HTTP_400_BAD_REQUEST
            if str(message) == 'Already subscribed':
                return Response({'error': 'Already subscribed'}, status=status_code)
            return Response({'error': str(message)}, status=status_code)

        source = serializer.validated_data.get('source') or 'blog'
        subscriber, created = NewsletterSubscriber.objects.get_or_create(
            email=serializer.validated_data['email'],
            defaults={
                'source': source,
                'is_active': True,
            },
        )

        if not created and subscriber.is_active:
            return Response({'error': 'Already subscribed'}, status=status.HTTP_400_BAD_REQUEST)

        if not created and not subscriber.is_active:
            subscriber.is_active = True
            subscriber.source = source
            subscriber.save(update_fields=['is_active', 'source'])

        if not subscriber.subscribed_at:
            subscriber.subscribed_at = timezone.now()
            subscriber.save(update_fields=['subscribed_at'])

        return Response({'success': True}, status=status.HTTP_201_CREATED)


# --- ADMIN VIEWS ---

class AdminPostViewSet(viewsets.ModelViewSet):
    queryset = Post.objects.all().order_by('-created_at')
    lookup_field = 'slug'

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [RequireBlogPermission('blog.view')]
        if self.action == 'create':
            return [RequireBlogPermission('blog.create')]
        if self.action in ['update', 'partial_update']:
            return [RequireBlogPermission('blog.edit')]
        if self.action == 'destroy':
            return [RequireBlogPermission('blog.delete')]
        return [IsAuthenticated()]

    def get_queryset(self) -> QuerySet[Post]:
        queryset = super().get_queryset().select_related('category').prefetch_related('tags')
        if self.action != 'list':
            return queryset
        search = self.request.query_params.get('search')
        status_filter = self.request.query_params.get('status')
        if search:
            queryset = queryset.filter(Q(title__icontains=search) | Q(excerpt__icontains=search))
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        if self.request.query_params.get('ordering') == '-views':
            queryset = queryset.order_by('-views', '-created_at')
        return queryset
    
    def get_serializer_class(self):
        if self.action in ['list']:
            return AdminPostListSerializer
        return PostDetailSerializer


class AdminCategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all().order_by('name')
    serializer_class = CategorySerializer
    lookup_field = 'slug'

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [RequireBlogPermission('blog.view')]
        if self.action == 'create':
            return [RequireBlogPermission('blog.create')]
        if self.action in ['update', 'partial_update']:
            return [RequireBlogPermission('blog.edit')]
        if self.action == 'destroy':
            return [RequireBlogPermission('blog.delete')]
        return [IsAuthenticated()]


class AdminTagViewSet(viewsets.ModelViewSet):
    queryset = Tag.objects.all().order_by('name')
    serializer_class = TagSerializer
    lookup_field = 'slug'

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [RequireBlogPermission('blog.view')]
        if self.action == 'create':
            return [RequireBlogPermission('blog.create')]
        if self.action in ['update', 'partial_update']:
            return [RequireBlogPermission('blog.edit')]
        if self.action == 'destroy':
            return [RequireBlogPermission('blog.delete')]
        return [IsAuthenticated()]


class AdminSubscriberViewSet(viewsets.ModelViewSet):
    queryset = NewsletterSubscriber.objects.all().order_by('-subscribed_at')
    serializer_class = AdminSubscriberSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        search = self.request.query_params.get('search')
        if self.action == 'list' and search:
            queryset = queryset.filter(email__icontains=search)
        return queryset

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [RequireBlogPermission('blog.view')]
        if self.action in ['update', 'partial_update']:
            return [RequireBlogPermission('blog.edit')]
        if self.action == 'destroy':
            return [RequireBlogPermission('blog.delete')]
        return [RequireBlogPermission('blog.create')]
