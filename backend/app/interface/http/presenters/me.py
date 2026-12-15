"""Présentation de `GET /me` et `PATCH /me` (specs § 6.3) : même réponse pour les deux."""

from app.application.identity.use_cases.get_me import MeView
from app.interface.http.schemas.auth import MeResponse, ShopMembershipResponse


def me_response(view: MeView) -> MeResponse:
    return MeResponse(
        user_id=str(view.user_id),
        name=view.name,
        phone=view.phone,
        is_platform_admin=view.is_platform_admin,
        must_change_pin=view.must_change_pin,
        shops=[
            ShopMembershipResponse(shop_id=str(m.shop_id), shop_name=m.shop_name, role=m.role.value)
            for m in view.shops
        ],
    )
