import { Banknote, Clock, TriangleAlert } from "lucide-react";
import { useNavigate } from "react-router";
import type { Dashboard } from "../../core/gateways/reportingContract";
import { useModules } from "../../core/profile/modulesContext";
import { DASHBOARD_MODULE } from "../../features/dashboard/dashboardModule";
import { FIGURES_OFFLINE } from "../../features/dashboard/FiguresOffline";
import { formatMoney } from "../../shared/format";
import { ListCard, ListCardRow } from "../../shared/ui";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { StatTile, StatTileRow } from "../ui/StatTile";
import { HomePending } from "./HomePending";
import type { Noun } from "../profile/v2Profile";
import { useV2Profile } from "../profile/v2ProfileContext";
import { attentionText, rupturesText } from "./homeText";
import type { StockWatch } from "./stockAlerts";
import type { HomeLoad, Load } from "./useHomeLoad";

export const FIGURES_FAILED = "Chiffres du jour indisponibles";
/** Tuile « À recevoir » quand le module des créances est éteint (bloc `null`). */
export const RECEIVABLES_OFF = "Non suivi";
/** Tuile « Ruptures » quand le stock ne se lit pas (la section au-dessus dit pourquoi). */
export const RUPTURES_UNAVAILABLE = "Indisponible";

function attentionOf(load: Load<Dashboard>): string {
  switch (load.status) {
    case "ready":
      return attentionText(load.value);
    case "loading":
      return "Lecture…";
    case "offline":
      return FIGURES_OFFLINE;
    case "failed":
      return `${FIGURES_FAILED} : ${load.error.message}`;
  }
}

/**
 * Ligne « Tableau de bord » (Figma A1) : ouvre le tableau de bord v2 et rappelle ce qui demande
 * attention. Absente si le module `dashboard` n'est pas actif (aucun point d'entrée, § 15.1).
 */
export function DashboardRow({ shopId, load }: { shopId: string; load: Load<Dashboard> }) {
  const navigate = useNavigate();
  const modules = useModules();
  if (!modules.has(DASHBOARD_MODULE)) return null;
  return (
    <ListCard label="Tableau de bord">
      <ListCardRow
        title="Tableau de bord"
        subtitle={attentionOf(load)}
        badge={<span className="text-lead font-semibold text-primary">Ouvrir</span>}
        onOpen={() => void navigate(v2Path(shopId, V2_SEGMENTS.dashboard))}
      />
    </ListCard>
  );
}

function rupturesOf(stock: Load<StockWatch>, item: Noun): string {
  if (stock.status === "ready") return rupturesText(stock.value.out, item);
  return stock.status === "loading" ? "Lecture…" : RUPTURES_UNAVAILABLE;
}

/**
 * Tuiles du bas de page (gérant) : Encaissé et À recevoir viennent du tableau du jour, Ruptures
 * de la matrice de stock. Sans tableau : l'état d'attente, avec « Réessayer ».
 */
export function StatTiles({
  figures,
  stock,
}: {
  figures: HomeLoad<Dashboard>;
  stock: Load<StockWatch>;
}) {
  const { item } = useV2Profile();
  if (figures.load.status !== "ready") {
    return (
      <HomePending
        load={figures.load}
        retry={figures.retry}
        label="Lecture des chiffres du jour…"
        offlineMessage={FIGURES_OFFLINE}
        failedMessage={FIGURES_FAILED}
      />
    );
  }
  const dashboard = figures.load.value;
  const due =
    dashboard.receivables === null ? RECEIVABLES_OFF : formatMoney(dashboard.receivables.total_due);
  return (
    <StatTileRow label="Chiffres du jour">
      <StatTile
        icon={Banknote}
        tone="success"
        label="Encaissé"
        value={formatMoney(dashboard.summary.collected.value)}
      />
      <StatTile icon={Clock} tone="warning" label="À recevoir" value={due} />
      <StatTile
        icon={TriangleAlert}
        tone="danger"
        label="Ruptures"
        value={rupturesOf(stock, item)}
      />
    </StatTileRow>
  );
}
