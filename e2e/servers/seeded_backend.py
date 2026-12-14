"""Backend jetable des tests E2E, **amorcé dans le processus** (persistance mémoire).

Lancé par `playwright.config.ts` : `uv run --project ../backend python ../e2e/servers/seeded_backend.py
--port 8100 --seed-file <chemin>`. Refuse de tourner hors `ENVIRONMENT=test` + mémoire.

1. assemble l'application comme `uvicorn app.bootstrap.container:build_app --factory`, mais avec
   un noyau dont l'horloge rejouée (`ReplayClock`, exigée par le jeu de démonstration) devient
   l'horloge système une fois l'amorçage fini (`LiveReplayClock`) ;
2. crée l'administrateur plateforme (mot de passe aléatoire, jamais écrit) puis joue le jeu de
   démonstration (`app.bootstrap.seed_demo`) sur ce même noyau ;
3. donne au gérant et à une employée de « Démo Tissus » un code **aléatoire** définitif
   (`change_secret` : plus de changement forcé à la connexion) ;
4. écrit ces comptes en JSON dans `--seed-file` (hors dépôt), puis sert uvicorn.
Toute erreur arrête le démarrage (fail-fast) : Playwright voit le serveur absent.
"""

import argparse
import json
import secrets
import sys
from datetime import UTC, datetime
from pathlib import Path

import uvicorn

import app.bootstrap.container as container
from app.bootstrap.admin_cli import create_platform_admin
from app.bootstrap.config import Environment, PersistenceBackend, Settings, load_settings
from app.bootstrap.core import Core
from app.bootstrap.identity import IdentityModule, build_identity
from app.bootstrap.seed_demo.seed import seed_demo
from app.bootstrap.seed_demo.services import ReplayClock
from app.bootstrap.seed_demo.textile import TEXTILE_PLAN
from app.domain.identity.credentials import pin_weakness
from app.domain.identity.phone import PhoneNumber

ADMIN_PHONE = "699000000"


class LiveReplayClock(ReplayClock):
    """Horloge rejouée pendant l'amorçage, puis horloge système (`go_live`)."""

    def __init__(self) -> None:
        super().__init__(datetime.now(UTC))
        self._live = False

    def go_live(self) -> None:
        self._live = True

    def now(self) -> datetime:
        return datetime.now(UTC) if self._live else super().now()


def _random_pin(phone: PhoneNumber) -> str:
    for _ in range(100):
        pin = f"{secrets.randbelow(1_000_000):06d}"
        if pin_weakness(pin, phone) is None:
            return pin
    msg = "Aucun code aléatoire acceptable en 100 tirages"
    raise RuntimeError(msg)


def _set_random_pin(identity: IdentityModule, phone: str) -> str:
    parsed = PhoneNumber.parse(phone)
    pin = _random_pin(parsed)
    with identity.uow_factory() as uow:
        user = uow.users.find_by_phone(parsed)
        if user is None:
            msg = f"Compte amorcé introuvable : {phone}"
            raise RuntimeError(msg)
        user.change_secret(identity.hasher.hash(pin), identity.clock.now())
        uow.users.update(user)
        uow.commit()
    return pin


def _textile_shop_id(identity: IdentityModule) -> str:
    found = [s for s in identity.core.catalog.list_all() if s.name == TEXTILE_PLAN.name]
    if len(found) != 1:
        msg = f"Boutique « {TEXTILE_PLAN.name} » : {len(found)} trouvée(s), 1 attendue"
        raise RuntimeError(msg)
    return str(found[0].shop_id)


def _seed(settings: Settings, core: Core, clock: LiveReplayClock) -> dict[str, object]:
    identity = build_identity(settings, core=core)
    password = f"E2e-{secrets.token_urlsafe(18)}"
    create_platform_admin(identity, phone=ADMIN_PHONE, name="Admin E2E", password=password)
    report = seed_demo(identity, ADMIN_PHONE)
    if TEXTILE_PLAN.name not in report.created:
        msg = f"Amorçage : « {TEXTILE_PLAN.name} » non créée ({report.created})"
        raise RuntimeError(msg)
    clock.go_live()
    owner, seller = TEXTILE_PLAN.owner, TEXTILE_PLAN.sellers[0]
    return {
        "textile": {
            "shopId": _textile_shop_id(identity),
            "ownerName": owner.name,
            "ownerPhone": owner.phone,
            "ownerPin": _set_random_pin(identity, owner.phone),
            "sellerName": seller.name,
            "sellerPhone": seller.phone,
            "sellerPin": _set_random_pin(identity, seller.phone),
        }
    }


def build_seeded_app(seed_file: Path):  # noqa: ANN201 — FastAPI, type laissé à uvicorn
    settings = load_settings()
    if settings.ENVIRONMENT is not Environment.TEST:
        msg = f"seeded_backend : ENVIRONMENT=test exigé (reçu {settings.ENVIRONMENT})"
        raise RuntimeError(msg)
    if settings.persistence_backend is not PersistenceBackend.MEMORY:
        msg = "seeded_backend : PERSISTENCE_BACKEND=memory exigé"
        raise RuntimeError(msg)
    clock = LiveReplayClock()
    original = container.build_core
    built: list[Core] = []

    def build_core_once(settings_: Settings, _clock: object) -> Core:
        if built:
            msg = "seeded_backend : noyau assemblé deux fois"
            raise RuntimeError(msg)
        built.append(original(settings_, clock))
        return built[0]

    container.build_core = build_core_once
    try:
        app = container.build_app()
    finally:
        container.build_core = original
    accounts = _seed(settings, built[0], clock)
    seed_file.parent.mkdir(parents=True, exist_ok=True)
    seed_file.write_text(json.dumps(accounts, ensure_ascii=False), encoding="utf-8")
    return app


def main() -> int:
    parser = argparse.ArgumentParser(description="Backend E2E amorcé (mémoire).")
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--seed-file", type=Path, required=True)
    args = parser.parse_args()
    args.seed_file.unlink(missing_ok=True)
    app = build_seeded_app(args.seed_file)
    uvicorn.run(app, host="127.0.0.1", port=args.port, log_level="warning")
    return 0


if __name__ == "__main__":
    sys.exit(main())
