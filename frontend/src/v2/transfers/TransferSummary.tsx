import { countAmount } from "../profile/amounts";
import { nounCount } from "../profile/v2Profile";
import { useV2Profile } from "../profile/v2ProfileContext";
import { draftTotal, type TransferDraft } from "./transferLines";
import { TO_MOVE } from "./transferText";

/** Pied « À déplacer » : « 2 modèles · Garoua-Boulaï → Garoua » et le total « 5 motos ». */
export function TransferSummary(props: { draft: TransferDraft; fromName: string; toName: string }) {
  const { draft, fromName, toName } = props;
  const { counted, item } = useV2Profile();
  const route = fromName !== "" && toName !== "" ? ` · ${fromName} → ${toName}` : "";
  return (
    <section
      aria-label={TO_MOVE}
      className="flex items-center gap-4 rounded-lg bg-surface p-4 shadow-card"
    >
      <p className="m-0 flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-body font-semibold text-text">{TO_MOVE}</span>
        <span className="text-caption text-text-muted">
          {`${nounCount(draft.lines.length, item)}${route}`}
        </span>
      </p>
      <span className="text-amount font-bold tabular-nums text-primary">
        {countAmount(String(draftTotal(draft)), counted)}
      </span>
    </section>
  );
}
