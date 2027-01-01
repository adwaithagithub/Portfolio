import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FolderPlus,
  History,
  Info,
  Moon,
  Plus,
  Receipt,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  AuditLogEntry,
  ExpenseRecord,
  GroupInfo,
  PERSONAL_CATEGORIES,
  PersonalCategory,
  PersonalExpenseRecord,
  SETTLEFLOW_STORAGE_KEY,
  SettleFlowState,
  SettleScreen,
  SettlementRecord,
  SimplifiedTransfer,
  SplitMode,
  computeGroupLedger,
  createSeedSettleFlowState,
  formatINRFromPaise,
  formatShortTime,
  generateIdempotencyKey,
  paiseToRupeeInput,
  parseRupeesToPaise,
  splitByPercentPaise,
  splitEquallyPaise,
} from '../utils/settleflowData';

function loadInitialState(): SettleFlowState {
  try {
    const raw = localStorage.getItem(SETTLEFLOW_STORAGE_KEY);
    if (!raw) return createSeedSettleFlowState();
    const parsed = JSON.parse(raw) as Partial<SettleFlowState>;
    if (!parsed.groups?.length || !parsed.activeGroupId) {
      return createSeedSettleFlowState();
    }
    return {
      groups: parsed.groups,
      activeGroupId: parsed.activeGroupId,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      settlements: Array.isArray(parsed.settlements) ? parsed.settlements : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      personalExpenses: Array.isArray(parsed.personalExpenses) ? parsed.personalExpenses : [],
      theme: parsed.theme === 'light' ? 'light' : 'dark',
    };
  } catch {
    return createSeedSettleFlowState();
  }
}

const CATEGORY_COLORS: Record<PersonalCategory, { dark: string; light: string; bar: string }> = {
  Food: { dark: 'bg-[#80D5CB]/15 text-[#80D5CB]', light: 'bg-[#006A63]/10 text-[#006A63]', bar: '#80D5CB' },
  Transport: { dark: 'bg-[#ACCDC8]/15 text-[#ACCDC8]', light: 'bg-[#304E4B]/12 text-[#173532]', bar: '#6BA7A0' },
  Shopping: { dark: 'bg-[#FFB598]/15 text-[#FFB598]', light: 'bg-[#9C4221]/10 text-[#9C4221]', bar: '#FFB598' },
  Bills: { dark: 'bg-[#9EBFBA]/15 text-[#D0EAE6]', light: 'bg-[#0F766E]/10 text-[#0F766E]', bar: '#4C9A91' },
  Other: { dark: 'bg-white/10 text-[#BDC9C6]', light: 'bg-black/5 text-[#3E4947]', bar: '#8B9B98' },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export const SettleFlowApp: React.FC = () => {
  const [state, setState] = useState<SettleFlowState>(loadInitialState);
  const [screen, setScreen] = useState<SettleScreen>('balances');
  const [selectedExpenseId, setSelectedExpenseId] = useState<string | null>(null);
  const [showAlgoInfo, setShowAlgoInfo] = useState(false);

  // Modals & drawers
  const [addExpenseOpen, setAddExpenseOpen] = useState(false);
  const [addPersonalOpen, setAddPersonalOpen] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [settleTarget, setSettleTarget] = useState<SimplifiedTransfer | null>(null);

  // Filters
  const [personalFilter, setPersonalFilter] = useState<PersonalCategory | 'All'>('All');
  const [activityFilter, setActivityFilter] = useState<'all' | 'expenses' | 'settlements'>('all');

  // Toast
  const [toast, setToast] = useState<{ message: string; key: number } | null>(null);
  const showToast = useCallback((message: string) => {
    setToast({ message, key: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(SETTLEFLOW_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // Escape key closes open dialogs/drawers
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (settleTarget) setSettleTarget(null);
      else if (addExpenseOpen) setAddExpenseOpen(false);
      else if (addPersonalOpen) setAddPersonalOpen(false);
      else if (createGroupOpen) setCreateGroupOpen(false);
      else if (addMemberOpen) setAddMemberOpen(false);
      else if (resetConfirmOpen) setResetConfirmOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [settleTarget, addExpenseOpen, addPersonalOpen, createGroupOpen, addMemberOpen, resetConfirmOpen]);

  const isDark = state.theme === 'dark';

  // Scoped theme palette classes matching adwaithagithub/expence-tracker
  const t = useMemo(
    () =>
      isDark
        ? {
            shell: 'bg-[#101414] text-[#E0E3E1] border-[#3E4947]/60',
            topBar: 'bg-[#0B0F0E]/95 border-[#3E4947]/60',
            card: 'bg-[#0B0F0E] border-[#3E4947]/50',
            cardSoft: 'bg-[#181C1C] border-[#3E4947]/45',
            cardElevated: 'bg-[#1C2020] border-[#3E4947]/60',
            input: 'bg-[#181C1C] border-[#3E4947] text-[#E0E3E1] placeholder:text-[#7E8C89] focus:border-[#80D5CB]',
            muted: 'text-[#BDC9C6]',
            subtle: 'text-[#8E9C99]',
            divider: 'border-[#3E4947]/50',
            primaryBtn: 'bg-[#80D5CB] text-[#003733] hover:bg-[#9BE4DC]',
            primaryText: 'text-[#80D5CB]',
            primaryBgSoft: 'bg-[#80D5CB]/12 text-[#80D5CB]',
            secondaryBtn: 'bg-[#262B2A] text-[#E0E3E1] hover:bg-[#313635] border-[#3E4947]',
            owesText: 'text-[#FFB598]',
            owesBgSoft: 'bg-[#FFB598]/12 text-[#FFB598]',
            tabActive: 'bg-[#304E4B] text-[#E0E3E1]',
            tabIdle: 'text-[#BDC9C6] hover:bg-[#1C2020] hover:text-[#E0E3E1]',
            badge: 'bg-[#181C1C] border-[#3E4947]/60 text-[#ACCDC8]',
            dangerBtn: 'bg-[#93000A]/30 text-[#FFB4AB] border-[#FFB4AB]/30 hover:bg-[#93000A]/50',
          }
        : {
            shell: 'bg-[#F4F7F6] text-[#181C1C] border-[#BDC9C6]/80',
            topBar: 'bg-white/95 border-[#BDC9C6]/80',
            card: 'bg-white border-[#D3DCD9]',
            cardSoft: 'bg-[#EEF2F1] border-[#D3DCD9]',
            cardElevated: 'bg-[#E5E9E7] border-[#BDC9C6]',
            input: 'bg-white border-[#BDC9C6] text-[#181C1C] placeholder:text-[#6B7A77] focus:border-[#006A63]',
            muted: 'text-[#3E4947]',
            subtle: 'text-[#5C6B68]',
            divider: 'border-[#D3DCD9]',
            primaryBtn: 'bg-[#006A63] text-white hover:bg-[#00554F]',
            primaryText: 'text-[#006A63]',
            primaryBgSoft: 'bg-[#006A63]/10 text-[#006A63]',
            secondaryBtn: 'bg-[#EEF2F1] text-[#181C1C] hover:bg-[#E1E7E5] border-[#BDC9C6]',
            owesText: 'text-[#9C4221]',
            owesBgSoft: 'bg-[#9C4221]/10 text-[#9C4221]',
            tabActive: 'bg-[#D9E5E2] text-[#173532]',
            tabIdle: 'text-[#3E4947] hover:bg-[#EEF2F1] hover:text-[#181C1C]',
            badge: 'bg-[#EEF2F1] border-[#D3DCD9] text-[#173532]',
            dangerBtn: 'bg-[#9C4221]/10 text-[#9C4221] border-[#9C4221]/30 hover:bg-[#9C4221]/20',
          },
    [isDark]
  );

  const activeGroup: GroupInfo = useMemo(() => {
    return state.groups.find((g) => g.id === state.activeGroupId) ?? state.groups[0];
  }, [state.groups, state.activeGroupId]);

  const groupExpenses = useMemo(
    () =>
      state.expenses
        .filter((e) => e.groupId === activeGroup.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [state.expenses, activeGroup.id]
  );

  const groupSettlements = useMemo(
    () =>
      state.settlements
        .filter((s) => s.groupId === activeGroup.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [state.settlements, activeGroup.id]
  );

  const groupAuditLogs = useMemo(
    () =>
      state.auditLogs
        .filter((a) => a.groupId === activeGroup.id)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    [state.auditLogs, activeGroup.id]
  );

  const ledger = useMemo(
    () => computeGroupLedger(activeGroup.members, groupExpenses, groupSettlements, 'You'),
    [activeGroup.members, groupExpenses, groupSettlements]
  );

  const selectedExpense = useMemo(
    () => groupExpenses.find((e) => e.id === selectedExpenseId) ?? null,
    [groupExpenses, selectedExpenseId]
  );

  // Personal expenses stats
  const personalTotalPaise = useMemo(
    () => state.personalExpenses.reduce((sum, p) => sum + p.amountPaise, 0),
    [state.personalExpenses]
  );

  const personalByCategory = useMemo(() => {
    const totals = new Map<PersonalCategory, number>();
    PERSONAL_CATEGORIES.forEach((c) => totals.set(c, 0));
    state.personalExpenses.forEach((p) => {
      totals.set(p.category, (totals.get(p.category) ?? 0) + p.amountPaise);
    });
    return PERSONAL_CATEGORIES.map((cat) => ({
      category: cat,
      amountPaise: totals.get(cat) ?? 0,
      pct: personalTotalPaise > 0 ? Math.round(((totals.get(cat) ?? 0) / personalTotalPaise) * 100) : 0,
    })).sort((a, b) => b.amountPaise - a.amountPaise);
  }, [state.personalExpenses, personalTotalPaise]);

  const filteredPersonalExpenses = useMemo(() => {
    const sorted = state.personalExpenses
      .slice()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    if (personalFilter === 'All') return sorted;
    return sorted.filter((p) => p.category === personalFilter);
  }, [state.personalExpenses, personalFilter]);

  // Activity timeline
  const activityItems = useMemo(() => {
    const expEntries = groupExpenses.map((e) => ({
      id: `exp-${e.id}`,
      kind: 'expense' as const,
      timestamp: e.createdAt,
      displayTime: e.displayTime,
      title: e.title,
      subtitle: `${e.paidBy} paid · ${e.splitMode} split (${Object.keys(e.splits).length} members)`,
      amountPaise: e.amountPaise,
      idempotencyKey: e.idempotencyKey,
      expenseId: e.id,
    }));
    const setEntries = groupSettlements.map((s) => ({
      id: `set-${s.id}`,
      kind: 'settlement' as const,
      timestamp: s.createdAt,
      displayTime: s.displayTime,
      title: `${s.from} settled with ${s.to}`,
      subtitle: s.note ? s.note : 'Direct settlement recorded',
      amountPaise: s.amountPaise,
      idempotencyKey: s.idempotencyKey,
      expenseId: null,
    }));

    const combined = [...expEntries, ...setEntries].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    if (activityFilter === 'expenses') return combined.filter((i) => i.kind === 'expense');
    if (activityFilter === 'settlements') return combined.filter((i) => i.kind === 'settlement');
    return combined;
  }, [groupExpenses, groupSettlements, activityFilter]);

  // Actions
  const toggleTheme = () => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  };

  const handleSelectGroup = (groupId: string) => {
    setState((prev) => ({ ...prev, activeGroupId: groupId }));
    setSelectedExpenseId(null);
    if (screen === 'detail') setScreen('balances');
  };

  const handleAddExpense = (payload: {
    title: string;
    amountPaise: number;
    paidBy: string;
    splitMode: SplitMode;
    splits: Record<string, number>;
    idempotencyKey: string;
  }) => {
    const now = new Date();
    const id = `exp-${Date.now()}`;
    const newExpense: ExpenseRecord = {
      id,
      groupId: activeGroup.id,
      title: payload.title,
      paidBy: payload.paidBy,
      amountPaise: payload.amountPaise,
      splitMode: payload.splitMode,
      splits: payload.splits,
      createdAt: now.toISOString(),
      displayTime: formatShortTime(now),
      idempotencyKey: payload.idempotencyKey,
    };
    const log: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      groupId: activeGroup.id,
      action: 'EXPENSE_CREATED',
      actor: payload.paidBy,
      summary: `Added ${payload.title} (${formatINRFromPaise(payload.amountPaise)}) · ${payload.splitMode} split`,
      amountPaise: payload.amountPaise,
      idempotencyKey: payload.idempotencyKey,
      timestamp: now.toISOString(),
      displayTime: formatShortTime(now),
    };
    setState((prev) => ({
      ...prev,
      expenses: [newExpense, ...prev.expenses],
      auditLogs: [log, ...prev.auditLogs],
    }));
    setAddExpenseOpen(false);
    setScreen('balances');
    showToast(`Added "${payload.title}" (${formatINRFromPaise(payload.amountPaise)})`);
  };

  const handleUpdateExpense = (updated: ExpenseRecord) => {
    const now = new Date();
    const key = generateIdempotencyKey();
    const log: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      groupId: activeGroup.id,
      action: 'EXPENSE_UPDATED',
      actor: 'You',
      summary: `Updated ${updated.title} (${formatINRFromPaise(updated.amountPaise)}) · ${updated.splitMode} split`,
      amountPaise: updated.amountPaise,
      idempotencyKey: key,
      timestamp: now.toISOString(),
      displayTime: formatShortTime(now),
    };
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) => (e.id === updated.id ? { ...updated, idempotencyKey: key } : e)),
      auditLogs: [log, ...prev.auditLogs],
    }));
    showToast(`Saved "${updated.title}" split changes`);
  };

  const handleDeleteExpense = (expense: ExpenseRecord) => {
    const now = new Date();
    const key = generateIdempotencyKey();
    const log: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      groupId: activeGroup.id,
      action: 'EXPENSE_DELETED',
      actor: 'You',
      summary: `Removed ${expense.title} (${formatINRFromPaise(expense.amountPaise)})`,
      amountPaise: expense.amountPaise,
      idempotencyKey: key,
      timestamp: now.toISOString(),
      displayTime: formatShortTime(now),
    };
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== expense.id),
      auditLogs: [log, ...prev.auditLogs],
    }));
    setSelectedExpenseId(null);
    setScreen('balances');
    showToast(`Removed "${expense.title}"`);
  };

  const handleRecordSettlement = (payload: {
    from: string;
    to: string;
    amountPaise: number;
    note?: string;
    idempotencyKey: string;
  }) => {
    const now = new Date();
    const newSettlement: SettlementRecord = {
      id: `set-${Date.now()}`,
      groupId: activeGroup.id,
      from: payload.from,
      to: payload.to,
      amountPaise: payload.amountPaise,
      note: payload.note,
      createdAt: now.toISOString(),
      displayTime: formatShortTime(now),
      idempotencyKey: payload.idempotencyKey,
    };
    const log: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      groupId: activeGroup.id,
      action: 'SETTLEMENT_RECORDED',
      actor: payload.from,
      summary: `${payload.from} paid ${payload.to} ${formatINRFromPaise(payload.amountPaise)}`,
      amountPaise: payload.amountPaise,
      idempotencyKey: payload.idempotencyKey,
      timestamp: now.toISOString(),
      displayTime: formatShortTime(now),
    };
    setState((prev) => ({
      ...prev,
      settlements: [newSettlement, ...prev.settlements],
      auditLogs: [log, ...prev.auditLogs],
    }));
    setSettleTarget(null);
    showToast(`Recorded ${formatINRFromPaise(payload.amountPaise)} settlement`);
  };

  const handleCreateGroup = (name: string, memberNames: string[]) => {
    const now = new Date();
    const id = `group-${Math.floor(200 + Math.random() * 799)}`;
    const uniqueMembers = Array.from(new Set(['You', ...memberNames.map((m) => m.trim()).filter(Boolean)]));
    const newGroup: GroupInfo = {
      id,
      name: name.trim(),
      members: uniqueMembers,
      createdAt: now.toISOString(),
    };
    const log: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      groupId: id,
      action: 'GROUP_CREATED',
      actor: 'You',
      summary: `Created group "${newGroup.name}" with ${uniqueMembers.length} members`,
      idempotencyKey: generateIdempotencyKey(),
      timestamp: now.toISOString(),
      displayTime: formatShortTime(now),
    };
    setState((prev) => ({
      ...prev,
      groups: [...prev.groups, newGroup],
      activeGroupId: id,
      auditLogs: [log, ...prev.auditLogs],
    }));
    setCreateGroupOpen(false);
    setScreen('balances');
    showToast(`Created group "${newGroup.name}"`);
  };

  const handleAddMember = (memberName: string) => {
    const trimmed = memberName.trim();
    if (!trimmed) return;
    if (activeGroup.members.some((m) => m.toLowerCase() === trimmed.toLowerCase())) {
      showToast(`${trimmed} is already in ${activeGroup.name}`);
      return;
    }
    const now = new Date();
    const log: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      groupId: activeGroup.id,
      action: 'MEMBER_ADDED',
      actor: 'You',
      summary: `Added ${trimmed} to ${activeGroup.name}`,
      idempotencyKey: generateIdempotencyKey(),
      timestamp: now.toISOString(),
      displayTime: formatShortTime(now),
    };
    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) =>
        g.id === activeGroup.id ? { ...g, members: [...g.members, trimmed] } : g
      ),
      auditLogs: [log, ...prev.auditLogs],
    }));
    setAddMemberOpen(false);
    showToast(`Added ${trimmed} to ${activeGroup.name}`);
  };

  const handleAddPersonal = (payload: {
    title: string;
    category: PersonalCategory;
    amountPaise: number;
    note?: string;
  }) => {
    const now = new Date();
    const item: PersonalExpenseRecord = {
      id: `p-${Date.now()}`,
      title: payload.title,
      category: payload.category,
      amountPaise: payload.amountPaise,
      note: payload.note,
      createdAt: now.toISOString(),
      displayTime: `Today, ${formatShortTime(now)}`,
    };
    setState((prev) => ({
      ...prev,
      personalExpenses: [item, ...prev.personalExpenses],
    }));
    setAddPersonalOpen(false);
    showToast(`Added personal expense "${payload.title}"`);
  };

  const handleDeletePersonal = (id: string) => {
    setState((prev) => ({
      ...prev,
      personalExpenses: prev.personalExpenses.filter((p) => p.id !== id),
    }));
    showToast('Deleted personal expense');
  };

  const handleResetDemo = () => {
    const fresh = createSeedSettleFlowState();
    setState((prev) => ({ ...fresh, theme: prev.theme }));
    setSelectedExpenseId(null);
    setScreen('balances');
    setResetConfirmOpen(false);
    showToast('Demo ledger reset to initial seed');
  };

  const openExpenseDetail = (expenseId: string) => {
    setSelectedExpenseId(expenseId);
    setScreen('detail');
  };

  const cacheKey = `${activeGroup.id}:balances`;
  const userNet = ledger.userNetPaise;
  const maxAbsMemberNet = Math.max(
    1,
    ...ledger.members.map((m) => Math.abs(m.netPaise))
  );

  return (
    <div
      className={`overflow-hidden rounded-2xl border shadow-2xl transition-colors duration-200 ${t.shell}`}
    >
      {/* SettleFlow Internal TopBar */}
      <div className={`border-b px-4 py-3 sm:px-6 ${t.topBar}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand + Nav Tabs */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${t.primaryBgSoft}`}
              >
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="leading-tight">
                <p className="font-display text-base font-bold tracking-tight">SettleFlow</p>
                <p className={`font-mono text-[10px] ${t.subtle}`}>Integer-paise ledger</p>
              </div>
            </div>

            <nav className="flex items-center gap-1" aria-label="SettleFlow views">
              {(
                [
                  { id: 'balances', label: 'Balances', icon: Users },
                  { id: 'personal', label: 'Personal', icon: Receipt },
                  { id: 'activity', label: 'Activity', icon: Activity },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = screen === tab.id || (screen === 'detail' && tab.id === 'balances');
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setScreen(tab.id)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
                      active ? t.tabActive : t.tabIdle
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <span
              className={`hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] lg:inline-flex ${t.badge}`}
              title="Active ledger cache key"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {cacheKey}
            </span>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${t.secondaryBtn}`}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              aria-label="Reset demo data"
              title="Reset demo data"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${t.secondaryBtn}`}
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setAddExpenseOpen(true)}
              className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors ${t.primaryBtn}`}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add expense
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="p-4 sm:p-6 lg:p-7">
        {/* BALANCES VIEW */}
        {screen === 'balances' && (
          <div className="space-y-6">
            {/* Group Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Groups">
                {state.groups.map((g) => {
                  const selected = g.id === activeGroup.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => handleSelectGroup(g.id)}
                      className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
                        selected
                          ? `${t.primaryBtn} border-transparent`
                          : `${t.secondaryBtn}`
                      }`}
                    >
                      <span>{g.name}</span>
                      <span className="font-mono text-[10px] opacity-80">{g.members.length}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAddMemberOpen(true)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${t.secondaryBtn}`}
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add member
                </button>
                <button
                  type="button"
                  onClick={() => setCreateGroupOpen(true)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${t.secondaryBtn}`}
                >
                  <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  New group
                </button>
              </div>
            </div>

            {/* Hero Net Balance Card */}
            <section className={`rounded-2xl border p-5 sm:p-6 ${t.card}`}>
              <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
                <div className="space-y-1.5">
                  <p className={`text-xs font-medium ${t.muted}`}>
                    {activeGroup.name} ·{' '}
                    {userNet > 0
                      ? 'You are owed overall'
                      : userNet < 0
                        ? 'You owe overall'
                        : 'All settled up'}
                  </p>
                  <p
                    className={`font-display text-4xl font-bold tracking-tight tabular-nums sm:text-5xl ${
                      userNet > 0 ? t.primaryText : userNet < 0 ? t.owesText : ''
                    }`}
                  >
                    {formatINRFromPaise(userNet, true)}
                  </p>
                  <p className={`text-xs ${t.subtle}`}>
                    Calculated with exact integer paise (₹1 = 100 paise) — zero floating-point drift.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-4 sm:gap-6">
                  <div>
                    <p className={`text-[11px] ${t.subtle}`}>Group Spend</p>
                    <p className="mt-0.5 font-mono text-base font-semibold tabular-nums sm:text-lg">
                      {formatINRFromPaise(ledger.totalSpentPaise)}
                    </p>
                  </div>
                  <div>
                    <p className={`text-[11px] ${t.subtle}`}>You Paid</p>
                    <p className="mt-0.5 font-mono text-base font-semibold tabular-nums sm:text-lg">
                      {formatINRFromPaise(ledger.userPaidPaise)}
                    </p>
                  </div>
                  <div>
                    <p className={`text-[11px] ${t.subtle}`}>Transfers</p>
                    <p className={`mt-0.5 font-mono text-base font-semibold tabular-nums sm:text-lg ${t.primaryText}`}>
                      {ledger.transfers.length}
                      {ledger.rawEdgesCount > ledger.transfers.length && (
                        <span className={`ml-1 text-[11px] font-normal ${t.subtle}`}>
                          (was {ledger.rawEdgesCount})
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Two-column Ledger Layout */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left: Simplified Debts + Member Summary */}
              <div className="space-y-6 lg:col-span-5">
                {/* Simplified Debts */}
                <section className={`rounded-2xl border p-5 ${t.card}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Sparkles className={`h-4 w-4 ${t.primaryText}`} aria-hidden="true" />
                        <h3 className="font-display text-base font-semibold">Simplified Debts</h3>
                      </div>
                      <p className={`mt-1 text-xs ${t.subtle}`}>
                        Min-Cash-Flow greedy reduction
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAlgoInfo((prev) => !prev)}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${t.muted} hover:opacity-80`}
                    >
                      <Info className="h-3.5 w-3.5" aria-hidden="true" />
                      {showAlgoInfo ? (
                        <ChevronUp className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )}
                    </button>
                  </div>

                  {showAlgoInfo && (
                    <p className={`mt-3 rounded-xl border p-3 text-xs leading-relaxed ${t.cardSoft} ${t.muted}`}>
                      Instead of settling every raw expense pair, each member&apos;s net balance
                      (paid − share + settled) is computed in integer paise. The largest debtor is
                      repeatedly matched with the largest creditor until all balances hit zero.
                    </p>
                  )}

                  <div className="mt-4 space-y-2.5">
                    {ledger.transfers.length === 0 ? (
                      <div className={`flex items-center gap-2.5 rounded-xl border p-4 text-xs ${t.cardSoft}`}>
                        <CheckCircle2 className={`h-4 w-4 shrink-0 ${t.primaryText}`} />
                        <span>All balances in {activeGroup.name} are settled up.</span>
                      </div>
                    ) : (
                      ledger.transfers.map((tr) => {
                        const involvesYouOwe = tr.from === 'You';
                        const involvesYouOwed = tr.to === 'You';
                        return (
                          <div
                            key={`${tr.from}-${tr.to}`}
                            className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${t.cardSoft}`}
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
                                <span>{tr.from}</span>
                                <ArrowRight className={`h-3.5 w-3.5 ${t.subtle}`} aria-hidden="true" />
                                <span>{tr.to}</span>
                              </div>
                              <p
                                className={`mt-0.5 font-mono text-sm font-bold tabular-nums ${
                                  involvesYouOwe
                                    ? t.owesText
                                    : involvesYouOwed
                                      ? t.primaryText
                                      : ''
                                }`}
                              >
                                {formatINRFromPaise(tr.amountPaise)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSettleTarget(tr)}
                              className={`inline-flex h-8 shrink-0 items-center rounded-lg px-3 text-xs font-semibold transition-colors ${t.primaryBtn}`}
                            >
                              Settle
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </section>

                {/* Member Balances */}
                <section className={`rounded-2xl border p-5 ${t.card}`}>
                  <h3 className="font-display text-base font-semibold">Member Balances</h3>
                  <div className="mt-4 space-y-3.5">
                    {ledger.members.map((m) => {
                      const pct = Math.min(100, Math.round((Math.abs(m.netPaise) / maxAbsMemberNet) * 100));
                      const isPositive = m.netPaise > 0;
                      const isNegative = m.netPaise < 0;
                      return (
                        <div key={m.name} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <div
                                className={`flex h-8 w-8 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                                  isPositive
                                    ? t.primaryBgSoft
                                    : isNegative
                                      ? t.owesBgSoft
                                      : `${t.cardSoft} ${t.muted}`
                                }`}
                              >
                                {getInitials(m.name)}
                              </div>
                              <div>
                                <p className="text-sm font-medium leading-tight">{m.name}</p>
                                <p className={`font-mono text-[10px] ${t.subtle}`}>
                                  Paid {formatINRFromPaise(m.paidPaise)} · Share{' '}
                                  {formatINRFromPaise(m.sharePaise)}
                                </p>
                              </div>
                            </div>
                            <span
                              className={`font-mono text-sm font-bold tabular-nums ${
                                isPositive ? t.primaryText : isNegative ? t.owesText : t.subtle
                              }`}
                            >
                              {formatINRFromPaise(m.netPaise, true)}
                            </span>
                          </div>
                          <div className={`h-1.5 w-full overflow-hidden rounded-full ${isDark ? 'bg-[#1C2020]' : 'bg-[#E5E9E7]'}`}>
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${m.netPaise === 0 ? 0 : Math.max(8, pct)}%`,
                                backgroundColor: isPositive
                                  ? isDark
                                    ? '#80D5CB'
                                    : '#006A63'
                                  : isDark
                                    ? '#FFB598'
                                    : '#9C4221',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* Right: Group Expenses List */}
              <section className={`rounded-2xl border p-5 lg:col-span-7 ${t.card}`}>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold">Group Expenses</h3>
                    <p className={`mt-0.5 text-xs ${t.subtle}`}>
                      Click any expense to inspect or switch between equal, exact, and percent splits
                    </p>
                  </div>
                  <span className={`font-mono text-xs ${t.subtle}`}>
                    {groupExpenses.length} {groupExpenses.length === 1 ? 'item' : 'items'}
                  </span>
                </div>

                <div className="mt-4 divide-y divide-transparent space-y-2.5">
                  {groupExpenses.length === 0 ? (
                    <div className={`rounded-xl border p-8 text-center ${t.cardSoft}`}>
                      <Receipt className={`mx-auto h-7 w-7 ${t.subtle}`} aria-hidden="true" />
                      <p className="mt-2.5 text-sm font-medium">No expenses yet</p>
                      <p className={`mt-1 text-xs ${t.subtle}`}>
                        Add your first shared expense to compute splits and simplified transfers.
                      </p>
                      <button
                        type="button"
                        onClick={() => setAddExpenseOpen(true)}
                        className={`mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold ${t.primaryBtn}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add expense
                      </button>
                    </div>
                  ) : (
                    groupExpenses.map((exp) => {
                      const yourShare = exp.splits['You'] ?? 0;
                      const yourDelta = (exp.paidBy === 'You' ? exp.amountPaise : 0) - yourShare;
                      return (
                        <button
                          key={exp.id}
                          type="button"
                          onClick={() => openExpenseDetail(exp.id)}
                          className={`group flex w-full items-center justify-between gap-4 rounded-xl border p-4 text-left transition-colors ${t.cardSoft} ${
                            isDark ? 'hover:border-[#80D5CB]/60' : 'hover:border-[#006A63]/60'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${t.primaryBgSoft}`}
                            >
                              <Receipt className="h-4 w-4" aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-display text-sm font-semibold">
                                {exp.title}
                              </p>
                              <p className={`mt-0.5 truncate text-xs ${t.subtle}`}>
                                {exp.paidBy} paid · {exp.splitMode} split · {exp.displayTime}
                              </p>
                              <p className={`mt-0.5 font-mono text-[10px] ${t.subtle}`}>
                                {exp.idempotencyKey}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            <p className="font-mono text-sm font-bold tabular-nums">
                              {formatINRFromPaise(exp.amountPaise)}
                            </p>
                            <p
                              className={`mt-0.5 font-mono text-[11px] font-medium tabular-nums ${
                                yourDelta > 0
                                  ? t.primaryText
                                  : yourDelta < 0
                                    ? t.owesText
                                    : t.subtle
                              }`}
                            >
                              {yourDelta > 0
                                ? `lent ${formatINRFromPaise(yourDelta)}`
                                : yourDelta < 0
                                  ? `owe ${formatINRFromPaise(-yourDelta)}`
                                  : 'even'}
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* EXPENSE DETAIL & CUSTOM SPLIT VIEW */}
        {screen === 'detail' && selectedExpense && (
          <ExpenseDetailEditor
            expense={selectedExpense}
            members={activeGroup.members}
            palette={t}
            isDark={isDark}
            onBack={() => setScreen('balances')}
            onSave={handleUpdateExpense}
            onDelete={handleDeleteExpense}
          />
        )}

        {/* PERSONAL EXPENSES VIEW */}
        {screen === 'personal' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Total Personal Spend */}
              <section className={`rounded-2xl border p-6 lg:col-span-5 ${t.card}`}>
                <p className={`text-xs font-medium ${t.muted}`}>Total Personal Spending</p>
                <p className="mt-1 font-display text-4xl font-bold tabular-nums">
                  {formatINRFromPaise(personalTotalPaise)}
                </p>
                <p className={`mt-1 text-xs ${t.subtle}`}>
                  Private ledger separate from shared group balances
                </p>

                <button
                  type="button"
                  onClick={() => setAddPersonalOpen(true)}
                  className={`mt-5 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-semibold ${t.primaryBtn}`}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add personal expense
                </button>
              </section>

              {/* Category Breakdown */}
              <section className={`rounded-2xl border p-6 lg:col-span-7 ${t.card}`}>
                <h3 className="font-display text-base font-semibold">Category Breakdown</h3>
                <div className="mt-4 space-y-3">
                  {personalByCategory.map((row) => (
                    <div key={row.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium">{row.category}</span>
                        <span className="font-mono tabular-nums">
                          {formatINRFromPaise(row.amountPaise)}{' '}
                          <span className={t.subtle}>({row.pct}%)</span>
                        </span>
                      </div>
                      <div className={`h-2 w-full overflow-hidden rounded-full ${isDark ? 'bg-[#1C2020]' : 'bg-[#E5E9E7]'}`}>
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${row.pct}%`,
                            backgroundColor: isDark
                              ? CATEGORY_COLORS[row.category].bar
                              : '#006A63',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Filter + List */}
            <section className={`rounded-2xl border p-5 sm:p-6 ${t.card}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-base font-semibold">Entries</h3>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['All', ...PERSONAL_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPersonalFilter(cat)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                        personalFilter === cat ? t.tabActive : t.tabIdle
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                {filteredPersonalExpenses.length === 0 ? (
                  <p className={`rounded-xl border p-6 text-center text-xs ${t.cardSoft} ${t.subtle}`}>
                    No personal expenses match this filter.
                  </p>
                ) : (
                  filteredPersonalExpenses.map((item) => (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-4 ${t.cardSoft}`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate font-display text-sm font-semibold">{item.title}</p>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-medium ${
                              isDark
                                ? CATEGORY_COLORS[item.category].dark
                                : CATEGORY_COLORS[item.category].light
                            }`}
                          >
                            {item.category}
                          </span>
                        </div>
                        <p className={`mt-0.5 text-xs ${t.subtle}`}>
                          {item.displayTime}
                          {item.note ? ` · ${item.note}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-sm font-bold tabular-nums">
                          {formatINRFromPaise(item.amountPaise)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeletePersonal(item.id)}
                          aria-label={`Delete ${item.title}`}
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${t.secondaryBtn}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}

        {/* ACTIVITY & AUDIT LOG VIEW */}
        {screen === 'activity' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Unified Feed */}
            <section className={`rounded-2xl border p-5 sm:p-6 lg:col-span-7 ${t.card}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold">Activity Feed</h3>
                  <p className={`mt-0.5 text-xs ${t.subtle}`}>
                    {activeGroup.name} · expenses and settlements with idempotency keys
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {(['all', 'expenses', 'settlements'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setActivityFilter(f)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium capitalize transition-colors ${
                        activityFilter === f ? t.tabActive : t.tabIdle
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                {activityItems.length === 0 ? (
                  <p className={`rounded-xl border p-6 text-center text-xs ${t.cardSoft} ${t.subtle}`}>
                    No activity recorded yet for this filter.
                  </p>
                ) : (
                  activityItems.map((entry) => (
                    <div
                      key={entry.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-4 ${t.cardSoft}`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            entry.kind === 'settlement' ? t.primaryBgSoft : t.owesBgSoft
                          }`}
                        >
                          {entry.kind === 'settlement' ? (
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Receipt className="h-4 w-4" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{entry.title}</p>
                          <p className={`truncate text-xs ${t.subtle}`}>{entry.subtitle}</p>
                          <p className={`mt-0.5 font-mono text-[10px] ${t.subtle}`}>
                            {entry.displayTime} · {entry.idempotencyKey}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-sm font-bold tabular-nums ${
                          entry.kind === 'settlement' ? t.primaryText : ''
                        }`}
                      >
                        {formatINRFromPaise(entry.amountPaise)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Append-Only Audit Log */}
            <section className={`rounded-2xl border p-5 sm:p-6 lg:col-span-5 ${t.card}`}>
              <div className="flex items-center gap-2">
                <History className={`h-4 w-4 ${t.primaryText}`} aria-hidden="true" />
                <h3 className="font-display text-base font-semibold">Append-Only Audit Log</h3>
              </div>
              <p className={`mt-0.5 text-xs ${t.subtle}`}>
                Immutable mutation history for {activeGroup.name}
              </p>

              <div className="mt-4 space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {groupAuditLogs.length === 0 ? (
                  <p className={`rounded-xl border p-5 text-center text-xs ${t.cardSoft} ${t.subtle}`}>
                    No audit entries yet.
                  </p>
                ) : (
                  groupAuditLogs.map((log) => (
                    <div
                      key={log.id}
                      className={`rounded-xl border p-3.5 text-xs ${t.cardSoft}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`font-mono text-[10px] font-semibold ${t.primaryText}`}>
                          {log.action}
                        </span>
                        <span className={`font-mono text-[10px] ${t.subtle}`}>
                          {log.displayTime}
                        </span>
                      </div>
                      <p className="mt-1 leading-relaxed">{log.summary}</p>
                      <p className={`mt-1 font-mono text-[10px] ${t.subtle}`}>
                        actor: {log.actor} · key: {log.idempotencyKey}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Modals & Drawers */}
      {addExpenseOpen && (
        <AddExpenseModal
          members={activeGroup.members}
          palette={t}
          isDark={isDark}
          onClose={() => setAddExpenseOpen(false)}
          onSubmit={handleAddExpense}
        />
      )}

      {settleTarget && (
        <SettleDrawer
          transfer={settleTarget}
          palette={t}
          onClose={() => setSettleTarget(null)}
          onSubmit={handleRecordSettlement}
        />
      )}

      {createGroupOpen && (
        <CreateGroupModal
          palette={t}
          onClose={() => setCreateGroupOpen(false)}
          onSubmit={handleCreateGroup}
        />
      )}

      {addMemberOpen && (
        <AddMemberModal
          groupName={activeGroup.name}
          palette={t}
          onClose={() => setAddMemberOpen(false)}
          onSubmit={handleAddMember}
        />
      )}

      {addPersonalOpen && (
        <AddPersonalExpenseModal
          palette={t}
          onClose={() => setAddPersonalOpen(false)}
          onSubmit={handleAddPersonal}
        />
      )}

      {resetConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setResetConfirmOpen(false)}
        >
          <div
            className={`w-full max-w-sm rounded-2xl border p-6 shadow-2xl ${t.card}`}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-semibold">Reset demo ledger?</h3>
            <p className={`mt-2 text-xs leading-relaxed ${t.muted}`}>
              This restores the initial Flatmates expenses (Dinner ₹600 and Groceries ₹600) and
              clears custom groups, settlements, and edits stored locally.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className={`h-9 rounded-lg border px-4 text-xs font-medium ${t.secondaryBtn}`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetDemo}
                className={`h-9 rounded-lg border px-4 text-xs font-semibold ${t.dangerBtn}`}
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          key={toast.key}
          role="status"
          className={`fixed bottom-6 right-6 z-50 inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-xl ${
            isDark
              ? 'border-[#80D5CB]/40 bg-[#0B0F0E] text-[#80D5CB]'
              : 'border-[#006A63]/30 bg-white text-[#006A63]'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
};

/* ---------- Subcomponents ---------- */

interface Palette {
  shell: string;
  topBar: string;
  card: string;
  cardSoft: string;
  cardElevated: string;
  input: string;
  muted: string;
  subtle: string;
  divider: string;
  primaryBtn: string;
  primaryText: string;
  primaryBgSoft: string;
  secondaryBtn: string;
  owesText: string;
  owesBgSoft: string;
  tabActive: string;
  tabIdle: string;
  badge: string;
  dangerBtn: string;
}

const AddExpenseModal: React.FC<{
  members: string[];
  palette: Palette;
  isDark: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    amountPaise: number;
    paidBy: string;
    splitMode: SplitMode;
    splits: Record<string, number>;
    idempotencyKey: string;
  }) => void;
}> = ({ members, palette: t, onClose, onSubmit }) => {
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [paidBy, setPaidBy] = useState(members[0] ?? 'You');
  const [splitMode, setSplitMode] = useState<SplitMode>('equal');
  const [selectedMembers, setSelectedMembers] = useState<string[]>(members);
  const [exactInputs, setExactInputs] = useState<Record<string, string>>({});
  const [percentInputs, setPercentInputs] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    const eq = Math.floor(100 / Math.max(1, members.length));
    members.forEach((m, i) => {
      init[m] = String(i === 0 ? 100 - eq * (members.length - 1) : eq);
    });
    return init;
  });
  const [idempotencyKey] = useState(() => generateIdempotencyKey());
  const [error, setError] = useState('');

  const amountPaise = parseRupeesToPaise(amountInput) ?? 0;

  const computedSplits = useMemo(() => {
    if (amountPaise <= 0) return {};
    if (splitMode === 'equal') {
      return splitEquallyPaise(amountPaise, selectedMembers);
    }
    if (splitMode === 'exact') {
      const out: Record<string, number> = {};
      members.forEach((m) => {
        const p = parseRupeesToPaise(exactInputs[m] ?? '') ?? 0;
        if (p > 0) out[m] = p;
      });
      return out;
    }
    const pcts: Record<string, number> = {};
    members.forEach((m) => {
      const v = Number.parseFloat(percentInputs[m] ?? '0');
      if (Number.isFinite(v) && v > 0) pcts[m] = v;
    });
    return splitByPercentPaise(amountPaise, pcts);
  }, [amountPaise, splitMode, selectedMembers, exactInputs, percentInputs, members]);

  const splitSumPaise = Object.values(computedSplits).reduce((s, v) => s + v, 0);
  const exactDiffPaise = amountPaise - splitSumPaise;
  const percentSum = members.reduce((s, m) => s + (Number.parseFloat(percentInputs[m] ?? '0') || 0), 0);

  const toggleMember = (m: string) => {
    setSelectedMembers((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter a short description for this expense.');
      return;
    }
    if (amountPaise <= 0) {
      setError('Enter a valid amount greater than ₹0.');
      return;
    }
    if (splitMode === 'equal' && selectedMembers.length === 0) {
      setError('Select at least one member to split equally.');
      return;
    }
    if (splitMode === 'exact' && exactDiffPaise !== 0) {
      setError(`Exact splits must equal ${formatINRFromPaise(amountPaise)} (off by ${formatINRFromPaise(Math.abs(exactDiffPaise))}).`);
      return;
    }
    if (splitMode === 'percent' && Math.abs(percentSum - 100) > 0.01) {
      setError(`Percentages must total 100% (currently ${percentSum.toFixed(1)}%).`);
      return;
    }
    onSubmit({
      title: title.trim(),
      amountPaise,
      paidBy,
      splitMode,
      splits: computedSplits,
      idempotencyKey,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-expense-title"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className={`flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border shadow-2xl ${t.card}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`flex items-center justify-between border-b px-6 py-4 ${t.divider}`}>
          <div>
            <h3 id="add-expense-title" className="font-display text-lg font-semibold">
              Add expense
            </h3>
            <p className={`font-mono text-[10px] ${t.subtle}`}>idempotency-key: {idempotencyKey}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border ${t.secondaryBtn}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={`mb-1.5 block text-xs font-medium ${t.muted}`}>Description</label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setError('');
                }}
                placeholder="Electricity bill, Taxi..."
                className={`h-10 w-full rounded-lg border px-3 text-sm outline-none ${t.input}`}
              />
            </div>
            <div>
              <label className={`mb-1.5 block text-xs font-medium ${t.muted}`}>Amount (₹)</label>
              <input
                type="text"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  setError('');
                }}
                placeholder="900"
                className={`h-10 w-full rounded-lg border px-3 font-mono text-sm tabular-nums outline-none ${t.input}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={`mb-1.5 block text-xs font-medium ${t.muted}`}>Paid by</label>
              <select
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value)}
                className={`h-10 w-full rounded-lg border px-3 text-sm outline-none ${t.input}`}
              >
                {members.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={`mb-1.5 block text-xs font-medium ${t.muted}`}>Split mode</label>
              <div className={`grid h-10 grid-cols-3 rounded-lg border p-1 ${t.cardSoft}`}>
                {(['equal', 'exact', 'percent'] as SplitMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setSplitMode(mode);
                      setError('');
                    }}
                    className={`rounded-md text-xs font-medium capitalize transition-colors ${
                      splitMode === mode ? t.primaryBtn : t.muted
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Split Breakdown */}
          <div className={`rounded-xl border p-4 ${t.cardSoft}`}>
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="font-medium">Split participants</span>
              {splitMode === 'exact' && amountPaise > 0 && (
                <span className={`font-mono ${exactDiffPaise === 0 ? t.primaryText : t.owesText}`}>
                  {exactDiffPaise === 0
                    ? 'Exact match'
                    : `${exactDiffPaise > 0 ? 'Left' : 'Over'}: ${formatINRFromPaise(Math.abs(exactDiffPaise))}`}
                </span>
              )}
              {splitMode === 'percent' && (
                <span className={`font-mono ${Math.abs(percentSum - 100) < 0.01 ? t.primaryText : t.owesText}`}>
                  {percentSum.toFixed(1)}% / 100%
                </span>
              )}
            </div>

            <div className="space-y-2">
              {members.map((m) => (
                <div key={m} className="flex items-center justify-between gap-3">
                  {splitMode === 'equal' ? (
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                      <input
                        type="checkbox"
                        checked={selectedMembers.includes(m)}
                        onChange={() => toggleMember(m)}
                        className="h-4 w-4 accent-[#006A63]"
                      />
                      <span>{m}</span>
                    </label>
                  ) : (
                    <span className="text-sm">{m}</span>
                  )}

                  {splitMode === 'equal' && (
                    <span className="font-mono text-xs tabular-nums">
                      {formatINRFromPaise(computedSplits[m] ?? 0)}
                    </span>
                  )}

                  {splitMode === 'exact' && (
                    <input
                      type="text"
                      inputMode="decimal"
                      value={exactInputs[m] ?? ''}
                      onChange={(e) =>
                        setExactInputs((prev) => ({ ...prev, [m]: e.target.value }))
                      }
                      placeholder="0"
                      className={`h-8 w-24 rounded-md border px-2 text-right font-mono text-xs tabular-nums outline-none ${t.input}`}
                    />
                  )}

                  {splitMode === 'percent' && (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.5"
                        value={percentInputs[m] ?? ''}
                        onChange={(e) =>
                          setPercentInputs((prev) => ({ ...prev, [m]: e.target.value }))
                        }
                        className={`h-8 w-20 rounded-md border px-2 text-right font-mono text-xs tabular-nums outline-none ${t.input}`}
                      />
                      <span className={`font-mono text-[11px] tabular-nums ${t.subtle}`}>
                        % ({formatINRFromPaise(computedSplits[m] ?? 0)})
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {error && <p className={`text-xs font-medium ${t.owesText}`}>{error}</p>}
        </div>

        <div className={`flex justify-end gap-2 border-t px-6 py-4 ${t.divider}`}>
          <button
            type="button"
            onClick={onClose}
            className={`h-9 rounded-lg border px-4 text-xs font-medium ${t.secondaryBtn}`}
          >
            Cancel
          </button>
          <button type="submit" className={`h-9 rounded-lg px-5 text-xs font-semibold ${t.primaryBtn}`}>
            Save expense
          </button>
        </div>
      </form>
    </div>
  );
};

const ExpenseDetailEditor: React.FC<{
  expense: ExpenseRecord;
  members: string[];
  palette: Palette;
  isDark: boolean;
  onBack: () => void;
  onSave: (updated: ExpenseRecord) => void;
  onDelete: (expense: ExpenseRecord) => void;
}> = ({ expense, members, palette: t, onBack, onSave, onDelete }) => {
  const [title, setTitle] = useState(expense.title);
  const [amountInput, setAmountInput] = useState(paiseToRupeeInput(expense.amountPaise));
  const [paidBy, setPaidBy] = useState(expense.paidBy);
  const [splitMode, setSplitMode] = useState<SplitMode>(expense.splitMode);
  const [selectedMembers, setSelectedMembers] = useState<string[]>(Object.keys(expense.splits));
  const [exactInputs, setExactInputs] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    members.forEach((m) => {
      out[m] = expense.splits[m] ? paiseToRupeeInput(expense.splits[m]) : '0';
    });
    return out;
  });
  const [percentInputs, setPercentInputs] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    members.forEach((m) => {
      const share = expense.splits[m] ?? 0;
      const pct = expense.amountPaise > 0 ? (share / expense.amountPaise) * 100 : 0;
      out[m] = pct.toFixed(pct % 1 === 0 ? 0 : 1);
    });
    return out;
  });
  const [error, setError] = useState('');

  const amountPaise = parseRupeesToPaise(amountInput) ?? 0;

  const computedSplits = useMemo(() => {
    if (amountPaise <= 0) return {};
    if (splitMode === 'equal') return splitEquallyPaise(amountPaise, selectedMembers);
    if (splitMode === 'exact') {
      const out: Record<string, number> = {};
      members.forEach((m) => {
        const p = parseRupeesToPaise(exactInputs[m] ?? '') ?? 0;
        if (p > 0) out[m] = p;
      });
      return out;
    }
    const pcts: Record<string, number> = {};
    members.forEach((m) => {
      const v = Number.parseFloat(percentInputs[m] ?? '0');
      if (Number.isFinite(v) && v > 0) pcts[m] = v;
    });
    return splitByPercentPaise(amountPaise, pcts);
  }, [amountPaise, splitMode, selectedMembers, exactInputs, percentInputs, members]);

  const splitSum = Object.values(computedSplits).reduce((s, v) => s + v, 0);
  const exactDiff = amountPaise - splitSum;
  const pctSum = members.reduce((s, m) => s + (Number.parseFloat(percentInputs[m] ?? '0') || 0), 0);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || amountPaise <= 0) {
      setError('Enter a valid description and positive amount.');
      return;
    }
    if (splitMode === 'equal' && selectedMembers.length === 0) {
      setError('Select at least one participant.');
      return;
    }
    if (splitMode === 'exact' && exactDiff !== 0) {
      setError(`Exact splits must match total (${formatINRFromPaise(amountPaise)}).`);
      return;
    }
    if (splitMode === 'percent' && Math.abs(pctSum - 100) > 0.01) {
      setError(`Percentages must total 100% (currently ${pctSum.toFixed(1)}%).`);
      return;
    }
    onSave({
      ...expense,
      title: title.trim(),
      amountPaise,
      paidBy,
      splitMode,
      splits: computedSplits,
    });
    onBack();
  };

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className={`inline-flex items-center gap-2 rounded-lg px-2 py-1 text-xs font-medium ${t.muted} hover:opacity-80`}
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Balances
      </button>

      <form onSubmit={handleSave} className={`rounded-2xl border p-5 sm:p-6 ${t.card}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-xl font-bold">Expense Detail &amp; Custom Split</h3>
            <p className={`mt-1 font-mono text-[11px] ${t.subtle}`}>
              {expense.displayTime} · key: {expense.idempotencyKey}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onDelete(expense)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${t.dangerBtn}`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className={`mb-1.5 block text-xs font-medium ${t.muted}`}>Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={`h-10 w-full rounded-lg border px-3 text-sm outline-none ${t.input}`}
            />
          </div>
          <div>
            <label className={`mb-1.5 block text-xs font-medium ${t.muted}`}>Total (₹)</label>
            <input
              type="text"
              inputMode="decimal"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              className={`h-10 w-full rounded-lg border px-3 font-mono text-sm tabular-nums outline-none ${t.input}`}
            />
          </div>
          <div>
            <label className={`mb-1.5 block text-xs font-medium ${t.muted}`}>Paid by</label>
            <select
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              className={`h-10 w-full rounded-lg border px-3 text-sm outline-none ${t.input}`}
            >
              {members.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className={`inline-flex rounded-lg border p-1 ${t.cardSoft}`}>
            {(['equal', 'exact', 'percent'] as SplitMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setSplitMode(mode);
                  setError('');
                }}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold capitalize ${
                  splitMode === mode ? t.primaryBtn : t.muted
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <span className={`font-mono text-xs tabular-nums ${
            splitMode === 'exact' && exactDiff !== 0
              ? t.owesText
              : splitMode === 'percent' && Math.abs(pctSum - 100) > 0.01
                ? t.owesText
                : t.primaryText
          }`}>
            Allocated: {formatINRFromPaise(splitSum)} / {formatINRFromPaise(amountPaise)}
          </span>
        </div>

        <div className={`mt-4 space-y-2.5 rounded-xl border p-4 ${t.cardSoft}`}>
          {members.map((m) => (
            <div key={m} className="flex items-center justify-between gap-3">
              {splitMode === 'equal' ? (
                <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    checked={selectedMembers.includes(m)}
                    onChange={() =>
                      setSelectedMembers((prev) =>
                        prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
                      )
                    }
                    className="h-4 w-4 accent-[#006A63]"
                  />
                  <span>{m}</span>
                </label>
              ) : (
                <span className="text-sm font-medium">{m}</span>
              )}

              {splitMode === 'equal' && (
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {formatINRFromPaise(computedSplits[m] ?? 0)}
                </span>
              )}

              {splitMode === 'exact' && (
                <input
                  type="text"
                  inputMode="decimal"
                  value={exactInputs[m] ?? ''}
                  onChange={(e) => setExactInputs((p) => ({ ...p, [m]: e.target.value }))}
                  className={`h-9 w-28 rounded-md border px-2.5 text-right font-mono text-sm tabular-nums outline-none ${t.input}`}
                />
              )}

              {splitMode === 'percent' && (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    value={percentInputs[m] ?? ''}
                    onChange={(e) => setPercentInputs((p) => ({ ...p, [m]: e.target.value }))}
                    className={`h-9 w-20 rounded-md border px-2 text-right font-mono text-sm tabular-nums outline-none ${t.input}`}
                  />
                  <span className={`w-20 text-right font-mono text-xs tabular-nums ${t.subtle}`}>
                    {formatINRFromPaise(computedSplits[m] ?? 0)}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>

        {error && <p className={`mt-3 text-xs font-medium ${t.owesText}`}>{error}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onBack}
            className={`h-10 rounded-lg border px-4 text-xs font-medium ${t.secondaryBtn}`}
          >
            Cancel
          </button>
          <button type="submit" className={`h-10 rounded-lg px-5 text-xs font-semibold ${t.primaryBtn}`}>
            Save changes
          </button>
        </div>
      </form>
    </div>
  );
};

const SettleDrawer: React.FC<{
  transfer: SimplifiedTransfer;
  palette: Palette;
  onClose: () => void;
  onSubmit: (payload: {
    from: string;
    to: string;
    amountPaise: number;
    note?: string;
    idempotencyKey: string;
  }) => void;
}> = ({ transfer, palette: t, onClose, onSubmit }) => {
  const [amountInput, setAmountInput] = useState(paiseToRupeeInput(transfer.amountPaise));
  const [note, setNote] = useState('');
  const [idempotencyKey] = useState(() => generateIdempotencyKey());
  const [error, setError] = useState('');

  const amountPaise = parseRupeesToPaise(amountInput) ?? 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amountPaise <= 0) {
      setError('Enter a valid settlement amount.');
      return;
    }
    onSubmit({
      from: transfer.from,
      to: transfer.to,
      amountPaise,
      note: note.trim() || undefined,
      idempotencyKey,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settle-drawer-title"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className={`flex h-full w-full max-w-md flex-col border-l shadow-2xl ${t.card}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`flex items-center justify-between border-b px-6 py-4 ${t.divider}`}>
          <div>
            <h3 id="settle-drawer-title" className="font-display text-lg font-semibold">
              Record settlement
            </h3>
            <p className={`font-mono text-[10px] ${t.subtle}`}>idempotency-key: {idempotencyKey}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border ${t.secondaryBtn}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 p-6">
          <div className={`flex items-center justify-between rounded-xl border p-4 ${t.cardSoft}`}>
            <div>
              <p className={`text-[11px] ${t.subtle}`}>Payer</p>
              <p className="font-display text-base font-semibold">{transfer.from}</p>
            </div>
            <ArrowRight className={`h-5 w-5 ${t.primaryText}`} aria-hidden="true" />
            <div className="text-right">
              <p className={`text-[11px] ${t.subtle}`}>Recipient</p>
              <p className="font-display text-base font-semibold">{transfer.to}</p>
            </div>
          </div>

          <div>
            <label className={`mb-1.5 block text-xs font-medium ${t.muted}`}>Amount (₹)</label>
            <input
              type="text"
              inputMode="decimal"
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                setError('');
              }}
              className={`h-11 w-full rounded-lg border px-3 font-mono text-lg font-bold tabular-nums outline-none ${t.input}`}
            />
            <p className={`mt-1 text-[11px] ${t.subtle}`}>
              Suggested full settlement: {formatINRFromPaise(transfer.amountPaise)}
            </p>
          </div>

          <div>
            <label className={`mb-1.5 block text-xs font-medium ${t.muted}`}>
              Note (optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="UPI ref, cash handoff..."
              className={`h-10 w-full rounded-lg border px-3 text-sm outline-none ${t.input}`}
            />
          </div>

          {error && <p className={`text-xs font-medium ${t.owesText}`}>{error}</p>}
        </div>

        <div className={`flex justify-end gap-2 border-t px-6 py-4 ${t.divider}`}>
          <button
            type="button"
            onClick={onClose}
            className={`h-10 rounded-lg border px-4 text-xs font-medium ${t.secondaryBtn}`}
          >
            Cancel
          </button>
          <button type="submit" className={`h-10 rounded-lg px-5 text-xs font-semibold ${t.primaryBtn}`}>
            Confirm settlement
          </button>
        </div>
      </form>
    </div>
  );
};

const CreateGroupModal: React.FC<{
  palette: Palette;
  onClose: () => void;
  onSubmit: (name: string, members: string[]) => void;
}> = ({ palette: t, onClose, onSubmit }) => {
  const [name, setName] = useState('');
  const [membersText, setMembersText] = useState('Aarav, Meera');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Enter a group name.');
      return;
    }
    const members = membersText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onSubmit(name, members);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className={`w-full max-w-sm rounded-2xl border p-6 shadow-2xl ${t.card}`}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-display text-lg font-semibold">Create new group</h3>
        <div className="mt-4 space-y-3">
          <div>
            <label className={`mb-1 block text-xs font-medium ${t.muted}`}>Group name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="Weekend Trip"
              className={`h-10 w-full rounded-lg border px-3 text-sm outline-none ${t.input}`}
            />
          </div>
          <div>
            <label className={`mb-1 block text-xs font-medium ${t.muted}`}>
              Members (comma separated — You are included)
            </label>
            <input
              type="text"
              value={membersText}
              onChange={(e) => setMembersText(e.target.value)}
              placeholder="Aarav, Meera, Dev"
              className={`h-10 w-full rounded-lg border px-3 text-sm outline-none ${t.input}`}
            />
          </div>
          {error && <p className={`text-xs font-medium ${t.owesText}`}>{error}</p>}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className={`h-9 rounded-lg border px-4 text-xs font-medium ${t.secondaryBtn}`}
          >
            Cancel
          </button>
          <button type="submit" className={`h-9 rounded-lg px-4 text-xs font-semibold ${t.primaryBtn}`}>
            Create group
          </button>
        </div>
      </form>
    </div>
  );
};

const AddMemberModal: React.FC<{
  groupName: string;
  palette: Palette;
  onClose: () => void;
  onSubmit: (name: string) => void;
}> = ({ groupName, palette: t, onClose, onSubmit }) => {
  const [name, setName] = useState('');
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit(name);
  };
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className={`w-full max-w-sm rounded-2xl border p-6 shadow-2xl ${t.card}`}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-display text-lg font-semibold">Add member to {groupName}</h3>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Member name"
          autoFocus
          className={`mt-4 h-10 w-full rounded-lg border px-3 text-sm outline-none ${t.input}`}
        />
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className={`h-9 rounded-lg border px-4 text-xs font-medium ${t.secondaryBtn}`}
          >
            Cancel
          </button>
          <button type="submit" className={`h-9 rounded-lg px-4 text-xs font-semibold ${t.primaryBtn}`}>
            Add member
          </button>
        </div>
      </form>
    </div>
  );
};

const AddPersonalExpenseModal: React.FC<{
  palette: Palette;
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    category: PersonalCategory;
    amountPaise: number;
    note?: string;
  }) => void;
}> = ({ palette: t, onClose, onSubmit }) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PersonalCategory>('Food');
  const [amountInput, setAmountInput] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const paise = parseRupeesToPaise(amountInput) ?? 0;
    if (!title.trim() || paise <= 0) {
      setError('Enter a description and valid amount.');
      return;
    }
    onSubmit({ title: title.trim(), category, amountPaise: paise, note: note.trim() || undefined });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className={`w-full max-w-sm rounded-2xl border p-6 shadow-2xl ${t.card}`}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-display text-lg font-semibold">Add personal expense</h3>
        <div className="mt-4 space-y-3">
          <div>
            <label className={`mb-1 block text-xs font-medium ${t.muted}`}>Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              placeholder="Lunch, Metro pass..."
              className={`h-10 w-full rounded-lg border px-3 text-sm outline-none ${t.input}`}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`mb-1 block text-xs font-medium ${t.muted}`}>Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PersonalCategory)}
                className={`h-10 w-full rounded-lg border px-2.5 text-sm outline-none ${t.input}`}
              >
                {PERSONAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${t.muted}`}>Amount (₹)</label>
              <input
                type="text"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  setError('');
                }}
                placeholder="250"
                className={`h-10 w-full rounded-lg border px-3 font-mono text-sm tabular-nums outline-none ${t.input}`}
              />
            </div>
          </div>
          <div>
            <label className={`mb-1 block text-xs font-medium ${t.muted}`}>Note (optional)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Any short detail"
              className={`h-10 w-full rounded-lg border px-3 text-sm outline-none ${t.input}`}
            />
          </div>
          {error && <p className={`text-xs font-medium ${t.owesText}`}>{error}</p>}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className={`h-9 rounded-lg border px-4 text-xs font-medium ${t.secondaryBtn}`}
          >
            Cancel
          </button>
          <button type="submit" className={`h-9 rounded-lg px-4 text-xs font-semibold ${t.primaryBtn}`}>
            Save
          </button>
        </div>
      </form>
    </div>
  );
};
