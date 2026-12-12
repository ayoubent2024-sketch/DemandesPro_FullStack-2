"""Application Celery : les réglages viennent de settings.py (préfixe CELERY_), les tâches de chaque app (tasks.py)."""
import os

from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

app = Celery("demandespro")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()
