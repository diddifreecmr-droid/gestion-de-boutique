"""Crée l'administrateur de démonstration puis amorce les trois boutiques.

Usage dans le conteneur API :

    SEED_ADMIN_PHONE=699000000 \
    SEED_ADMIN_NAME='Administrateur plateforme' \
    SEED_ADMIN_PASSWORD='mot-de-passe-temporaire' \
    python -m app.bootstrap.seed_prod

Le mot de passe reste fourni par l'environnement Portainer et n'est pas stocké dans Git.
Le script est idempotent pour l'administrateur déjà existant et pour les boutiques déjà créées.
"""

from __future__ import annotations

import os
import sys

from app.bootstrap.admin_cli import AdminCreationRefused, create_platform_admin
from app.bootstrap.config import load_settings
from app.bootstrap.identity import build_identity
from app.bootstrap.seed_demo.__main__ import print_report
from app.bootstrap.seed_demo.seed import DemoSeedRefused, seed_demo
from app.domain.identity.phone import PhoneNumber
from app.domain.shared.errors import DomainError


def main() -> int:
    phone = os.environ.get("SEED_ADMIN_PHONE", "699000000")
    name = os.environ.get("SEED_ADMIN_NAME", "Administrateur plateforme")
    password = os.environ.get("SEED_ADMIN_PASSWORD")
    if not password:
        print("SEED_ADMIN_PASSWORD est obligatoire.", file=sys.stderr)
        return 2

    identity = build_identity(load_settings())
    try:
        create_platform_admin(identity, phone=phone, name=name, password=password)
        print(f"Administrateur plateforme créé pour {PhoneNumber.parse(phone)}.")
    except AdminCreationRefused as exc:
        if "déjà inscrit" not in str(exc):
            print(f"Création de l'administrateur refusée : {exc}", file=sys.stderr)
            return 1
        print(f"Administrateur {PhoneNumber.parse(phone)} déjà présent : on continue.")
    except DomainError as exc:
        print(f"Création de l'administrateur refusée : {exc}", file=sys.stderr)
        return 1

    try:
        report = seed_demo(identity, phone)
    except (DemoSeedRefused, DomainError) as exc:
        print(f"Seed refusé : {exc}", file=sys.stderr)
        return 1
    print_report(report, dry_run=False)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
