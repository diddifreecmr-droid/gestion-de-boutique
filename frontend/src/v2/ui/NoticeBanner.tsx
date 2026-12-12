import { CircleCheck } from "lucide-react";
import { requireText } from "../../shared/ui/controlClasses";

export interface Notice {
  title: string;
  detail: string;
}

/**
 * Message de retour après une action réussie (Figma « Message », P4, P8 bis) : annoncé
 * (role=status), teinte primary, pictogramme CircleCheck.
 */
export function NoticeBanner({ notice }: { notice: Notice }) {
  requireText("NoticeBanner", "title", notice.title);
  return (
    <div role="status" className="flex items-start gap-3 rounded-lg bg-primary-soft px-4 py-3">
      <CircleCheck aria-hidden="true" className="size-6 shrink-0 text-primary" />
      <p className="m-0 flex flex-col">
        <span className="text-label font-semibold text-primary">{notice.title}</span>
        <span className="text-body text-text">{notice.detail}</span>
      </p>
    </div>
  );
}
