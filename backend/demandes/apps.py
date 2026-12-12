from django.apps import AppConfig


class DemandesConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "demandes"

    def ready(self):
        from . import signals  # noqa: F401  (branche les invalidations du cache)
