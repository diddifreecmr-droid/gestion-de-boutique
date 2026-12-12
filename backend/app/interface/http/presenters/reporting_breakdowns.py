"""Présentation des ventes par vendeur et des tissus les plus vendus (textile v2, B9) : aucun
calcul ici (`use_cases/sellers.py`, `reporting/top_fabrics.py`), seulement la mise en forme."""

from app.application.reporting.top_fabrics import TopItem
from app.application.reporting.use_cases.sellers import SellerFigures, SellersReport
from app.application.reporting.use_cases.top_fabrics import TopFabricsReport
from app.interface.http.presenters.reporting import period_out
from app.interface.http.schemas import reporting_breakdowns as s


def _seller(f: SellerFigures) -> s.SellerOut:
    return s.SellerOut(
        user_id=f.user_id.value,
        name=f.name,
        sales_count=f.sales_count,
        sold=f.sold,
        collected=f.collected,
    )


def sellers_response(report: SellersReport) -> s.SellersResponse:
    return s.SellersResponse(
        period=period_out(report.period),
        sellers=[_seller(f) for f in report.sellers],
        totals=s.SellerTotalsOut(
            sales_count=report.totals.sales_count,
            sold=report.totals.sold,
            collected=report.totals.collected,
        ),
    )


def _item(i: TopItem) -> s.TopFabricOut:
    return s.TopFabricOut(
        fabric=i.fabric,
        article_id=None if i.article_id is None else i.article_id.value,
        name=i.name,
        colors=i.colors,
        stock_unit=i.stock_unit.value,
        quantity=format(i.quantity.normalize(), "f"),
        sold=i.sold,
    )


def top_fabrics_response(report: TopFabricsReport) -> s.TopFabricsResponse:
    return s.TopFabricsResponse(
        period=period_out(report.period),
        limit=report.limit,
        items=[_item(i) for i in report.items],
    )
