import { formatDate, formatMoney } from "./money";
import { diffCalendarDays, toIsoDay } from "./obligations";
import type {
  AccountUser,
  BroadcastMessage,
  BroadcastTarget,
  ObligationWithStatus,
  ReminderChannel,
  ReminderTier,
} from "./types";

/**
 * Domaine rappels automatiques (BF-12, BF-13, BF-14) et ciblage diffusion (BF-43).
 */

export interface ReminderCandidate {
  dedupeKey: string;
  userId: string;
  merchantId: string;
  obligationId: string;
  tier: ReminderTier;
  channel: ReminderChannel;
  recipient: string;
  titleFr: string;
  titleEn: string;
  messageFr: string;
  messageEn: string;
}

export function resolveTierForDays(daysUntilDue: number): ReminderTier | null {
  if (daysUntilDue === 7) return "J-7";
  if (daysUntilDue === 3) return "J-3";
  if (daysUntilDue === 1) return "J-1";
  if (daysUntilDue === -1) return "J+1";
  return null;
}

export function activeChannelsForUser(user: AccountUser): ReminderChannel[] {
  const channels: ReminderChannel[] = [];
  if (user.reminderPreferences.sms) channels.push("sms");
  if (user.reminderPreferences.push) channels.push("push");
  if (user.reminderPreferences.whatsapp) channels.push("whatsapp");
  if (user.reminderPreferences.email) channels.push("email");
  return channels;
}

/**
 * Calcule les rappels à envoyer pour une date donnée (J-7, J-3, J-1, J+1).
 * Exclut toute obligation déjà soldée et toute clé `dedupeKey` déjà envoyée (non-duplication BF-12).
 */
export function computeDueReminderCandidates(
  obligations: ObligationWithStatus[],
  user: AccountUser,
  sentDedupeKeys: Set<string>,
  asOfDate: Date = new Date(),
): ReminderCandidate[] {
  if (user.status !== "active") return [];
  const asOfIso = toIsoDay(asOfDate);
  const channels = activeChannelsForUser(user);
  if (channels.length === 0) return [];

  const candidates: ReminderCandidate[] = [];

  for (const obligation of obligations) {
    if (obligation.status === "paid") continue;
    const daysUntilDue = diffCalendarDays(obligation.dueDate, asOfIso);
    const tier = resolveTierForDays(daysUntilDue);
    if (!tier) continue;

    const amountLabelFr = formatMoney(
      obligation.remainingAmount > 0 ? obligation.remainingAmount : obligation.estimatedAmount,
      "fr",
    );
    const amountLabelEn = formatMoney(
      obligation.remainingAmount > 0 ? obligation.remainingAmount : obligation.estimatedAmount,
      "en",
    );
    const dueFr = formatDate(obligation.dueDate, "fr");
    const dueEn = formatDate(obligation.dueDate, "en");

    const titleFr =
      tier === "J+1"
        ? `Alerte retard : ${obligation.titleFr}`
        : `Rappel échéance (${tier}) : ${obligation.titleFr}`;
    const titleEn =
      tier === "J+1"
        ? `Overdue alert: ${obligation.titleEn}`
        : `Deadline reminder (${tier}): ${obligation.titleEn}`;

    const messageFr =
      tier === "J+1"
        ? `Votre échéance « ${obligation.titleFr} » prévue le ${dueFr} n'est pas soldée (reste estimé : ${amountLabelFr}).`
        : `Échéance dans ${tier.replace("J-", "")} jour(s) (${dueFr}) pour « ${obligation.titleFr} » — montant estimé : ${amountLabelFr}.`;
    const messageEn =
      tier === "J+1"
        ? `Your deadline "${obligation.titleEn}" due on ${dueEn} is unpaid (estimated balance: ${amountLabelEn}).`
        : `Due in ${tier.replace("J-", "")} day(s) (${dueEn}) for "${obligation.titleEn}" — estimated amount: ${amountLabelEn}.`;

    for (const channel of channels) {
      const dedupeKey = `${obligation.id}:${tier}:${channel}`;
      if (sentDedupeKeys.has(dedupeKey)) continue;

      const recipient =
        channel === "whatsapp"
          ? user.reminderPreferences.whatsappPhone || user.phone
          : channel === "email"
            ? user.email ?? user.phone
            : user.phone;

      candidates.push({
        dedupeKey,
        userId: user.id,
        merchantId: obligation.merchantId,
        obligationId: obligation.id,
        tier,
        channel,
        recipient,
        titleFr,
        titleEn,
        messageFr,
        messageEn,
      });
    }
  }

  return candidates;
}

/** Filtre les destinataires d'une diffusion administrateur (BF-43). */
export function resolveBroadcastRecipients(
  users: AccountUser[],
  target: BroadcastTarget,
): AccountUser[] {
  return users.filter((user) => {
    if (target.scope === "all") return user.status === "active";
    if (target.scope === "status") {
      return target.status ? user.status === target.status : true;
    }
    if (user.status !== "active") return false;
    if (target.scope === "regime") {
      return target.regime ? user.regime === target.regime : true;
    }
    if (target.scope === "city") {
      return target.city
        ? user.city.trim().toLowerCase() === target.city.trim().toLowerCase()
        : true;
    }
    return true;
  });
}

export function summarizeBroadcastChannels(
  broadcast: Pick<BroadcastMessage, "channels">,
): string {
  return broadcast.channels.join(", ").toUpperCase();
}
