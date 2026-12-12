"""Fonctionnalité : motif de rejet obligatoire et historique des décisions."""
from demandes.models import Demande
from demandes.tests.test_api import BaseAPITest


class MotifDeRejetTests(BaseAPITest):
    def test_rejeter_sans_motif_est_refuse(self):
        r = self.client_pour(self.valideur).patch(f"/api/demandes/{self.d1.id}", {"statut": "rejetee"}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertIn("motifRejet", r.data)

    def test_motif_trop_court_refuse(self):
        r = self.client_pour(self.valideur).patch(
            f"/api/demandes/{self.d1.id}", {"statut": "rejetee", "motifRejet": "non"}, format="json"
        )
        self.assertEqual(r.status_code, 400)

    def test_rejeter_avec_motif(self):
        motif = "Justificatif de domicile manquant."
        r = self.client_pour(self.valideur).patch(
            f"/api/demandes/{self.d1.id}", {"statut": "rejetee", "motifRejet": motif}, format="json"
        )
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["motifRejet"], motif)

    def test_valider_ne_demande_pas_de_motif(self):
        r = self.client_pour(self.valideur).patch(f"/api/demandes/{self.d1.id}", {"statut": "validee"}, format="json")
        self.assertEqual(r.status_code, 200)


class HistoriqueTests(BaseAPITest):
    def test_le_depot_est_trace(self):
        r = self.client_pour(self.agent).post(
            "/api/demandes", {"titre": "Aide au transport", "demandeur": "Moi", "email": "moi@example.dz"}, format="json"
        )
        h = self.client_pour(self.agent).get(f"/api/demandes/{r.data['id']}/historique")
        self.assertEqual([(e["action"], e["auteur"]) for e in h.data], [("depot", "agent")])

    def test_une_decision_est_tracee_avec_son_commentaire(self):
        self.client_pour(self.valideur).patch(
            f"/api/demandes/{self.d1.id}", {"statut": "rejetee", "motifRejet": "Justificatif manquant."}, format="json"
        )
        h = self.client_pour(self.agent).get(f"/api/demandes/{self.d1.id}/historique")
        dernier = h.data[-1]
        self.assertEqual((dernier["action"], dernier["auteur"], dernier["commentaire"]), ("rejet", "valideur", "Justificatif manquant."))

    def test_une_modification_sans_changement_de_statut_n_est_pas_une_decision(self):
        self.client_pour(self.agent).patch(f"/api/demandes/{self.d1.id}", {"titre": "Bourse scolaire 2027"}, format="json")
        h = self.client_pour(self.agent).get(f"/api/demandes/{self.d1.id}/historique")
        self.assertEqual([e["action"] for e in h.data], [])

    def test_historique_exige_une_connexion(self):
        from rest_framework.test import APIClient
        self.assertEqual(APIClient().get(f"/api/demandes/{self.d1.id}/historique").status_code, 401)

    def test_historique_d_une_demande_inconnue(self):
        r = self.client_pour(self.agent).get("/api/demandes/00000000-0000-0000-0000-000000000000/historique")
        self.assertEqual(r.status_code, 404)
