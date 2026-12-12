import logging

from redis.exceptions import RedisError
from rest_framework.throttling import ScopedRateThrottle

logger = logging.getLogger(__name__)


class LimiteConnexion(ScopedRateThrottle):
    """Limite les tentatives de connexion. Si Redis tombe, on laisse passer (« fail open ») :
    les agents peuvent toujours se connecter, au prix d'une limite suspendue le temps de la panne."""

    def allow_request(self, request, view):
        try:
            return super().allow_request(request, view)
        except RedisError:
            logger.warning("Redis indisponible : limite de connexion suspendue")
            return True
