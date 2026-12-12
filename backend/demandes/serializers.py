from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from .models import Action, Demande, Evenement, Statut
from .roles import peut_valider
from .tasks import notifier_decision


class DemandeSerializer(serializers.ModelSerializer):
    # Noms en camelCase pour correspondre exactement à l'interface TypeScript Demande.
    dateDepot = serializers.DateField(source="date_depot", read_only=True)
    motifRejet = serializers.CharField(source="motif_rejet", required=False, allow_blank=True, max_length=500)

    class Meta:
        model = Demande
        fields = ["id", "titre", "demandeur", "email", "statut", "dateDepot", "montant", "description", "motifRejet"]
        read_only_fields = ["id", "dateDepot"]

    def validate_titre(self, valeur: str) -> str:
        if len(valeur.strip()) < 5:
            raise serializers.ValidationError("Le titre doit compter au moins 5 caractères.")
        return valeur.strip()

    def validate_statut(self, valeur: str) -> str:
        user = self.context["request"].user
        decision = valeur in (Statut.VALIDEE, Statut.REJETEE)
        # Règle métier : seul un valideur ou un admin décide. Le guard Angular ne suffit pas.
        if decision and not peut_valider(user):
            raise serializers.ValidationError("Seul un valideur peut valider ou rejeter une demande.")
        # Une demande déjà tranchée ne revient pas en arrière.
        if self.instance and self.instance.statut in (Statut.VALIDEE, Statut.REJETEE) and valeur != self.instance.statut:
            raise serializers.ValidationError("Cette demande a déjà été traitée.")
        return valeur

    def validate(self, attrs):
        # Règle métier : rejeter exige un motif d'au moins 10 caractères.
        devient_rejetee = attrs.get("statut") == Statut.REJETEE and (self.instance is None or self.instance.statut != Statut.REJETEE)
        if devient_rejetee and len(attrs.get("motif_rejet", "").strip()) < 10:
            raise serializers.ValidationError({"motifRejet": "Un motif d'au moins 10 caractères est obligatoire pour rejeter."})
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        demande = super().create(validated_data)
        Evenement.objects.create(demande=demande, auteur=self.context["request"].user, action=Action.DEPOT)
        return demande

    @transaction.atomic
    def update(self, instance, validated_data):
        nouveau = validated_data.get("statut")
        decision = nouveau in (Statut.VALIDEE, Statut.REJETEE) and nouveau != instance.statut
        if decision:
            instance.traitee_par = self.context["request"].user
            instance.traitee_le = timezone.now()
        demande = super().update(instance, validated_data)
        if decision:
            Evenement.objects.create(
                demande=demande,
                auteur=self.context["request"].user,
                action=Action.REJET if nouveau == Statut.REJETEE else Action.VALIDATION,
                commentaire=demande.motif_rejet if nouveau == Statut.REJETEE else "",
            )
            # Après le COMMIT, avec l'id : le worker lit alors la décision enregistrée.
            transaction.on_commit(lambda: notifier_decision.delay(str(demande.pk)))
        return demande


class EvenementSerializer(serializers.ModelSerializer):
    auteur = serializers.CharField(source="auteur.username", default=None, read_only=True)

    class Meta:
        model = Evenement
        fields = ["action", "auteur", "commentaire", "date"]


class MoiSerializer(serializers.Serializer):
    nom = serializers.CharField()
    role = serializers.ChoiceField(choices=["agent", "valideur", "admin"])
