import os
import tempfile
import time
from pathlib import Path
from unittest import mock

from django.core import mail
from django.test import override_settings

from demandes.models import Demande
from demandes.tasks import notifier_decision, purger_exports, relancer_demandes_en_attente

from .test_api import BaseAPITest

# Sans CELERY_BROKER_URL, settings.py met CELERY_TASK_ALWAYS_EAGER : les tâches s'exécutent dans le test.
# Les e-mails partent dans mail.outbox (Django remplace le backend pendant les tests).


class NotificationTests(BaseAPITest):
    def decider(self, corps):
        client = self.client_pour(self.valideur)
        with self.captureOnCommitCallbacks(execute=True):  # TestCase ne valide jamais : on joue les on_commit
            return client.patch(f"/api/demandes/{self.d1.pk}", corps, format="json")

    def test_une_validation_envoie_un_email(self):
        self.assertEqual(self.decider({"statut": "validee"}).status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ["y@example.dz"])
        self.assertIn("validée", mail.outbox[0].subject)

    def test_un_rejet_envoie_le_motif(self):
        self.decider({"statut": "rejetee", "motifRejet": "Pièce justificative manquante"})
        self.assertIn("Pièce justificative manquante", mail.outbox[0].body)

    def test_la_tache_part_apres_le_commit_avec_un_id(self):
        client = self.client_pour(self.valideur)
        with mock.patch("demandes.serializers.notifier_decision.delay") as delay:
            with self.captureOnCommitCallbacks(execute=False) as callbacks:
                client.patch(f"/api/demandes/{self.d1.pk}", {"statut": "validee"}, format="json")
            delay.assert_not_called()  # rien avant le commit
            for cb in callbacks:
                cb()
        delay.assert_called_once_with(str(self.d1.pk))

    def test_pas_d_email_pour_une_demande_non_decidee(self):
        self.assertEqual(notifier_decision.apply(args=[str(self.d1.pk)]).get(), "ignorée")
        self.assertEqual(mail.outbox, [])

    def test_smtp_absent_la_tache_reessaie(self):
        self.d1.statut = "validee"
        self.d1.save()
        with mock.patch("demandes.tasks.send_mail", side_effect=ConnectionRefusedError) as envoi:
            with mock.patch.object(notifier_decision, "retry", wraps=notifier_decision.retry) as retry:
                with self.assertRaises(Exception):
                    notifier_decision.apply(args=[str(self.d1.pk)], throw=True)
        self.assertTrue(envoi.called)
        self.assertTrue(retry.called)


class ExportTests(BaseAPITest):
    def setUp(self):
        self.dossier = tempfile.TemporaryDirectory()
        self.reglages = override_settings(MEDIA_ROOT=Path(self.dossier.name))
        self.reglages.enable()

    def tearDown(self):
        self.reglages.disable()
        self.dossier.cleanup()

    def test_export_reserve_aux_valideurs(self):
        self.assertEqual(self.client_pour(self.agent).post("/api/demandes/export").status_code, 403)

    def test_export_repond_202_et_produit_le_fichier(self):
        r = self.client_pour(self.valideur).post("/api/demandes/export")
        self.assertEqual(r.status_code, 202)
        fichiers = list((Path(self.dossier.name) / "exports").glob("*.csv"))
        self.assertEqual(len(fichiers), 1)
        self.assertEqual(len(fichiers[0].read_text(encoding="utf-8").splitlines()), 1 + Demande.objects.count())

    def test_suivi_d_une_tache_terminee(self):
        fini = mock.Mock(state="SUCCESS", result={"fichier": "demandes_x.csv", "lignes": 2})
        fini.successful.return_value = True
        with mock.patch("demandes.views.AsyncResult", return_value=fini):
            r = self.client_pour(self.valideur).get("/api/taches/3d113f1d-13dd-45f0-9707-b9b64b1de1fc")
        self.assertEqual(r.data["etat"], "SUCCESS")
        self.assertEqual(r.data["telechargement"], "/api/exports/demandes_x.csv")

    def test_telechargement_protege(self):
        dossier = Path(self.dossier.name) / "exports"
        dossier.mkdir()
        (dossier / "demandes_x.csv").write_text("id\n", encoding="utf-8")
        self.assertEqual(self.client_pour(self.valideur).get("/api/exports/demandes_x.csv").status_code, 200)
        self.assertEqual(self.client_pour(self.agent).get("/api/exports/demandes_x.csv").status_code, 403)
        self.assertEqual(self.client_pour(self.valideur).get("/api/exports/..%2F..%2Fsecret").status_code, 404)

    def test_purge_supprime_seulement_les_vieux_exports(self):
        dossier = Path(self.dossier.name) / "exports"
        dossier.mkdir()
        vieux, recent = dossier / "demandes_vieux.csv", dossier / "demandes_recent.csv"
        vieux.write_text("x")
        recent.write_text("x")
        deux_jours = time.time() - 2 * 86400
        os.utime(vieux, (deux_jours, deux_jours))
        purger_exports()
        self.assertFalse(vieux.exists())
        self.assertTrue(recent.exists())


class RelanceTests(BaseAPITest):
    def test_relance_previent_les_valideurs(self):
        self.valideur.email = "v@example.dz"
        self.valideur.save()
        Demande.objects.filter(pk=self.d1.pk).update(date_depot="2020-01-01")
        self.assertIn("1 demandes en attente", relancer_demandes_en_attente())
        self.assertEqual(mail.outbox[0].to, ["v@example.dz"])
