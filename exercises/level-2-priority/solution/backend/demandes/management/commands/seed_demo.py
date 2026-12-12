"""
Crée les comptes de démonstration et des demandes d'exemple.

    python manage.py seed_demo

Comptes (mot de passe « demo ») : agent, valideur, admin.
Refuse de tourner hors DEBUG, sauf avec --force : ces mots de passe sont faibles exprès.
"""
from django.conf import settings
from django.contrib.auth.models import Group, User
from django.core.management.base import BaseCommand, CommandError

from demandes.models import Action, Demande, Evenement
from demandes.roles import GROUPE_AGENT, GROUPE_VALIDEUR

EXEMPLES = [
    ("Aide au logement", "Amina Benali", "amina.benali@example.dz", "soumise", 45000, "Participation au loyer pour l'année 2027."),
    ("Prêt social sans intérêt", "Karim Mansouri", "karim.mansouri@example.dz", "validee", 120000, "Achat d'équipement électroménager."),
    ("Colonie de vacances", "Sara Lounis", "sara.lounis@example.dz", "brouillon", None, ""),
    ("Bourse scolaire", "Yacine Haddad", "yacine.haddad@example.dz", "soumise", 15000, ""),
    ("Aide exceptionnelle santé", "Nadia Cherif", "nadia.cherif@example.dz", "rejetee", 80000, "Dossier incomplet : justificatif manquant."),
    ("Prime de mariage", "Omar Belkacem", "omar.belkacem@example.dz", "validee", 30000, ""),
    ("Pèlerinage", "Fatima Zerrouki", "fatima.zerrouki@example.dz", "soumise", 200000, ""),
    ("Aide à la rentrée scolaire", "Rachid Meziane", "rachid.meziane@example.dz", "soumise", 10000, ""),
]


class Command(BaseCommand):
    help = "Crée les comptes de démonstration et des demandes d'exemple."

    def add_arguments(self, parser):
        parser.add_argument("--force", action="store_true", help="Autorise l'exécution hors DEBUG.")

    def handle(self, *args, force=False, **options):
        if not settings.DEBUG and not force:
            raise CommandError("Comptes de démonstration refusés hors DEBUG (utilisez --force en connaissance de cause).")

        valideurs, _ = Group.objects.get_or_create(name=GROUPE_VALIDEUR)
        agents, _ = Group.objects.get_or_create(name=GROUPE_AGENT)

        comptes = {}
        for nom, groupe, staff in [("agent", agents, False), ("valideur", valideurs, False), ("admin", None, True)]:
            user, _ = User.objects.get_or_create(username=nom)
            user.is_staff = staff
            user.is_superuser = staff
            user.set_password("demo")
            user.save()
            if groupe:
                user.groups.add(groupe)
            comptes[nom] = user

        if not Demande.objects.exists():
            for titre, demandeur, email, statut, montant, description in EXEMPLES:
                d = Demande.objects.create(
                    titre=titre, demandeur=demandeur, email=email, statut=statut,
                    montant=montant, description=description, cree_par=comptes["agent"],
                    motif_rejet=description if statut == "rejetee" else "",
                    priorite="haute" if titre in ("Aide exceptionnelle santé", "Aide au logement") else "normale",
                )
                Evenement.objects.create(demande=d, auteur=comptes["agent"], action=Action.DEPOT)
                if statut in ("validee", "rejetee"):
                    Evenement.objects.create(
                        demande=d, auteur=comptes["valideur"],
                        action=Action.REJET if statut == "rejetee" else Action.VALIDATION,
                        commentaire=d.motif_rejet,
                    )
        self.stdout.write(self.style.SUCCESS(f"Comptes prêts (agent, valideur, admin / demo) · {Demande.objects.count()} demandes"))
