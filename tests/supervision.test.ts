import { describe, expect, it } from "vitest";
import { computeSupervisionMetrics, supervisionToCsv } from "@/lib/domain/supervision";

const now = new Date("2026-11-30T12:00:00.000Z");

const input = {
  users: [
    { id: "1", phone: "1", city: "Douala", regime: "IGS" as const, status: "active" as const, createdAt: "2026-11-20T00:00:00Z" },
    { id: "2", phone: "2", city: "Yaoundé", regime: "IGS" as const, status: "suspended" as const, createdAt: "2026-01-01T00:00:00Z" },
    { id: "3", phone: "3", city: "Douala", regime: "REEL_SIMPLIFIE" as const, status: "active" as const, createdAt: "2026-11-25T00:00:00Z" },
  ],
  reminders: [
    { id: "r1", channel: "sms" as const, status: "sent" as const, sentAt: "2026-11-01T00:00:00Z" },
    { id: "r2", channel: "sms" as const, status: "failed" as const, sentAt: "2026-11-02T00:00:00Z" },
    { id: "r3", channel: "push" as const, status: "sent" as const, sentAt: "2026-11-03T00:00:00Z" },
    { id: "r4", channel: "whatsapp" as const, status: "pending" as const, sentAt: "2026-11-04T00:00:00Z" },
  ],
  payments: [
    { id: "p1", amount: 30_000, date: "2026-11-01" },
    { id: "p2", amount: 90_000, date: "2026-11-02" },
  ],
  operations: [{ createdAt: "2026-11-20T00:00:00Z" }, { createdAt: "2025-01-01T00:00:00Z" }],
  invoices: [
    { totalTTC: 100_000, date: "2026-11-05" },
    { totalTTC: 50_000, date: "2026-11-06" },
  ],
};

describe("computeSupervisionMetrics (BF-44)", () => {
  it("compte les utilisateurs et leur statut", () => {
    const metrics = computeSupervisionMetrics(input, now);
    expect(metrics.totalUsers).toBe(3);
    expect(metrics.activeUsers).toBe(2);
    expect(metrics.suspendedUsers).toBe(1);
    expect(metrics.newUsers30d).toBe(2);
  });

  it("répartit les utilisateurs par régime", () => {
    const metrics = computeSupervisionMetrics(input, now);
    expect(metrics.usersByRegime[0]).toEqual({ regime: "IGS", count: 2 });
  });

  it("agrège les paiements enregistrés", () => {
    const metrics = computeSupervisionMetrics(input, now);
    expect(metrics.paymentsCount).toBe(2);
    expect(metrics.paymentsTotal).toBe(120_000);
  });

  it("distingue rappels envoyés et échecs", () => {
    const metrics = computeSupervisionMetrics(input, now);
    expect(metrics.remindersSent).toBe(2);
    expect(metrics.remindersFailed).toBe(1);
    expect(metrics.remindersByChannel).toEqual([
      { channel: "sms", count: 1 },
      { channel: "push", count: 1 },
    ]);
  });

  it("compte les opérations des 30 derniers jours", () => {
    expect(computeSupervisionMetrics(input, now).operations30d).toBe(1);
  });

  it("exporte un CSV avec en-tête et lignes", () => {
    const csv = supervisionToCsv(computeSupervisionMetrics(input, now));
    expect(csv.split("\n")[0]).toBe('"indicateur","valeur"');
    expect(csv).toContain('"utilisateurs_total","3"');
    expect(csv).toContain('"paiements_montant_xaf","120000"');
  });
});
