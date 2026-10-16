import { create } from "zustand";
import { BillItem, NewBillItem, MonthlyBudgetConfig, BudgetSummary } from "@/types";
import {
  getAllBills,
  insertBill,
  updateBill,
  deleteBill,
  toggleBillPaid,
  getBudgetConfig,
  saveBudgetConfig
} from "@/db/database";
import { scheduleBillReminderNotification, cancelBillReminderNotification } from "@/services/notificationService";

interface BudgetState {
  bills: BillItem[];
  config: MonthlyBudgetConfig;
  isLoading: boolean;
  activeView: "excel" | "calendar";
  searchQuery: string;
  statusFilter: "all" | "pending" | "paid" | "overdue";
  categoryFilter: string; // 'all' or category
  selectedDate: string; // YYYY-MM-DD
  year: number;
  month: number; // 0 - 11

  // Actions
  loadBudget: () => Promise<void>;
  addBill: (newBill: NewBillItem) => Promise<BillItem>;
  editBill: (id: string, updates: Partial<BillItem>) => Promise<BillItem | null>;
  removeBill: (id: string) => Promise<boolean>;
  togglePaid: (id: string) => Promise<void>;
  updateConfig: (updates: Partial<MonthlyBudgetConfig>) => Promise<void>;
  setActiveView: (view: "excel" | "calendar") => void;
  setSearchQuery: (query: string) => void;
  setStatusFilter: (filter: "all" | "pending" | "paid" | "overdue") => void;
  setCategoryFilter: (category: string) => void;
  setSelectedDate: (date: string) => void;
  setMonth: (year: number, month: number) => void;
  prevMonth: () => void;
  nextMonth: () => void;
}

const now = new Date();
const initialToday = now.toISOString().split("T")[0];

export const useBudgetStore = create<BudgetState>((set, get) => ({
  bills: [],
  config: {
    monthlyIncome: 3500,
    savingsGoalPercent: 20,
    bingoBankrollPercent: 10,
    fixedNotes: ""
  },
  isLoading: false,
  activeView: "excel",
  searchQuery: "",
  statusFilter: "all",
  categoryFilter: "all",
  selectedDate: initialToday,
  year: now.getFullYear(),
  month: now.getMonth(),

  loadBudget: async () => {
    set({ isLoading: true });
    try {
      const [bills, config] = await Promise.all([getAllBills(), getBudgetConfig()]);
      set({ bills, config, isLoading: false });
    } catch (err) {
      console.warn("Failed to load budget:", err);
      set({ isLoading: false });
    }
  },

  addBill: async (newBill: NewBillItem) => {
    const created = await insertBill(newBill);
    if (created.reminderEnabled && !created.isPaid) {
      scheduleBillReminderNotification(created.id, created.title, created.amount, created.dueDate).catch(() => {});
    }
    set((state) => ({
      bills: [...state.bills, created].sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    }));
    return created;
  },

  editBill: async (id: string, updates: Partial<BillItem>) => {
    const updated = await updateBill(id, updates);
    if (updated) {
      if (updated.reminderEnabled && !updated.isPaid) {
        scheduleBillReminderNotification(updated.id, updated.title, updated.amount, updated.dueDate).catch(() => {});
      } else {
        cancelBillReminderNotification(updated.id).catch(() => {});
      }
      set((state) => ({
        bills: state.bills
          .map((b) => (b.id === id ? updated : b))
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      }));
    }
    return updated;
  },

  removeBill: async (id: string) => {
    cancelBillReminderNotification(id).catch(() => {});
    const ok = await deleteBill(id);
    if (ok) {
      set((state) => ({
        bills: state.bills.filter((b) => b.id !== id)
      }));
    }
    return ok;
  },

  togglePaid: async (id: string) => {
    const current = get().bills.find((b) => b.id === id);
    if (!current) return;
    const nextPaid = !current.isPaid;
    const paidDate = nextPaid ? new Date().toISOString().split("T")[0] : null;

    if (nextPaid) {
      cancelBillReminderNotification(id).catch(() => {});
    } else if (current.reminderEnabled) {
      scheduleBillReminderNotification(id, current.title, current.amount, current.dueDate).catch(() => {});
    }

    const updated = await toggleBillPaid(id, nextPaid, paidDate || undefined);
    if (updated) {
      set((state) => ({
        bills: state.bills.map((b) => (b.id === id ? updated : b))
      }));
    }
  },

  updateConfig: async (updates: Partial<MonthlyBudgetConfig>) => {
    const merged = { ...get().config, ...updates };
    await saveBudgetConfig(merged);
    set({ config: merged });
  },

  setActiveView: (view) => set({ activeView: view }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setStatusFilter: (filter) => set({ statusFilter: filter }),
  setCategoryFilter: (category) => set({ categoryFilter: category }),
  setSelectedDate: (date) => set({ selectedDate: date }),

  setMonth: (year, month) => set({ year, month }),
  prevMonth: () => {
    const { year, month } = get();
    if (month === 0) {
      set({ year: year - 1, month: 11 });
    } else {
      set({ month: month - 1 });
    }
  },
  nextMonth: () => {
    const { year, month } = get();
    if (month === 11) {
      set({ year: year + 1, month: 0 });
    } else {
      set({ month: month + 1 });
    }
  },

  checkAndTriggerBudgetAlerts: async (actualBingoSpent: number, currency = "$") => {
    const { config, updateConfig } = get();
    if (config.budgetAlertsEnabled === false) return;

    const limit = config.monthlyBingoLimit && config.monthlyBingoLimit > 0
      ? config.monthlyBingoLimit
      : (config.monthlyIncome * (config.bingoBankrollPercent || 10)) / 100;

    if (limit <= 0) return;
    const percentUsed = (actualBingoSpent / limit) * 100;

    if (percentUsed >= 100 && !config.hasTriggered100Alert) {
      const { sendBudgetAlertNotification } = await import("@/services/notificationService");
      await sendBudgetAlertNotification(100, actualBingoSpent, limit, currency);
      await updateConfig({ hasTriggered100Alert: true });
    } else if (percentUsed >= 80 && !config.hasTriggered80Alert) {
      const { sendBudgetAlertNotification } = await import("@/services/notificationService");
      await sendBudgetAlertNotification(80, actualBingoSpent, limit, currency);
      await updateConfig({ hasTriggered80Alert: true });
    }
  }
}));

// Helper selector to get bills for a specific year and month
export function getBillsForMonth(bills: BillItem[], year: number, month: number): BillItem[] {
  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  return bills.filter((b) => b.dueDate.startsWith(monthPrefix));
}

// Compute comprehensive budget summary
export function computeBudgetSummary(
  bills: BillItem[],
  config: MonthlyBudgetConfig,
  actualBingoSpent = 0
): BudgetSummary {
  const todayStr = new Date().toISOString().split("T")[0];
  let totalBills = 0;
  let paidBills = 0;
  let unpaidBills = 0;
  let overdueBills = 0;

  for (const b of bills) {
    totalBills += b.amount;
    if (b.isPaid) {
      paidBills += b.amount;
    } else {
      unpaidBills += b.amount;
      if (b.dueDate < todayStr) {
        overdueBills++;
      }
    }
  }

  const savingsBuffer = (config.monthlyIncome * config.savingsGoalPercent) / 100;
  const safeBingoBankroll = Math.max(0, config.monthlyIncome - totalBills - savingsBuffer);
  const netRemaining = config.monthlyIncome - totalBills - actualBingoSpent;

  // Monthly Bingo Limit calculation (explicit limit or safe bankroll allocation)
  const monthlyBingoLimit =
    config.monthlyBingoLimit && config.monthlyBingoLimit > 0
      ? config.monthlyBingoLimit
      : safeBingoBankroll > 0
      ? safeBingoBankroll
      : (config.monthlyIncome * (config.bingoBankrollPercent || 10)) / 100;

  const budgetPercentUsed =
    monthlyBingoLimit > 0 ? (actualBingoSpent / monthlyBingoLimit) * 100 : 0;

  let budgetStatus: "normal" | "warning_80" | "critical_100" = "normal";
  if (budgetPercentUsed >= 100) {
    budgetStatus = "critical_100";
  } else if (budgetPercentUsed >= 80) {
    budgetStatus = "warning_80";
  }

  const budgetRemaining = Math.max(0, monthlyBingoLimit - actualBingoSpent);

  return {
    monthlyIncome: config.monthlyIncome,
    totalBills,
    paidBills,
    unpaidBills,
    overdueBills,
    savingsBuffer,
    safeBingoBankroll,
    actualBingoSpent,
    netRemaining,
    monthlyBingoLimit,
    budgetPercentUsed,
    budgetStatus,
    budgetRemaining
  };
}
