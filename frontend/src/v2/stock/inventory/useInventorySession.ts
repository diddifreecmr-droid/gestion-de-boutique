import { useEffect, useRef, useState } from "react";
import { ApiError, NetworkError } from "../../../core/api/errors";
import { uuidV7 } from "../../../core/api/uuidv7";
import type { StockGateway } from "../../../core/gateways/stockContract";
import type { AppServices } from "../../../core/services/createServices";
import { asError } from "../../../features/sales/asError";
import { previewInventory, type InventoryPreview, type PreviewLine } from "./inventoryApi";
import type { RowChange } from "./inventoryCounts";
import { GLOBAL_REASON, INVENTORY_CONFLICT, INVENTORY_OFFLINE } from "./inventoryText";

export interface SessionOptions {
  shopId: string;
  gateway: StockGateway;
  services: AppServices;
  /** Lieu compté (`POST /inventories`). */
  locationId: string;
  /** Inventaire validé : les lignes réellement corrigées (aperçu du serveur). */
  onValidated: (changed: readonly PreviewLine[]) => void;
}

interface Session {
  id: string;
  version: number;
}

export type Stage =
  | { kind: "idle" }
  | { kind: "busy" }
  | { kind: "confirm"; preview: InventoryPreview; busy: boolean };

export type Notice =
  | { kind: "message"; text: string }
  /** Un inventaire est déjà ouvert dans ce lieu : le reprendre ou l'abandonner. */
  | { kind: "inProgress"; inventoryId: string | null };

const changedOnly = (preview: InventoryPreview) => preview.lines.filter((line) => line.changed);

/**
 * Enchaînement serveur de l'inventaire v2 (B7) : ouverture → aperçu (rien d'écrit) → comptages
 * → validation. **Choix : la session (`POST /inventories`) s'ouvre au moment de valider, pas à
 * l'ouverture de l'écran** — un lieu n'admet qu'un inventaire ouvert à la fois
 * (`INVENTORY_IN_PROGRESS`), et un écran fermé sans valider ne doit bloquer personne. En
 * quittant l'écran, une session encore ouverte est abandonnée. Coupure réseau et refus de
 * l'API sont dits à l'écran ; toute autre erreur est relancée (fail-fast).
 */
export function useInventorySession(options: SessionOptions) {
  const { shopId, gateway, services, locationId, onValidated } = options;
  const [stage, setStage] = useState<Stage>({ kind: "idle" });
  const [notice, setNotice] = useState<Notice | null>(null);
  const [fatal, setFatal] = useState<unknown>(null);
  const session = useRef<Session | null>(null);
  const done = useRef(false);
  const pending = useRef<readonly RowChange[]>([]);
  if (fatal !== null) throw asError(fatal);

  useEffect(
    () => () => {
      const open = session.current;
      // Sortie sans valider : la session est libérée pour les autres appareils.
      if (open !== null && !done.current) void gateway.abandonInventory(shopId, open.id, open.version);
    },
    [gateway, shopId],
  );

  const fail = (error: unknown) => {
    setStage({ kind: "idle" });
    if (error instanceof NetworkError) {
      setNotice({ kind: "message", text: INVENTORY_OFFLINE });
      return;
    }
    if (!(error instanceof ApiError)) {
      setFatal(error);
      return;
    }
    if (error.code === "INVENTORY_IN_PROGRESS") {
      const id = error.details["inventory_id"];
      if (id !== undefined && id !== null && typeof id !== "string") {
        setFatal(new Error("INVENTORY_IN_PROGRESS : inventory_id invalide"));
        return;
      }
      setNotice({ kind: "inProgress", inventoryId: id ?? null });
      return;
    }
    if (error.code === "VERSION_CONFLICT") {
      // La version connue est périmée : la prochaine validation relit l'inventaire.
      session.current = null;
      setNotice({ kind: "message", text: INVENTORY_CONFLICT });
      return;
    }
    setNotice({ kind: "message", text: error.message });
  };

  const run = (work: () => Promise<void>) => {
    setNotice(null);
    work().catch(fail);
  };

  const start = async (): Promise<Session> => {
    const open = session.current;
    if (open !== null) return open;
    const inventory = await gateway.startInventory(shopId, uuidV7(), locationId);
    session.current = { id: inventory.id, version: inventory.version };
    return session.current;
  };

  const resume = async (inventoryId: string): Promise<Session> => {
    const inventory = await gateway.inventory(shopId, inventoryId);
    session.current = { id: inventory.id, version: inventory.version };
    return session.current;
  };

  const preview = async (open: Session) => {
    const counts = pending.current.map((change) => ({
      article_id: change.row.line.articleId,
      quantity: change.counted,
    }));
    const found = await previewInventory(services, shopId, open.id, counts);
    setStage({ kind: "confirm", preview: found, busy: false });
  };

  return {
    stage,
    notice,
    /** « Valider l'inventaire (N) » : ouvre la session s'il le faut, puis l'aperçu (5 bis). */
    validate: (changes: readonly RowChange[]) => {
      if (changes.length === 0) throw new Error("Validation sans aucune ligne modifiée");
      pending.current = changes;
      setStage({ kind: "busy" });
      run(async () => {
        await preview(await start());
      });
    },
    /** Inventaire déjà ouvert : on le reprend (même id, version lue sur le serveur). */
    continueOpen: (inventoryId: string) => {
      setStage({ kind: "busy" });
      run(async () => {
        await preview(await resume(inventoryId));
      });
    },
    /** Inventaire déjà ouvert : on l'abandonne, puis on repart sur une session neuve. */
    abandonOpen: (inventoryId: string) => {
      setStage({ kind: "busy" });
      run(async () => {
        const stale = await gateway.inventory(shopId, inventoryId);
        await gateway.abandonInventory(shopId, inventoryId, stale.version);
        session.current = null;
        await preview(await start());
      });
    },
    /** « Confirmer l'inventaire » : comptages (lignes modifiées) puis validation. */
    confirm: () => {
      if (stage.kind !== "confirm") throw new Error("Confirmation sans aperçu affiché");
      const open = session.current;
      if (open === null) throw new Error("Confirmation sans session d'inventaire");
      const shown = stage.preview;
      setStage({ ...stage, busy: true });
      run(async () => {
        const saved = await gateway.saveCounts(shopId, open.id, {
          version: open.version,
          counts: pending.current.map((change) => ({
            article_id: change.row.line.articleId,
            counted: change.counted,
          })),
        });
        session.current = { id: open.id, version: saved.version };
        await gateway.validateInventory(shopId, open.id, {
          version: saved.version,
          global_reason: GLOBAL_REASON,
          uncounted_as_theoretical: true,
        });
        done.current = true;
        onValidated(changedOnly(shown));
      });
    },
    /** « Revenir corriger » : l'aperçu se ferme, la session reste ouverte pour le prochain essai. */
    dismiss: () => {
      setStage({ kind: "idle" });
    },
  };
}
