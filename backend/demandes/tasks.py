"""Tâches Celery : ce qui est lent ou peut échouer sort de la requête HTTP."""
import csv
import logging
import smtplib
import uuid
from datetime import timedelta

from celery import shared_task
from django.conf import settings
from django.contrib.auth.models import User
from django.core.mail import send_mail
from django.utils import timezone

from .models import Demande, Statut

logger = logging.getLogger(__name__)


@shared_task(
    autoretry_for=(smtplib.SMTPException, OSError),  # serveur SMTP absent, coupure réseau…
    retry_backoff=5,  # 5 s, 10 s, 20 s… entre les essais
    retry_backoff_max=120,
    retry_jitter=False,
    max_retries=4,
)
def notifier_decision(demande_id):
    """E-mail au demandeur quand sa demande est validée ou rejetée. Reçoit un id, jamais un objet."""
    demande = Demande.objects.get(pk=demande_id)
    if demande.statut == Statut.VALIDEE:
        sujet, corps = "Votre demande est validée", f"Bonne nouvelle : « {demande.titre} » a été validée."
    elif demande.statut == Statut.REJETEE:
        sujet = "Votre demande est rejetée"
        corps = f"« {demande.titre} » a été rejetée.\nMotif : {demande.motif_rejet}"
    else:
        logger.warning("notifier_decision : la demande %s est « %s », rien à envoyer", demande_id, demande.statut)
        return "ignorée"
    send_mail(sujet, corps, None, [demande.email])
    return f"envoyé à {demande.email}"


@shared_task(time_limit=600)
def exporter_csv():
    """Toutes les demandes dans un fichier CSV. Long sur une grosse table : jamais dans la requête."""
    dossier = settings.MEDIA_ROOT / "exports"
    dossier.mkdir(parents=True, exist_ok=True)
    nom = f"demandes_{timezone.localtime():%Y%m%d_%H%M%S}_{uuid.uuid4().hex[:6]}.csv"
    colonnes = ["id", "titre", "demandeur", "email", "statut", "date_depot", "montant"]
    n = 0
    with open(dossier / nom, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(colonnes)
        for ligne in Demande.objects.values_list(*colonnes).iterator(chunk_size=5000):
            w.writerow(ligne)
            n += 1
    return {"fichier": nom, "lignes": n}


@shared_task
def relancer_demandes_en_attente():
    """Chaque matin (Celery beat) : un résumé aux valideurs des demandes soumises depuis plus de 7 jours."""
    limite = timezone.localdate() - timedelta(days=7)
    n = Demande.objects.filter(statut=Statut.SOUMISE, date_depot__lt=limite).count()
    if not n:
        return "rien à relancer"
    emails = list(User.objects.filter(groups__name="valideur").exclude(email="").values_list("email", flat=True))
    if emails:
        send_mail("Demandes en attente", f"{n} demande(s) attendent une décision depuis plus de 7 jours.", None, emails)
    return f"{n} demandes en attente, {len(emails)} valideur(s) prévenus"


@shared_task
def purger_exports(heures=24):
    """Chaque nuit (Celery beat) : supprime les exports CSV de plus de 24 h."""
    dossier = settings.MEDIA_ROOT / "exports"
    limite = timezone.now().timestamp() - heures * 3600
    supprimes = 0
    for f in dossier.glob("demandes_*.csv") if dossier.exists() else []:
        if f.stat().st_mtime < limite:
            f.unlink()
            supprimes += 1
    return f"{supprimes} export(s) supprimé(s)"
