import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  DEFAULT_SPENT_VIA_POS,
  DEFAULT_UNDER_INVESTMENT,
  computeAvailableBalance,
  type UserBalance,
} from "@/types/shop-commerce";

const LOCAL_BALANCE_PREFIX = "pivoton-user-balance";

function localKey(userId: string): string {
  return `${LOCAL_BALANCE_PREFIX}_${userId}`;
}

function readLocalBalance(userId: string): UserBalance | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(localKey(userId));
    return raw ? (JSON.parse(raw) as UserBalance) : null;
  } catch {
    return null;
  }
}

function writeLocalBalance(balance: UserBalance) {
  if (typeof window === "undefined") return;
  localStorage.setItem(localKey(balance.user_id), JSON.stringify(balance));
}

function normalizeRow(row: Record<string, unknown>): UserBalance {
  return {
    user_id: String(row.user_id),
    monthly_salary: Number(row.monthly_salary ?? 0),
    disbursed_loan_balance: Number(row.disbursed_loan_balance ?? 0),
    spent_via_pos: Number(row.spent_via_pos ?? 0),
    under_investment: Number(row.under_investment ?? 0),
    available_balance: Number(row.available_balance ?? 0),
    labor_contract_verified: Boolean(row.labor_contract_verified),
    updated_at: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export async function getUserBalance(userId: string): Promise<UserBalance> {
  const supabase = getSupabase();
  if (supabase && isSupabaseConfigured) {
    const { data, error } = await supabase
      .from("user_balances")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (!error && data) return normalizeRow(data as Record<string, unknown>);
  }

  return (
    readLocalBalance(userId) ?? {
      user_id: userId,
      monthly_salary: 0,
      disbursed_loan_balance: 0,
      spent_via_pos: 0,
      under_investment: 0,
      available_balance: 0,
      labor_contract_verified: false,
    }
  );
}

export async function upsertUserBalance(balance: UserBalance): Promise<UserBalance> {
  const payload = {
    ...balance,
    available_balance: computeAvailableBalance(balance),
    updated_at: new Date().toISOString(),
  };

  writeLocalBalance(payload);

  const supabase = getSupabase();
  if (supabase && isSupabaseConfigured) {
    const { data, error } = await supabase
      .from("user_balances")
      .upsert(payload, { onConflict: "user_id" })
      .select("*")
      .single();

    if (!error && data) return normalizeRow(data as Record<string, unknown>);
  }

  return payload;
}

export async function applySalaryVerification(
  userId: string,
  monthlySalary: number,
): Promise<UserBalance> {
  const spent_via_pos = DEFAULT_SPENT_VIA_POS;
  const under_investment = DEFAULT_UNDER_INVESTMENT;
  const disbursed_loan_balance = monthlySalary;

  return upsertUserBalance({
    user_id: userId,
    monthly_salary: monthlySalary,
    disbursed_loan_balance,
    spent_via_pos,
    under_investment,
    available_balance: computeAvailableBalance({
      disbursed_loan_balance,
      spent_via_pos,
      under_investment,
    }),
    labor_contract_verified: true,
  });
}

export async function deductForPurchase(
  userId: string,
  amount: number,
): Promise<UserBalance> {
  const current = await getUserBalance(userId);
  if (current.available_balance < amount) {
    throw new Error("Insufficient available balance for this purchase.");
  }

  const spent_via_pos = Math.round((current.spent_via_pos + amount) * 100) / 100;

  return upsertUserBalance({
    ...current,
    spent_via_pos,
    available_balance: computeAvailableBalance({
      disbursed_loan_balance: current.disbursed_loan_balance,
      spent_via_pos,
      under_investment: current.under_investment,
    }),
  });
}

export async function refundPurchase(userId: string, amount: number): Promise<UserBalance> {
  const current = await getUserBalance(userId);
  const spent_via_pos = Math.max(0, Math.round((current.spent_via_pos - amount) * 100) / 100);

  return upsertUserBalance({
    ...current,
    spent_via_pos,
    available_balance: computeAvailableBalance({
      disbursed_loan_balance: current.disbursed_loan_balance,
      spent_via_pos,
      under_investment: current.under_investment,
    }),
  });
}

export async function reserveForInvestment(
  userId: string,
  amount: number,
): Promise<UserBalance> {
  const current = await getUserBalance(userId);
  if (current.available_balance < amount) {
    throw new Error("Insufficient available balance for this reservation.");
  }

  const under_investment = Math.round((current.under_investment + amount) * 100) / 100;

  return upsertUserBalance({
    ...current,
    under_investment,
    available_balance: computeAvailableBalance({
      disbursed_loan_balance: current.disbursed_loan_balance,
      spent_via_pos: current.spent_via_pos,
      under_investment,
    }),
  });
}

/** Return frozen reserve funds to available balance when a gateway is disconnected. */
export async function releaseReserveForInvestment(
  userId: string,
  amount: number,
): Promise<UserBalance> {
  if (amount <= 0) return getUserBalance(userId);

  const current = await getUserBalance(userId);
  const under_investment = Math.max(
    0,
    Math.round((current.under_investment - amount) * 100) / 100,
  );

  return upsertUserBalance({
    ...current,
    under_investment,
    available_balance: computeAvailableBalance({
      disbursed_loan_balance: current.disbursed_loan_balance,
      spent_via_pos: current.spent_via_pos,
      under_investment,
    }),
  });
}
