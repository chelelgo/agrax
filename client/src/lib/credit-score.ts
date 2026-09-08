import type { DashboardReport, FinancialSummary, Loan } from "@/lib/api-types";

export interface ScoreFactor {
  label: string;
  /** 0–100 */
  value: number;
  /** Share of the final score. Weights sum to 1. */
  weight: number;
  detail: string;
}

export interface CreditScore {
  /** Conventional 300–850 band. */
  score: number;
  /** Position within the band, 0–100, for progress bars. */
  percent: number;
  band: string;
  factors: ScoreFactor[];
  /** False when there is not yet enough data for the score to mean anything. */
  hasData: boolean;
}

const clamp = (n: number, min = 0, max = 100) => Math.max(min, Math.min(max, n));

/**
 * Derives an agri-credit score from the organization's own recorded data.
 *
 * This is a transparent heuristic over figures the farm has actually entered —
 * not a bureau score. Every factor is shown to the user alongside the result so
 * the number is explainable rather than opaque.
 */
export function computeCreditScore(
  finance: FinancialSummary | undefined,
  dashboard: DashboardReport | undefined,
  loans: Loan[] | undefined,
): CreditScore {
  const income = finance?.totals.income ?? 0;
  const expense = finance?.totals.expense ?? 0;
  const margin = finance?.totals.profitMargin ?? 0;
  const monthsWithActivity = (finance?.monthly ?? []).length;

  const cropCycles = dashboard?.operations.cropCycles ?? 0;
  const animals = dashboard?.operations.animals ?? 0;
  const inventoryValue = dashboard?.operations.inventoryValue ?? 0;
  const workers = dashboard?.operations.activeWorkers ?? 0;

  const loanList = loans ?? [];
  const defaulted = loanList.filter((l) => l.status === "default").length;
  const settled = loanList.filter((l) => l.status === "paid").length;

  // Profitability — margin mapped straight onto 0–100.
  const profitability = clamp(margin);

  // Expense discipline — spending less than you earn scores well.
  const expenseRatio = income > 0 ? expense / income : 1;
  const discipline = clamp((1 - Math.min(expenseRatio, 1.5) / 1.5) * 100);

  // Diversification — how many distinct modules are actually in use.
  const modulesInUse = [cropCycles > 0, animals > 0, inventoryValue > 0, workers > 0].filter(
    Boolean,
  ).length;
  const diversification = (modulesInUse / 4) * 100;

  // Repayment — starts neutral-good and moves on real loan outcomes.
  const repayment = loanList.length === 0 ? 70 : clamp(70 + settled * 10 - defaulted * 40);

  // Data completeness — months of financial history, saturating at 12.
  const completeness = clamp((monthsWithActivity / 12) * 100);

  const factors: ScoreFactor[] = [
    {
      label: "Profitability",
      value: Math.round(profitability),
      weight: 0.3,
      detail: `${margin.toFixed(1)}% margin on ${formatMoney(income)} income`,
    },
    {
      label: "Expense discipline",
      value: Math.round(discipline),
      weight: 0.2,
      detail: income > 0 ? `Expense ratio ${expenseRatio.toFixed(2)}` : "No income recorded yet",
    },
    {
      label: "Module diversification",
      value: Math.round(diversification),
      weight: 0.2,
      detail: `${modulesInUse} of 4 modules in use`,
    },
    {
      label: "Repayment history",
      value: Math.round(repayment),
      weight: 0.15,
      detail: loanList.length
        ? `${settled} settled · ${defaulted} defaulted of ${loanList.length}`
        : "No loans on record",
    },
    {
      label: "Data completeness",
      value: Math.round(completeness),
      weight: 0.15,
      detail: `${monthsWithActivity} month${monthsWithActivity === 1 ? "" : "s"} of history`,
    },
  ];

  const weighted = factors.reduce((sum, f) => sum + f.value * f.weight, 0);
  const score = Math.round(300 + (weighted / 100) * 550);

  return {
    score,
    percent: Math.round(clamp(weighted)),
    band: bandFor(score),
    factors,
    hasData: monthsWithActivity > 0 || cropCycles > 0 || animals > 0,
  };
}

function bandFor(score: number): string {
  if (score >= 750) return "Excellent";
  if (score >= 670) return "Good";
  if (score >= 580) return "Fair";
  return "Building";
}

function formatMoney(n: number): string {
  return `$${Math.round(n).toLocaleString()}`;
}
