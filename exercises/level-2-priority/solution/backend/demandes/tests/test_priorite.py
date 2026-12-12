"""Exercice niveau 2 : le champ priorité, de bout en bout."""
from demandes.models import Demande
from demandes.tests.test_api import BaseAPITest


class PrioriteTests(BaseAPITest):
    def test_normale_par_defaut(self):
        r = self.client_pour(self.agent).post(
            "/api/demandes", {"titre": "Aide au transport", "demandeur": "Moi", "email": "moi@example.dz"}, format="json"
        )
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.data["priorite"], "normale")

    def test_creer_une_demande_haute(self):
        r = self.client_pour(self.agent).post(
            "/api/demandes", {"titre": "Aide urgente santé", "demandeur": "Moi", "email": "moi@example.dz", "priorite": "haute"}, format="json"
        )
        self.assertEqual(r.data["priorite"], "haute")

    def test_valeur_inconnue_refusee(self):
        r = self.client_pour(self.agent).post(
            "/api/demandes", {"titre": "Aide au transport", "demandeur": "Moi", "email": "moi@example.dz", "priorite": "urgentissime"}, format="json"
        )
        self.assertEqual(r.status_code, 400)
        self.assertIn("priorite", r.data)

    def test_filtrer_par_priorite(self):
        Demande.objects.filter(pk=self.d1.pk).update(priorite="haute")
        r = self.client_pour(self.agent).get("/api/demandes", {"priorite": "haute"})
        self.assertEqual([d["titre"] for d in r.data], ["Bourse scolaire"])
