"""B1 (textile v2) — famille de mode de paiement : `cash | mobile_money | other`.

Orange Money, MTN Mobile Money et « Mobile Money » forment la famille `mobile_money` (filtres et
totaux) ; chaque mode garde son nom réel. Les boutiques Textile reçoivent « Mobile Money ».
"""

import pytest

from app.domain.profiles.apparel import APPAREL, TEXTILE
from app.domain.profiles.motos import MOTOS
from app.domain.shared.errors import ValidationFailed
from app.domain.shops.payment_mode import PaymentModeDetails
from app.domain.shops.values import PaymentModeFamily

CASH, MOBILE, OTHER = (
    PaymentModeFamily.CASH,
    PaymentModeFamily.MOBILE_MONEY,
    PaymentModeFamily.OTHER,
)


def test_family_defaults_to_other_and_is_kept_in_scalars() -> None:
    plain = PaymentModeDetails(name="Wave", reference_required=False)
    assert plain.family is OTHER
    mobile = PaymentModeDetails(name="Momo", reference_required=True, family="mobile_money")  # type: ignore[arg-type]
    assert mobile.family is MOBILE
    assert mobile.scalars()["family"] == "mobile_money"


def test_unknown_family_is_refused() -> None:
    with pytest.raises(ValidationFailed) as refused:
        PaymentModeDetails(name="Wave", reference_required=False, family="crypto")  # type: ignore[arg-type]
    assert refused.value.details == {"field": "family"}


def test_default_modes_carry_their_family() -> None:
    families = {mode.name: mode.family for mode in MOTOS.payment_modes}
    assert families == {
        "Espèces": CASH,
        "Orange Money": MOBILE,
        "MTN Mobile Money": MOBILE,
        "Virement": OTHER,
        "Chèque": OTHER,
        "Autre": OTHER,
    }
    assert APPAREL.payment_modes == MOTOS.payment_modes


def test_textile_also_offers_mobile_money_after_mtn() -> None:
    names = [mode.name for mode in TEXTILE.payment_modes]
    assert names == [
        "Espèces",
        "Orange Money",
        "MTN Mobile Money",
        "Mobile Money",
        "Virement",
        "Chèque",
        "Autre",
    ]
    added = TEXTILE.payment_modes[3]
    assert (added.family, added.reference_required) == (MOBILE, True)
