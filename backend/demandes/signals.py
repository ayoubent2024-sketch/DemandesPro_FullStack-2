import logging

from django.core.cache import cache
from django.db import transaction
from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver
from redis.exceptions import RedisError

from .models import Demande

logger = logging.getLogger(__name__)
CLE_STATS = "demandes:statistiques"


def _supprimer_cle():
    try:
        cache.delete(CLE_STATS)
    except RedisError:
        # La demande est déjà enregistrée : ne pas transformer un succès en erreur 500.
        # Au pire, les statistiques restent anciennes jusqu'à l'expiration de la clé (60 s).
        logger.warning("Redis indisponible : clé %s non supprimée", CLE_STATS)


@receiver(post_save, sender=Demande)
@receiver(post_delete, sender=Demande)
def invalider_statistiques(sender, **kwargs):
    # Après le COMMIT : sinon une requête concurrente pourrait recalculer et remettre en cache
    # les anciens chiffres avant que la transaction ne soit validée.
    transaction.on_commit(_supprimer_cle)
