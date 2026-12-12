from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from demandes.views import ConnexionView, DemandeViewSet, moi, suivi_tache, telecharger_export

# trailing_slash=False : les URL correspondent exactement à celles du frontend (/api/demandes).
router = DefaultRouter(trailing_slash=False)
router.register("demandes", DemandeViewSet, basename="demande")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/token", ConnexionView.as_view(), name="token"),
    path("api/auth/token/refresh", TokenRefreshView.as_view(), name="token-refresh"),
    path("api/auth/moi", moi, name="moi"),
    path("api/taches/<uuid:tache_id>", suivi_tache, name="suivi-tache"),
    path("api/exports/<str:nom>", telecharger_export, name="telecharger-export"),
    path("api/", include(router.urls)),
    path("api/schema", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
]
