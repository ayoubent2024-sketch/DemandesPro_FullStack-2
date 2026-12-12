import logging

from celery.result import AsyncResult
from django.conf import settings
from django.core.cache import cache
from django.db.models import Avg, Count, Sum
from django.db.models.functions import TruncMonth
from django.http import FileResponse, Http404
from drf_spectacular.utils import extend_schema
from redis.exceptions import RedisError
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import Demande
from .permissions import PeutModifierDemande
from .roles import peut_valider, role_de
from .serializers import DemandeSerializer, EvenementSerializer, MoiSerializer
from .signals import CLE_STATS
from .tasks import exporter_csv
from .throttles import LimiteConnexion

logger = logging.getLogger(__name__)


class DemandeViewSet(viewsets.ModelViewSet):
    """
    /api/demandes            GET (liste), POST (création)
    /api/demandes/<id>       GET, PATCH, PUT, DELETE

    Filtres : ?statut=soumise · recherche : ?search=bourse · tri : ?ordering=-montant
    """

    queryset = Demande.objects.all()
    serializer_class = DemandeSerializer
    # IsAuthenticated d'abord : définir permission_classes remplace la valeur par défaut des settings.
    permission_classes = [IsAuthenticated, PeutModifierDemande]
    filterset_fields = ["statut"]
    search_fields = ["titre", "demandeur"]
    ordering_fields = ["date_depot", "montant", "titre"]

    @extend_schema(responses=EvenementSerializer(many=True))
    @action(detail=True, methods=["get"])
    def historique(self, request, pk=None):
        """GET /api/demandes/<id>/historique : dépôt et décisions, du plus ancien au plus récent."""
        demande = self.get_object()  # applique les permissions et renvoie 404 si inconnue
        return Response(EvenementSerializer(demande.evenements.select_related("auteur"), many=True).data)

    @action(detail=False, methods=["get"])
    def statistiques(self, request):
        """GET /api/demandes/statistiques : chiffres du tableau de bord."""
        try:
            stats = cache.get_or_set(CLE_STATS, calculer_statistiques, timeout=60)
        except RedisError:
            # Le cache accélère, il ne doit pas casser : sans Redis, on calcule directement.
            logger.warning("Redis indisponible : statistiques calculées sans cache")
            stats = calculer_statistiques()
        return Response(stats)

    @action(detail=False, methods=["post"])
    def export(self, request):
        """POST /api/demandes/export : lance l'export CSV en arrière-plan, répond 202 tout de suite."""
        if not peut_valider(request.user):
            return Response({"detail": "Réservé aux valideurs."}, status=status.HTTP_403_FORBIDDEN)
        tache = exporter_csv.delay()
        return Response({"tache": tache.id, "suivi": f"/api/taches/{tache.id}"}, status=status.HTTP_202_ACCEPTED)

    def perform_create(self, serializer):
        serializer.save(cree_par=self.request.user)


def calculer_statistiques():
    """Agrégations sur toute la table : le calcul le plus coûteux de l'API."""
    qs = Demande.objects.all()
    resume = qs.aggregate(total=Count("id"), montantTotal=Sum("montant"), montantMoyen=Avg("montant"))
    par_statut = {l["statut"]: l["n"] for l in qs.values("statut").annotate(n=Count("id"))}
    par_mois = [
        {"mois": l["mois"].strftime("%Y-%m"), "n": l["n"]}
        for l in qs.annotate(mois=TruncMonth("date_depot")).values("mois").annotate(n=Count("id")).order_by("mois")
    ]
    resume["montantMoyen"] = round(resume["montantMoyen"] or 0)
    return {**resume, "parStatut": par_statut, "parMois": par_mois}


@extend_schema(responses=MoiSerializer)
@api_view(["GET"])
def moi(request):
    """Profil de l'utilisateur connecté : nom et rôle, utilisés par l'interface Angular."""
    user = request.user
    return Response({"nom": user.get_username(), "role": role_de(user)})


class ConnexionView(TokenObtainPairView):
    """POST /api/auth/token, limité à 5 tentatives par minute et par adresse IP.
    Le compteur vit dans le cache : partagé par tous les workers gunicorn quand c'est Redis."""

    throttle_classes = [LimiteConnexion]
    throttle_scope = "connexion"


@api_view(["GET"])
def suivi_tache(request, tache_id):
    """GET /api/taches/<id> : PENDING, STARTED, SUCCESS ou FAILURE ; le résultat quand c'est fini."""
    if not peut_valider(request.user):
        return Response(status=status.HTTP_403_FORBIDDEN)
    r = AsyncResult(str(tache_id))
    corps = {"etat": r.state}
    if r.successful():
        corps["resultat"] = r.result
        corps["telechargement"] = f"/api/exports/{r.result['fichier']}"
    elif r.failed():
        corps["erreur"] = "La tâche a échoué."
    return Response(corps)


@api_view(["GET"])
def telecharger_export(request, nom):
    """GET /api/exports/<nom> : le fichier CSV, pour les valideurs seulement (jamais servi par nginx)."""
    if not peut_valider(request.user):
        return Response(status=status.HTTP_403_FORBIDDEN)
    chemin = (settings.MEDIA_ROOT / "exports" / nom).resolve()
    if chemin.parent != (settings.MEDIA_ROOT / "exports").resolve() or not chemin.is_file():
        raise Http404
    return FileResponse(open(chemin, "rb"), as_attachment=True, filename=nom)
