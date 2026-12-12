from rest_framework.permissions import SAFE_METHODS, BasePermission

from .models import Statut
from .roles import peut_valider


class PeutModifierDemande(BasePermission):
    """
    Lecture et création : tout utilisateur connecté.
    Modification : le valideur ou l'admin, ou l'auteur tant que la demande n'est pas traitée.
    Suppression : l'admin, ou l'auteur d'un brouillon.
    """

    message = "Vous n'avez pas le droit de modifier cette demande."

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        user = request.user
        if request.method == "DELETE":
            return user.is_staff or (obj.cree_par_id == user.id and obj.statut == Statut.BROUILLON)
        if peut_valider(user):
            return True
        return obj.cree_par_id == user.id and obj.statut in (Statut.BROUILLON, Statut.SOUMISE)
