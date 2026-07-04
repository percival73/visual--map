from django.contrib import admin
from django.urls import path , include
from django.conf import settings
from django.contrib.staticfiles.urls import staticfiles_urlpatterns
from django.contrib.staticfiles.urls import static

handler404 = 'account.views.custom_404'   # مسیر ویوی شما
handler500 = 'account.views.custom_500'
handler403 = 'account.views.custom_403'
handler400 = 'account.views.custom_400'


urlpatterns = [
    path('admin/', admin.site.urls),
    path('', include('music.urls')),
    path('account/', include('account.urls')),

]
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)