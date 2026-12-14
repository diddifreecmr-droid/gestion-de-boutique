import type { Load } from "../../features/stock/useLoad";
import { formatMoney } from "../../shared/format";
import { Skeleton } from "../../shared/ui";
import { DUE_LABEL, DUE_LOADING, DUE_UNAVAILABLE } from "./creditText";

/** Carte « Reste à payer » du client choisi (Figma V2 « Reste du client »). */
export function DueCard({ load }: { load: Load<number> }) {
  if (load.status === "loading") return <Skeleton lines={1} label={DUE_LOADING} />;
  return (
    <p className="m-0 flex items-baseline justify-between gap-4 rounded-lg bg-surface p-4 shadow-card">
      {load.status === "ready" ? (
        <>
          <span className="text-body text-text-muted">{DUE_LABEL}</span>
          <strong className="text-lead font-bold tabular-nums text-credit-text">
            {formatMoney(load.value)}
          </strong>
        </>
      ) : (
        <span className="text-body text-text-muted">{DUE_UNAVAILABLE}</span>
      )}
    </p>
  );
}
