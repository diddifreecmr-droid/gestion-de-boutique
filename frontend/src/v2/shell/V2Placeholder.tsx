import { requireText } from "../../shared/ui/controlClasses";

/** Écran v2 pas encore construit : titre seul (remplacé par les tâches suivantes du plan). */
export function V2Placeholder({ title }: { title: string }) {
  requireText("V2Placeholder", "title", title);
  return (
    <section className="flex flex-col gap-2">
      <h1 className="m-0 text-title font-bold text-text">{title}</h1>
      <p className="m-0 text-body text-text-muted">Écran en construction (interface v2).</p>
    </section>
  );
}
