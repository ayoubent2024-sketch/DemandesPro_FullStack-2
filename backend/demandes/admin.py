from django.contrib import admin

from .models import Demande, Evenement


class EvenementInline(admin.TabularInline):
    model = Evenement
    extra = 0
    readonly_fields = ["action", "auteur", "commentaire", "date"]


@admin.register(Demande)
class DemandeAdmin(admin.ModelAdmin):
    list_display = ["titre", "demandeur", "statut", "date_depot", "montant", "traitee_par"]
    list_filter = ["statut", "date_depot"]
    search_fields = ["titre", "demandeur", "email"]
    readonly_fields = ["date_depot", "traitee_par", "traitee_le", "cree_par"]
    inlines = [EvenementInline]
