export type SettleScreen = 'balances' | 'personal' | 'activity' | 'detail';
export type SplitMode = 'equal' | 'exact' | 'percent';
export type PersonalCategory = 'Food' | 'Transport' | 'Shopping' | 'Bills' | 'Other';

export const PERSONAL_CATEGORIES: PersonalCategory[] = [
  'Food',
  'Transport',
  'Shopping',
  'Bills',
  'Other',
];

export interface GroupInfo {
  id: string;
  name: string;
  members: string[];
  createdAt: string;
}

export interface ExpenseRecord {
  id: string;
  groupId: string;
  title: string;
  paidBy: string;
  amountPaise: number;
  splitMode: SplitMode;
  splits: Record<string, number>;
  createdAt: string;
  displayTime: string;
  idempotencyKey: string;
}

export interface SettlementRecord {
  id: string;
  groupId: string;
  from: string;
  to: string;
  amountPaise: number;
  note?: string;
  createdAt: string;
  displayTime: string;
  idempotencyKey: string;
}

export interface AuditLogEntry {
  id: string;
  groupId: string;
  action: 'EXPENSE_CREATED' | 'EXPENSE_UPDATED' | 'EXPENSE_DELETED' | 'SETTLEMENT_RECORDED' | 'GROUP_CREATED' | 'MEMBER_ADDED';
  actor: string;
  summary: string;
  amountPaise?: number;
  idempotencyKey: string;
  timestamp: string;
  displayTime: string;
}

export interface PersonalExpenseRecord {
  id: string;
  title: string;
  category: PersonalCategory;
  amountPaise: number;
  note?: string;
  createdAt: string;
  displayTime: string;
}

export interface SimplifiedTransfer {
  from: string;
  to: string;
  amountPaise: number;
}

export interface MemberSummary {
  name: string;
  paidPaise: number;
  sharePaise: number;
  settledOutPaise: number;
  settledInPaise: number;
  netPaise: number;
}

export interface ComputedGroupLedger {
  members: MemberSummary[];
  transfers: SimplifiedTransfer[];
  totalSpentPaise: number;
  rawEdgesCount: number;
  userNetPaise: number;
  userPaidPaise: number;
  userSharePaise: number;
}

export interface SettleFlowState {
  groups: GroupInfo[];
  activeGroupId: string;
  expenses: ExpenseRecord[];
  settlements: SettlementRecord[];
  auditLogs: AuditLogEntry[];
  personalExpenses: PersonalExpenseRecord[];
  theme: 'dark' | 'light';
}

export const SETTLEFLOW_STORAGE_KEY = 'settleflow_portfolio_state_v1';

const CURRENCY_FORMATTER = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatINRFromPaise(amountPaise: number, showPlus = false): string {
  const isNegative = amountPaise < 0;
  const absPaise = Math.abs(Math.round(amountPaise));
  const rupees = absPaise / 100;
  const formatted = CURRENCY_FORMATTER.format(rupees);
  if (isNegative) return `-₹${formatted}`;
  if (showPlus && absPaise > 0) return `+₹${formatted}`;
  return `₹${formatted}`;
}

export function parseRupeesToPaise(input: string): number | null {
  const cleaned = input.replace(/[₹,\s]/g, '').trim();
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [rupeePart, fracPart = ''] = cleaned.split('.');
  const rupees = Number.parseInt(rupeePart, 10);
  const paise = Number.parseInt((fracPart + '00').slice(0, 2), 10);
  if (!Number.isFinite(rupees) || !Number.isFinite(paise)) return null;
  const total = rupees * 100 + paise;
  return total >= 0 ? total : null;
}

export function paiseToRupeeInput(amountPaise: number): string {
  if (!Number.isFinite(amountPaise)) return '';
  if (amountPaise % 100 === 0) return String(amountPaise / 100);
  return (amountPaise / 100).toFixed(2);
}

export function splitEquallyPaise(totalPaise: number, participants: string[]): Record<string, number> {
  const result: Record<string, number> = {};
  const count = participants.length;
  if (count === 0 || totalPaise <= 0) return result;
  const base = Math.floor(totalPaise / count);
  let remainder = totalPaise - base * count;
  participants.forEach((member) => {
    const share = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    result[member] = share;
  });
  return result;
}

export function splitByPercentPaise(
  totalPaise: number,
  percents: Record<string, number>
): Record<string, number> {
  const entries = Object.entries(percents).filter(([, p]) => p > 0);
  const result: Record<string, number> = {};
  if (entries.length === 0 || totalPaise <= 0) return result;

  const floors = entries.map(([name, pct]) => {
    const exact = (totalPaise * pct) / 100;
    const floored = Math.floor(exact);
    return { name, floored, frac: exact - floored };
  });

  let remainder = totalPaise - floors.reduce((sum, f) => sum + f.floored, 0);
  floors
    .slice()
    .sort((a, b) => b.frac - a.frac)
    .forEach((item) => {
      if (remainder > 0) {
        item.floored += 1;
        remainder -= 1;
      }
    });

  floors.forEach((item) => {
    result[item.name] = item.floored;
  });
  return result;
}

export function generateIdempotencyKey(): string {
  const chars = 'abcdef0123456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `req-${suffix}`;
}

export function formatShortTime(date: Date = new Date()): string {
  return date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Min-Cash-Flow greedy debt simplification operating strictly on integer paise.
 * Guarantees sum(netPaise) === 0 and minimizes the number of transfers.
 */
export function computeGroupLedger(
  members: string[],
  expenses: ExpenseRecord[],
  settlements: SettlementRecord[],
  currentUser = 'You'
): ComputedGroupLedger {
  const paidMap = new Map<string, number>();
  const shareMap = new Map<string, number>();
  const settledOutMap = new Map<string, number>();
  const settledInMap = new Map<string, number>();
  const pairDebt = new Map<string, number>();

  const ensure = (name: string) => {
    if (!paidMap.has(name)) paidMap.set(name, 0);
    if (!shareMap.has(name)) shareMap.set(name, 0);
    if (!settledOutMap.has(name)) settledOutMap.set(name, 0);
    if (!settledInMap.has(name)) settledInMap.set(name, 0);
  };

  members.forEach(ensure);

  let totalSpentPaise = 0;

  for (const exp of expenses) {
    ensure(exp.paidBy);
    paidMap.set(exp.paidBy, (paidMap.get(exp.paidBy) ?? 0) + exp.amountPaise);
    totalSpentPaise += exp.amountPaise;

    for (const [participant, share] of Object.entries(exp.splits)) {
      if (share <= 0) continue;
      ensure(participant);
      shareMap.set(participant, (shareMap.get(participant) ?? 0) + share);
      if (participant !== exp.paidBy) {
        const edgeKey = `${participant}->${exp.paidBy}`;
        pairDebt.set(edgeKey, (pairDebt.get(edgeKey) ?? 0) + share);
      }
    }
  }

  for (const s of settlements) {
    ensure(s.from);
    ensure(s.to);
    settledOutMap.set(s.from, (settledOutMap.get(s.from) ?? 0) + s.amountPaise);
    settledInMap.set(s.to, (settledInMap.get(s.to) ?? 0) + s.amountPaise);
  }

  const allNames = Array.from(paidMap.keys());
  const summaries: MemberSummary[] = allNames.map((name) => {
    const paidPaise = paidMap.get(name) ?? 0;
    const sharePaise = shareMap.get(name) ?? 0;
    const settledOutPaise = settledOutMap.get(name) ?? 0;
    const settledInPaise = settledInMap.get(name) ?? 0;
    const netPaise = paidPaise - sharePaise + settledOutPaise - settledInPaise;
    return {
      name,
      paidPaise,
      sharePaise,
      settledOutPaise,
      settledInPaise,
      netPaise,
    };
  });

  // Min-Cash-Flow greedy matching
  const debtors = summaries
    .filter((m) => m.netPaise < 0)
    .map((m) => ({ name: m.name, amount: -m.netPaise }))
    .sort((a, b) => b.amount - a.amount);

  const creditors = summaries
    .filter((m) => m.netPaise > 0)
    .map((m) => ({ name: m.name, amount: m.netPaise }))
    .sort((a, b) => b.amount - a.amount);

  const transfers: SimplifiedTransfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const amountPaise = Math.min(debtor.amount, creditor.amount);
    if (amountPaise > 0) {
      transfers.push({ from: debtor.name, to: creditor.name, amountPaise });
    }
    debtor.amount -= amountPaise;
    creditor.amount -= amountPaise;
    if (debtor.amount === 0) i += 1;
    if (creditor.amount === 0) j += 1;
  }

  const userSummary = summaries.find((m) => m.name === currentUser);

  return {
    members: summaries,
    transfers,
    totalSpentPaise,
    rawEdgesCount: pairDebt.size,
    userNetPaise: userSummary?.netPaise ?? 0,
    userPaidPaise: userSummary?.paidPaise ?? 0,
    userSharePaise: userSummary?.sharePaise ?? 0,
  };
}

export function createSeedSettleFlowState(): SettleFlowState {
  const now = Date.now();
  return {
    activeGroupId: 'group-101',
    theme: 'dark',
    groups: [
      {
        id: 'group-101',
        name: 'Flatmates',
        members: ['You', 'Rahul', 'Priya'],
        createdAt: new Date(now - 1000 * 60 * 60 * 48).toISOString(),
      },
    ],
    expenses: [
      {
        id: 'exp-1',
        groupId: 'group-101',
        title: 'Dinner',
        paidBy: 'You',
        amountPaise: 60000,
        splitMode: 'equal',
        splits: { You: 20000, Rahul: 20000, Priya: 20000 },
        createdAt: new Date(now - 1000 * 60 * 95).toISOString(),
        displayTime: '9:30 PM',
        idempotencyKey: 'req-41c2d8',
      },
      {
        id: 'exp-2',
        groupId: 'group-101',
        title: 'Groceries',
        paidBy: 'Rahul',
        amountPaise: 60000,
        splitMode: 'equal',
        splits: { You: 20000, Rahul: 20000, Priya: 20000 },
        createdAt: new Date(now - 1000 * 60 * 60 * 24).toISOString(),
        displayTime: 'Yesterday',
        idempotencyKey: 'req-19f8a2',
      },
    ],
    settlements: [],
    auditLogs: [
      {
        id: 'aud-1',
        groupId: 'group-101',
        action: 'EXPENSE_CREATED',
        actor: 'You',
        summary: 'Added Dinner (₹600) split equally among 3 members',
        amountPaise: 60000,
        idempotencyKey: 'req-41c2d8',
        timestamp: new Date(now - 1000 * 60 * 95).toISOString(),
        displayTime: '9:30 PM',
      },
      {
        id: 'aud-2',
        groupId: 'group-101',
        action: 'EXPENSE_CREATED',
        actor: 'Rahul',
        summary: 'Added Groceries (₹600) split equally among 3 members',
        amountPaise: 60000,
        idempotencyKey: 'req-19f8a2',
        timestamp: new Date(now - 1000 * 60 * 60 * 24).toISOString(),
        displayTime: 'Yesterday',
      },
    ],
    personalExpenses: [
      {
        id: 'p-1',
        title: 'Coffee & Snacks',
        category: 'Food',
        amountPaise: 18000,
        note: 'Evening break',
        createdAt: new Date(now - 1000 * 60 * 60 * 6).toISOString(),
        displayTime: 'Today, 4:15 PM',
      },
      {
        id: 'p-2',
        title: 'Auto & Metro Fare',
        category: 'Transport',
        amountPaise: 24000,
        note: 'Commute pass',
        createdAt: new Date(now - 1000 * 60 * 60 * 28).toISOString(),
        displayTime: 'Yesterday',
      },
      {
        id: 'p-3',
        title: 'Broadband Share',
        category: 'Bills',
        amountPaise: 49900,
        note: 'Monthly fiber plan',
        createdAt: new Date(now - 1000 * 60 * 60 * 72).toISOString(),
        displayTime: '3 days ago',
      },
    ],
  };
}
