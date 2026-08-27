from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.views.generic import TemplateView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from products.views import RegisterView, CreateOrderView, OrderHistoryView

urlpatterns = [
    path('', TemplateView.as_view(template_name='index.html')),
    path('admin/', admin.site.urls),
    path('api/', include('products.urls')),
    path('api/auth/register/',        RegisterView.as_view()),
    path('api/auth/login/',           TokenObtainPairView.as_view()),
    path('api/auth/refresh/',         TokenRefreshView.as_view()),
    path('api/payment/create-order/', CreateOrderView.as_view()),
    path('api/orders/history/',       OrderHistoryView.as_view()),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)