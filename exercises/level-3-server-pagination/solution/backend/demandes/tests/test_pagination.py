"""Exercice niveau 3 : pagination serveur à la demande et statistiques agrégées."""
from demandes.models import Demande
from demandes.tests.test_api import BaseAPITest


class PaginationTests(BaseAPITest):
    @classmethod
    def setUpTestData(cls):
        super().setUpTestData()
        for i in range(10):
            Demande.objects.create(titre=f"Demande numéro {i}", demandeur="X", email="x@example.dz", statut="soumise", cree_par=cls.agent)

    def test_sans_page_un_tableau_simple(self):
        # Compatibilité : la recherche et le tableau de bord attendent toujours un tableau.
        r = self.client_pour(self.agent).get("/api/demandes")
        self.assertIsInstance(r.data, list)
        self.assertEqual(len(r.data), 12)

    def test_avec_page_une_enveloppe(self):
        r = self.client_pour(self.agent).get("/api/demandes", {"page": 1})
        self.assertEqual(set(r.data), {"count", "next", "previous", "results"})
        self.assertEqual(r.data["count"], 12)
        self.assertEqual(len(r.data["results"]), 5)

    def test_derniere_page(self):
        r = self.client_pour(self.agent).get("/api/demandes", {"page": 3})
        self.assertEqual(len(r.data["results"]), 2)
        self.assertIsNone(r.data["next"])

    def test_page_size_plafonne(self):
        r = self.client_pour(self.agent).get("/api/demandes", {"page": 1, "page_size": 1000})
        self.assertEqual(len(r.data["results"]), 12)  # max_page_size = 50 : tout tient sur une page

    def test_filtre_et_pagination_ensemble(self):
        r = self.client_pour(self.agent).get("/api/demandes", {"page": 1, "statut": "validee"})
        self.assertEqual(r.data["count"], 1)

    def test_page_hors_limites(self):
        r = self.client_pour(self.agent).get("/api/demandes", {"page": 99})
        self.assertEqual(r.status_code, 404)

    def test_stats_par_statut(self):
        r = self.client_pour(self.agent).get("/api/demandes/stats")
        self.assertEqual(r.data, {"brouillon": 0, "soumise": 11, "validee": 1, "rejetee": 0})

    def test_stats_exige_une_connexion(self):
        from rest_framework.test import APIClient
        self.assertEqual(APIClient().get("/api/demandes/stats").status_code, 401)
