/**
 * Règles d'affichage et de saisie des déplacements (deplacements.md), sans React : ordre de la
 * liste, lignes « départ → arrivée », brouillon de création (nombre limité au stock du départ)
 * et nombres reçus pré-remplis à ce qui reste en route.
 */
import { formatDate } from "../../shared/format";
import { countAmount, type CountNoun } from "../profile/amounts";
import type { Transfer, TransferStatus } from "./transferDeps";

/** Ordre des groupes de la liste : En route en haut, puis Reçu en partie, Reçu, Annulé. */
export const STATUS_ORDER: readonly TransferStatus[] = [
  "in_transit",
  "partially_received",
  "received",
  "cancelled",
];

export interface TransferGroup {
  status: TransferStatus;
  items: Transfer[];
}

/** Groupes non vides, dans l'ordre ; l'ordre du serveur (plus récent d'abord) est gardé. */
export function groupTransfers(transfers: readonly Transfer[]): TransferGroup[] {
  return STATUS_ORDER.map((status) => ({
    status,
    items: transfers.filter((transfer) => transfer.status === status),
  })).filter((group) => group.items.length > 0);
}

/** « Garoua → Ngaoundéré ». */
export function routeTitle(transfer: Transfer): string {
  return `${transfer.from_location.name} → ${transfer.to_location.name}`;
}

/** « T-000012 · 14/12/2026 · 5 motos » (envoyées). */
export function transferSubtitle(transfer: Transfer, noun: CountNoun): string {
  const sent = countAmount(transfer.total_sent, noun);
  return `${transfer.number} · ${formatDate(transfer.created_at)} · ${sent}`;
}

/** Brouillon d'une ligne : un modèle et le nombre tapé (texte du champ). */
export interface DraftLine {
  articleId: string;
  name: string;
  count: string;
}

export interface TransferDraft {
  from: string | null;
  to: string | null;
  lines: DraftLine[];
  note: string;
}

export const EMPTY_DRAFT: TransferDraft = { from: null, to: null, lines: [], note: "" };

/** Nombre entier > 0 tapé, sinon `null`. */
export function countOf(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return value > 0 ? value : null;
}

/** Problème d'une ligne : nombre absent ou au-delà du stock du départ ; sinon `null`. */
export function lineProblem(line: DraftLine, stock: number, fromName: string): string | null {
  const count = countOf(line.count);
  if (count === null) return "Indiquez un nombre de motos (1 ou plus).";
  if (count > stock) return `Pas plus de ${String(stock)} : stock de ${fromName}.`;
  return null;
}

/** Total des nombres valides du brouillon (pied « À déplacer »). */
export function draftTotal(draft: TransferDraft): number {
  return draft.lines.reduce((sum, line) => sum + (countOf(line.count) ?? 0), 0);
}

/** Nombre reçu tapé : entier de 0 à `remaining`, sinon `null`. */
export function receivedOf(text: string, remaining: number): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return value <= remaining ? value : null;
}

/** Nombres reçus pré-remplis : ce qui reste en route, par modèle. */
export function receiptDefaults(transfer: Transfer): Record<string, string> {
  return Object.fromEntries(
    transfer.lines.map((line) => [line.article_id, String(Number(line.remaining))]),
  );
}

export function isReceivable(transfer: Transfer): boolean {
  return transfer.status === "in_transit" || transfer.status === "partially_received";
}

/** Rôles qui créent et reçoivent les déplacements (matrice : `TRANSFER_WRITE`). */
export function canMoveStock(role: string): boolean {
  return role === "owner" || role === "accountant";
}
