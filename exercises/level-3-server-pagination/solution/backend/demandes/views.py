from django.db.models import Count
from drf_spectacular.utils import extend_schema
from rest_framework import viewsets
from rest_framework.decorators import action, api_view
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Demande, Statut
from .pagination import PaginationOptionnelle
from .permissions import PeutModifierDemande
from .roles import role_de
from .serializers import DemandeSerializer, EvenementSerializer, MoiSerializer


class DemandeViewSet(viewsets.ModelViewSet):
    """
    /api/demandes            GET (liste), POST (création)
    /api/demandes/<id>       GET, PATCH, PUT, DELETE

    Filtres : ?statut=soumise · recherche : ?search=bourse · tri : ?ordering=-montant
    Pagination à la demande : ?page=2&page_size=5 · statistiques : /api/demandes/stats
    """

    queryset = Demande.objects.all()
    serializer_class = DemandeSerializer
    # IsAuthenticated d'abord : définir permission_classes remplace la valeur par défaut des settings.
    permission_classes = [IsAuthenticated, PeutModifierDemande]
    filterset_fields = ["statut"]
    search_fields = ["titre", "demandeur"]
    ordering_fields = ["date_depot", "montant", "titre"]
    pagination_class = PaginationOptionnelle

    @action(detail=False, methods=["get"])
    def stats(self, request):
        """GET /api/demandes/stats : nombre de demandes par statut, calculé par la base de données."""
        compte = {statut: 0 for statut in Statut.values}
        for ligne in Demande.objects.values("statut").annotate(n=Count("id")):
            compte[ligne["statut"]] = ligne["n"]
        return Response(compte)

    @extend_schema(responses=EvenementSerializer(many=True))
    @action(detail=True, methods=["get"])
    def historique(self, request, pk=None):
        """GET /api/demandes/<id>/historique : dépôt et décisions, du plus ancien au plus récent."""
        demande = self.get_object()  # applique les permissions et renvoie 404 si inconnue
        return Response(EvenementSerializer(demande.evenements.select_related("auteur"), many=True).data)

    def perform_create(self, serializer):
        serializer.save(cree_par=self.request.user)


@extend_schema(responses=MoiSerializer)
@api_view(["GET"])
def moi(request):
    """Profil de l'utilisateur connecté : nom et rôle, utilisés par l'interface Angular."""
    user = request.user
    return Response({"nom": user.get_username(), "role": role_de(user)})
