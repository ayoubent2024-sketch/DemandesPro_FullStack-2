from django.contrib.auth.models import Group, User
from django.test import TestCase
from rest_framework.test import APIClient

from demandes.models import Demande


class BaseAPITest(TestCase):
    @classmethod
    def setUpTestData(cls):
        valideurs = Group.objects.create(name="valideur")
        cls.agent = User.objects.create_user("agent", password="secret-123")
        cls.autre_agent = User.objects.create_user("autre", password="secret-123")
        cls.valideur = User.objects.create_user("valideur", password="secret-123")
        cls.valideur.groups.add(valideurs)
        cls.d1 = Demande.objects.create(titre="Bourse scolaire", demandeur="Yacine", email="y@example.dz", statut="soumise", cree_par=cls.agent)
        cls.d2 = Demande.objects.create(titre="Prêt social", demandeur="Karim", email="k@example.dz", statut="validee", cree_par=cls.agent)

    def client_pour(self, user):
        client = APIClient()
        client.force_authenticate(user)
        return client


class AuthTests(BaseAPITest):
    def test_liste_refusee_sans_jeton(self):
        self.assertEqual(APIClient().get("/api/demandes").status_code, 401)

    def test_obtenir_un_jeton_puis_lire_le_profil(self):
        client = APIClient()
        r = client.post("/api/auth/token", {"username": "valideur", "password": "secret-123"}, format="json")
        self.assertEqual(r.status_code, 200)
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {r.data['access']}")
        moi = client.get("/api/auth/moi")
        self.assertEqual(moi.data, {"nom": "valideur", "role": "valideur"})

    def test_mauvais_mot_de_passe(self):
        r = APIClient().post("/api/auth/token", {"username": "agent", "password": "faux"}, format="json")
        self.assertEqual(r.status_code, 401)


class LectureTests(BaseAPITest):
    def test_format_compatible_avec_l_interface_typescript(self):
        r = self.client_pour(self.agent).get(f"/api/demandes/{self.d1.id}")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(set(r.data), {"id", "titre", "demandeur", "email", "statut", "priorite", "dateDepot", "montant", "description", "motifRejet"})

    def test_filtre_par_statut(self):
        r = self.client_pour(self.agent).get("/api/demandes", {"statut": "soumise"})
        self.assertEqual([d["titre"] for d in r.data], ["Bourse scolaire"])

    def test_recherche(self):
        r = self.client_pour(self.agent).get("/api/demandes", {"search": "karim"})
        self.assertEqual([d["titre"] for d in r.data], ["Prêt social"])


class CreationTests(BaseAPITest):
    def test_un_agent_depose_une_demande(self):
        r = self.client_pour(self.agent).post(
            "/api/demandes", {"titre": "Aide au transport", "demandeur": "Moi", "email": "moi@example.dz", "statut": "soumise", "montant": 5000}, format="json"
        )
        self.assertEqual(r.status_code, 201)
        self.assertEqual(Demande.objects.get(id=r.data["id"]).cree_par, self.agent)

    def test_titre_trop_court_refuse(self):
        r = self.client_pour(self.agent).post("/api/demandes", {"titre": "Abc", "demandeur": "Moi", "email": "moi@example.dz"}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertIn("titre", r.data)

    def test_un_agent_ne_peut_pas_creer_une_demande_deja_validee(self):
        r = self.client_pour(self.agent).post(
            "/api/demandes", {"titre": "Triche évidente", "demandeur": "Moi", "email": "moi@example.dz", "statut": "validee"}, format="json"
        )
        self.assertEqual(r.status_code, 400)


class ValidationTests(BaseAPITest):
    def test_un_agent_ne_peut_pas_valider(self):
        r = self.client_pour(self.agent).patch(f"/api/demandes/{self.d1.id}", {"statut": "validee"}, format="json")
        self.assertEqual(r.status_code, 400)
        self.d1.refresh_from_db()
        self.assertEqual(self.d1.statut, "soumise")

    def test_un_agent_ne_modifie_pas_la_demande_d_un_autre(self):
        r = self.client_pour(self.autre_agent).patch(f"/api/demandes/{self.d1.id}", {"titre": "Titre modifié"}, format="json")
        self.assertEqual(r.status_code, 403)

    def test_un_valideur_valide_et_la_trace_est_gardee(self):
        r = self.client_pour(self.valideur).patch(f"/api/demandes/{self.d1.id}", {"statut": "validee"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.d1.refresh_from_db()
        self.assertEqual(self.d1.statut, "validee")
        self.assertEqual(self.d1.traitee_par, self.valideur)
        self.assertIsNotNone(self.d1.traitee_le)

    def test_une_demande_traitee_ne_revient_pas_en_arriere(self):
        r = self.client_pour(self.valideur).patch(f"/api/demandes/{self.d2.id}", {"statut": "rejetee"}, format="json")
        self.assertEqual(r.status_code, 400)
