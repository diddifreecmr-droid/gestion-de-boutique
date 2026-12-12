"""Prix d'une ligne de vente saisi au **prix unitaire** ou au **total de ligne** (Textile v2, T3).

Le vendeur saisit l'un ou l'autre (parcours « Nouvelle vente », § 3 bis) :

- prix unitaire seul : total = quantité x prix, arrondi au franc demi vers le haut (T04) ;
- total de ligne seul : le total est **conservé tel quel** (10 000 F pour 3 m restent 10 000 F,
  jamais 9 999) ; le prix unitaire est **dérivé** pour l'affichage (total / quantité, arrondi
  demi vers le haut) ;
- les deux : ils doivent concorder (quantité x prix arrondi = total), sinon refus ;
- aucun des deux : refus (échec explicite, jamais de prix supposé).
"""

from dataclasses import dataclass
from decimal import Decimal

from app.domain.sales.lines import round_franc
from app.domain.shared.errors import ValidationFailed
from app.domain.shared.money import Money


@dataclass(frozen=True, slots=True, kw_only=True)
class LinePrice:
    unit_price: Money
    entered_total: Money | None = None
    """Total saisi par le vendeur, conservé exactement ; `None` : total calculé."""

    def total_for(self, quantity: Decimal) -> Money:
        """Total de la ligne : le total saisi, sinon quantité x prix arrondi (T04)."""
        if self.entered_total is not None:
            return self.entered_total
        return round_franc(quantity * self.unit_price.amount)


def derived_unit_price(quantity: Decimal, total: Money) -> Money:
    """Prix unitaire d'affichage : total / quantité, arrondi au franc demi vers le haut."""
    if quantity <= 0:
        msg = "Quantité nulle ou négative : prix unitaire non dérivable"
        raise ValidationFailed(msg, details={"field": "lines.quantity"})
    return round_franc(Decimal(total.amount) / quantity)


def line_price(quantity: Decimal, *, unit_price: int | None, line_total: int | None) -> LinePrice:
    """Prix d'une ligne d'après la saisie (`unit_price` et/ou `line_total`)."""
    if line_total is None:
        if unit_price is None:
            msg = "Prix unitaire ou total de ligne requis"
            raise ValidationFailed(msg, details={"field": "lines.unit_price"})
        return LinePrice(unit_price=Money.entry(unit_price, "lines.unit_price"))
    total = Money.entry(line_total, "lines.line_total")
    if unit_price is None:
        return LinePrice(unit_price=derived_unit_price(quantity, total), entered_total=total)
    unit = Money.entry(unit_price, "lines.unit_price")
    computed = round_franc(quantity * unit.amount)
    if computed != total:
        msg = "Total de ligne différent de quantité x prix unitaire"
        raise ValidationFailed(
            msg,
            details={
                "field": "lines.line_total",
                "line_total": total.amount,
                "computed": computed.amount,
            },
        )
    return LinePrice(unit_price=unit, entered_total=total)
