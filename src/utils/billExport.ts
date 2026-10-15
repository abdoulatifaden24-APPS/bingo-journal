import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { BillItem, MonthlyBudgetConfig } from "@/types";

function escapeCsv(value: string | number | null | undefined): string {
  if (value == null) return "";
  const str = String(value);
  if (str.includes(",") || str.includes("\n") || str.includes('"')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatBillsToCsv(
  bills: BillItem[],
  config: MonthlyBudgetConfig,
  monthLabel: string,
  currency = "$"
): string {
  const headers = [
    "Due Date",
    "Bill / Expense",
    "Category",
    "Amount",
    "Frequency",
    "Status",
    "Paid Date",
    "Reminder Enabled",
    "Notes"
  ];

  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];

  const rows = bills.map((b) => {
    let status = "Pending";
    if (b.isPaid) {
      status = "PAID";
    } else if (b.dueDate < todayStr) {
      status = "OVERDUE";
    }

    return [
      escapeCsv(b.dueDate),
      escapeCsv(b.title),
      escapeCsv(b.category.toUpperCase()),
      escapeCsv(`${currency}${b.amount.toFixed(2)}`),
      escapeCsv(b.frequency),
      escapeCsv(status),
      escapeCsv(b.paidDate || "-"),
      escapeCsv(b.reminderEnabled ? "Yes" : "No"),
      escapeCsv(b.notes || "")
    ].join(",");
  });

  const totalBills = bills.reduce((sum, b) => sum + b.amount, 0);
  const paidBills = bills.filter((b) => b.isPaid).reduce((sum, b) => sum + b.amount, 0);
  const unpaidBills = totalBills - paidBills;
  const savingsBuffer = (config.monthlyIncome * config.savingsGoalPercent) / 100;
  const safeBankroll = Math.max(0, config.monthlyIncome - totalBills - savingsBuffer);

  const summarySection = [
    "",
    `"--- MONTHLY BUDGET SUMMARY (${escapeCsv(monthLabel)}) ---"`,
    `"Monthly Income",${escapeCsv(`${currency}${config.monthlyIncome.toFixed(2)}`)}`,
    `"Total Bills / Fixed",${escapeCsv(`${currency}${totalBills.toFixed(2)}`)}`,
    `"Bills Paid",${escapeCsv(`${currency}${paidBills.toFixed(2)}`)}`,
    `"Bills Remaining Due",${escapeCsv(`${currency}${unpaidBills.toFixed(2)}`)}`,
    `"Savings Vault (${config.savingsGoalPercent}%)",${escapeCsv(`${currency}${savingsBuffer.toFixed(2)}`)}`,
    `"Safe Bingo Bankroll",${escapeCsv(`${currency}${safeBankroll.toFixed(2)}`)}`
  ];

  return [headers.join(","), ...rows, ...summarySection].join("\n");
}

export async function exportBillsToExcel(
  bills: BillItem[],
  config: MonthlyBudgetConfig,
  monthLabel: string,
  currency = "$"
): Promise<void> {
  const csvContent = formatBillsToCsv(bills, config, monthLabel, currency);
  const sanitizedMonth = monthLabel.replace(/[^a-zA-Z0-9]/g, "_").toLowerCase();
  const timestamp = new Date().toISOString().slice(0, 10);
  const fileName = `budget-bills-${sanitizedMonth}-${timestamp}.csv`;

  const file = new File(Paths.document, fileName);
  await file.create();
  await file.write(csvContent);

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType: "text/csv",
      dialogTitle: `Export Budget & Bills (${monthLabel})`
    });
  }
}
