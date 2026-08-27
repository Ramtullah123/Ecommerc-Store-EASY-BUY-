import razorpay
from django.conf import settings
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from django.contrib.auth.models import User
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from .models import Category, Product, Cart, CartItem, Order, OrderHistory
from .serializers import (CategorySerializer, ProductSerializer,
                          CartSerializer, CartItemSerializer,
                          OrderSerializer, OrderHistorySerializer)
                          

class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

class CartViewSet(viewsets.ModelViewSet):
    serializer_class = CartSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Cart.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=True, methods=['post'])
    def add_item(self, request, pk=None):
        cart = self.get_object()
        product_id = request.data.get('product_id')
        quantity   = request.data.get('quantity', 1)
        item, created = CartItem.objects.get_or_create(
            cart=cart, product_id=product_id,
            defaults={'quantity': quantity}
        )
        if not created:
            item.quantity += int(quantity)
            item.save()
        return Response(CartSerializer(cart).data)

class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

@method_decorator(csrf_exempt, name='dispatch')
class RegisterView(APIView):
    def post(self, request):
        username  = request.data.get('username')
        email     = request.data.get('email', '')
        password  = request.data.get('password')
        password2 = request.data.get('password2')

        if not username or not password:
            return Response({'error': 'Username and password required.'}, status=400)
        if password != password2:
            return Response({'error': 'Passwords do not match!'}, status=400)
        if User.objects.filter(username=username).exists():
            return Response({'error': 'Username already exists!'}, status=400)

        User.objects.create_user(username=username, email=email, password=password)
        return Response({'message': 'Account created successfully!'}, status=201)

@method_decorator(csrf_exempt, name='dispatch')
class CreateOrderView(APIView):
    def post(self, request):
        try:
            amount = request.data.get('amount')
            client = razorpay.Client(
                auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
            )
            order = client.order.create({
                'amount': int(float(amount)) * 100,
                'currency': 'INR',
                'payment_capture': 1
            })
            return Response(order)
        except Exception as e:
            return Response({'error': str(e)}, status=400)

@method_decorator(csrf_exempt, name='dispatch')
class OrderHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        orders = OrderHistory.objects.filter(user=request.user).order_by('-created_at')
        serializer = OrderHistorySerializer(orders, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = OrderHistorySerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response(serializer.data, status=201)
        return Response(serializer.errors, status=400)
    

@method_decorator(csrf_exempt, name='dispatch')
class ReviewView(APIView):
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

