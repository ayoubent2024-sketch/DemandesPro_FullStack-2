import uuid

from django.conf import settings
from django.db import models


class Statut(models.TextChoices):
    BROUILLON = "brouillon", "Brouillon"
    SOUMISE = "soumise", "Soumise"
    VALIDEE = "validee", "Validée"
    REJETEE = "rejetee", "Rejetée"


class Priorite(models.TextChoices):
    BASSE = "basse", "Basse"
    NORMALE = "normale", "Normale"
    HAUTE = "haute", "Haute"


class Demande(models.Model):
    # UUID : l'identifiant reste une chaîne côté Angular (id: string) et ne révèle pas le volume.
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    titre = models.CharField(max_length=200)
    demandeur = models.CharField(max_length=150)
    email = models.EmailField()
    statut = models.CharField(max_length=20, choices=Statut.choices, default=Statut.SOUMISE, db_index=True)
    priorite = models.CharField(max_length=10, choices=Priorite.choices, default=Priorite.NORMALE, db_index=True)
    date_depot = models.DateField(auto_now_add=True)
    montant = models.PositiveIntegerField(null=True, blank=True, help_text="Montant en DZD")
    description = models.TextField(blank=True, max_length=500)
    motif_rejet = models.TextField(blank=True, max_length=500)
    cree_par = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="demandes"
    )
    traitee_par = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="demandes_traitees"
    )
    traitee_le = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-date_depot", "titre"]

    def __str__(self) -> str:
        return f"{self.titre} ({self.get_statut_display()})"


class Action(models.TextChoices):
    DEPOT = "depot", "Dépôt"
    VALIDATION = "validation", "Validation"
    REJET = "rejet", "Rejet"


class Evenement(models.Model):
    """Une ligne d'historique : qui a fait quoi, quand, et pourquoi."""

    demande = models.ForeignKey(Demande, on_delete=models.CASCADE, related_name="evenements")
    auteur = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    action = models.CharField(max_length=20, choices=Action.choices)
    commentaire = models.TextField(blank=True)
    date = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["date", "id"]

    def __str__(self) -> str:
        return f"{self.get_action_display()} · {self.demande}"
