from django.test import TestCase, override_settings

PREFLIGHT = {
    "HTTP_ACCESS_CONTROL_REQUEST_METHOD": "GET",
    "HTTP_ACCESS_CONTROL_REQUEST_HEADERS": "authorization",
}


@override_settings(CORS_ALLOWED_ORIGINS=["https://portail.example.dz"])
class CorsTests(TestCase):
    def test_origine_autorisee_recoit_l_en_tete(self):
        r = self.client.options("/api/demandes", HTTP_ORIGIN="https://portail.example.dz", **PREFLIGHT)
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r["Access-Control-Allow-Origin"], "https://portail.example.dz")
        self.assertIn("authorization", r["Access-Control-Allow-Headers"])

    def test_autre_origine_ne_recoit_rien(self):
        r = self.client.options("/api/demandes", HTTP_ORIGIN="https://evil.example", **PREFLIGHT)
        self.assertNotIn("Access-Control-Allow-Origin", r)

    def test_le_port_compte(self):
        r = self.client.get("/api/demandes", HTTP_ORIGIN="https://portail.example.dz:8443")
        self.assertNotIn("Access-Control-Allow-Origin", r)

    def test_nom_du_fichier_lisible_par_le_javascript(self):
        r = self.client.get("/api/demandes", HTTP_ORIGIN="https://portail.example.dz")
        self.assertEqual(r["Access-Control-Expose-Headers"], "Content-Disposition")


class CorsParDefautTests(TestCase):
    def test_aucune_origine_autorisee_par_defaut(self):
        r = self.client.options("/api/demandes", HTTP_ORIGIN="http://localhost:4200", **PREFLIGHT)
        self.assertNotIn("Access-Control-Allow-Origin", r)
