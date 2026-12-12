"""Rôles applicatifs, portés par les groupes Django."""
from typing import Literal

Role = Literal["agent", "valideur", "admin"]

GROUPE_VALIDEUR = "valideur"
GROUPE_AGENT = "agent"


def role_de(user) -> Role:
    if user.is_superuser or user.is_staff:
        return "admin"
    if user.groups.filter(name=GROUPE_VALIDEUR).exists():
        return "valideur"
    return "agent"


def peut_valider(user) -> bool:
    return user.is_authenticated and role_de(user) in ("valideur", "admin")
