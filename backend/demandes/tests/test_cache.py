from unittest import mock

from django.core.cache import cache
from redis.exceptions import ConnectionError as RedisConnectionError
from rest_framework.test import APIClient

from demandes.models import Demande

from .test_api import BaseAPITest

URL = "/api/demandes/statistiques"


class StatistiquesCacheTests(BaseAPITest):
    def setUp(self):
        cache.clear()  # les tests partagent le même cache en mémoire

    def test_les_chiffres_sont_corrects(self):
        r = self.client_pour(self.valideur).get(URL)
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["total"], 2)
        self.assertEqual(r.data["parStatut"], {"soumise": 1, "validee": 1})

    def test_le_second_appel_vient_du_cache(self):
        client = self.client_pour(self.valideur)
        client.get(URL)
        Demande.objects.filter(pk=self.d1.pk).update(statut="rejetee")  # update() ne déclenche aucun signal
        self.assertEqual(client.get(URL).data["parStatut"], {"soumise": 1, "validee": 1})

    def test_une_creation_invalide_le_cache(self):
        client = self.client_pour(self.agent)
        self.assertEqual(client.get(URL).data["total"], 2)
        # TestCase ne valide jamais la transaction : on exécute nous-mêmes les on_commit.
        with self.captureOnCommitCallbacks(execute=True):
            r = client.post(URL.replace("/statistiques", ""), {"titre": "Aide rentrée", "demandeur": "Lina", "email": "l@example.dz"}, format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(client.get(URL).data["total"], 3)

    def test_sans_redis_les_statistiques_restent_disponibles(self):
        with mock.patch("demandes.views.cache.get_or_set", side_effect=RedisConnectionError):
            r = self.client_pour(self.valideur).get(URL)
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["total"], 2)

    def test_sans_redis_une_creation_reste_un_succes(self):
        client = self.client_pour(self.agent)
        with mock.patch("demandes.signals.cache.delete", side_effect=RedisConnectionError):
            with self.captureOnCommitCallbacks(execute=True):
                r = client.post("/api/demandes", {"titre": "Aide rentrée", "demandeur": "Lina", "email": "l@example.dz"}, format="json")
        self.assertEqual(r.status_code, 201)


class LimiteConnexionTests(BaseAPITest):
    def setUp(self):
        cache.clear()

    def tentative(self):
        return APIClient().post("/api/auth/token", {"username": "agent", "password": "faux"}, format="json").status_code

    def test_sixieme_tentative_refusee(self):
        codes = [self.tentative() for _ in range(6)]
        self.assertEqual(codes, [401] * 5 + [429])

    def test_sans_redis_la_connexion_reste_possible(self):
        with mock.patch("rest_framework.throttling.SimpleRateThrottle.allow_request", side_effect=RedisConnectionError):
            r = APIClient().post("/api/auth/token", {"username": "agent", "password": "secret-123"}, format="json")
        self.assertEqual(r.status_code, 200)
