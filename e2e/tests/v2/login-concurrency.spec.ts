/**
 * Défaut trouvé par les parcours v2 (Q1) : deux connexions **simultanées** du même compte (deux
 * téléphones de la boutique, ou un double appui) — la seconde échoue en 409 `VERSION_CONFLICT`
 * (« L'élément a été modifié entre-temps ») au lieu d'ouvrir une seconde session.
 * Cause : `Login.execute` lit le compte, hache/vérifie le code, puis `uow.users.update(user)`
 * (backend/app/application/identity/use_cases/login.py:98-100) avec contrôle de version.
 */
import { randomBytes } from "node:crypto";
import { expect, test } from "../../fixtures/seed";
import { API_PREFIX, BACKEND_URL } from "../../support/env";
import { withAccountLock } from "../../support/loginLock";

/** UUIDv7 (exigé par `X-Device-Id`) : 48 bits d'horodatage, version 7, variante RFC 4122. */
function uuidV7(): string {
  const bytes = randomBytes(16);
  bytes.writeUIntBE(Date.now(), 0, 6);
  bytes[6] = 0x70 | (bytes[6]! & 0x0f);
  bytes[8] = 0x80 | (bytes[8]! & 0x3f);
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

test("connexions simultanées du même compte : toutes acceptées", async ({ request, textileShop }) => {
  test.fail(
    true,
    "BUG : login concurrent du même compte → 409 VERSION_CONFLICT " +
      "(backend/app/application/identity/use_cases/login.py:98-100).",
  );
  const statuses = await withAccountLock(textileShop.sellerPhone, () =>
    Promise.all(
      Array.from({ length: 4 }, () =>
        request
          .post(`${BACKEND_URL}${API_PREFIX}/auth/login`, {
            headers: { "X-Device-Id": uuidV7() },
            data: { phone: textileShop.sellerPhone, pin: textileShop.sellerPin },
          })
          .then((response) => response.status()),
      ),
    ),
  );
  expect(statuses).toEqual([200, 200, 200, 200]);
});
