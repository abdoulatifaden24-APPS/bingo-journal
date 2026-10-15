import React from "react";
import { View, Text, Pressable, ScrollView, TextInput } from "react-native";
import {
  Check,
  Search,
  FileSpreadsheet,
  Edit2,
  Trash2,
  AlertCircle,
  Clock,
  CheckCircle2,
  Home,
  Truck,
  Droplets,
  Zap,
  Shield,
  Smartphone,
  ShoppingCart,
  CreditCard,
  Tag
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useSettingsStore } from "@/store/useSettingsStore";
import { BillItem, BillCategory } from "@/types";

interface BillsExcelTableProps {
  bills: BillItem[];
  currency: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  statusFilter: "all" | "pending" | "paid" | "overdue";
  onStatusFilterChange: (f: "all" | "pending" | "paid" | "overdue") => void;
  categoryFilter: string;
  onCategoryFilterChange: (c: string) => void;
  onTogglePaid: (id: string) => void;
  onEditBill: (bill: BillItem) => void;
  onDeleteBill: (id: string) => void;
  onExportExcel: () => void;
  onAddNewBill: () => void;
}

const CATEGORY_META: Record<BillCategory, { label: string; icon: any; color: string }> = {
  housing: { label: "Housing", icon: Home, color: "#3B82F6" },
  vehicle: { label: "Vehicle", icon: Truck, color: "#F59E0B" },
  utilities: { label: "Utilities", icon: Droplets, color: "#06B6D4" },
  insurance: { label: "Insurance", icon: Shield, color: "#10B981" },
  phone: { label: "Phone/Net", icon: Smartphone, color: "#8B5CF6" },
  groceries: { label: "Groceries", icon: ShoppingCart, color: "#EC4899" },
  credit: { label: "Credit/Loan", icon: CreditCard, color: "#EF4444" },
  entertainment: { label: "Fun/Bingo", icon: Tag, color: "#F97316" },
  other: { label: "Other", icon: Tag, color: "#9CA3AF" }
};

export default function BillsExcelTable({
  bills,
  currency,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  onTogglePaid,
  onEditBill,
  onDeleteBill,
  onExportExcel,
  onAddNewBill
}: BillsExcelTableProps) {
  const palette = useSettingsStore((s) => s.palette);
  const todayStr = new Date().toISOString().split("T")[0];

  // Filtering logic
  const filteredBills = bills.filter((b) => {
    // Search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = b.title.toLowerCase().includes(q);
      const matchCategory = b.category.toLowerCase().includes(q);
      const matchNotes = (b.notes || "").toLowerCase().includes(q);
      if (!matchTitle && !matchCategory && !matchNotes) return false;
    }

    // Status
    if (statusFilter === "paid" && !b.isPaid) return false;
    if (statusFilter === "pending" && (b.isPaid || b.dueDate < todayStr)) return false;
    if (statusFilter === "overdue" && (b.isPaid || b.dueDate >= todayStr)) return false;

    // Category
    if (categoryFilter !== "all" && b.category !== categoryFilter) return false;

    return true;
  });

  const totalFilteredAmount = filteredBills.reduce((sum, b) => sum + b.amount, 0);
  const paidFilteredAmount = filteredBills.filter((b) => b.isPaid).reduce((sum, b) => sum + b.amount, 0);
  const unpaidFilteredAmount = totalFilteredAmount - paidFilteredAmount;

  return (
    <View style={{ gap: 14 }}>
      {/* Toolbar: Search, Filter & Excel Export */}
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          {/* Search Bar */}
          <View
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: palette.surface,
              borderRadius: 14,
              paddingHorizontal: 12,
              borderWidth: 1,
              borderColor: palette.border
            }}
          >
            <Search size={16} color={palette.textMuted} style={{ marginRight: 8 }} />
            <TextInput
              value={searchQuery}
              onChangeText={onSearchChange}
              placeholder="Search rent, truck, water..."
              placeholderTextColor={palette.textMuted}
              style={{
                flex: 1,
                paddingVertical: 10,
                fontSize: 13,
                fontFamily: "Inter_600SemiBold",
                color: palette.textPrimary
              }}
            />
          </View>

          {/* Export to Excel Button */}
          <Pressable
            onPress={onExportExcel}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              backgroundColor: "#107C41", // Excel official brand green
              paddingHorizontal: 12,
              paddingVertical: 10,
              borderRadius: 14
            }}
          >
            <FileSpreadsheet size={16} color="#FFFFFF" />
            <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: "#FFFFFF" }}>
              Export .csv
            </Text>
          </Pressable>
        </View>

        {/* Status Filter Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {[
            { id: "all", label: `All (${bills.length})` },
            {
              id: "pending",
              label: `Due Soon (${bills.filter((b) => !b.isPaid && b.dueDate >= todayStr).length})`
            },
            {
              id: "overdue",
              label: `Overdue (${bills.filter((b) => !b.isPaid && b.dueDate < todayStr).length})`
            },
            {
              id: "paid",
              label: `Paid (${bills.filter((b) => b.isPaid).length})`
            }
          ].map((pill) => {
            const isSelected = statusFilter === pill.id;
            return (
              <Pressable
                key={pill.id}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  onStatusFilterChange(pill.id as any);
                }}
                style={{
                  paddingVertical: 6,
                  paddingHorizontal: 12,
                  borderRadius: 18,
                  backgroundColor: isSelected ? palette.accent : palette.surface,
                  borderWidth: 1,
                  borderColor: isSelected ? palette.accent : palette.border
                }}
              >
                <Text
                  style={{
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 12,
                    color: isSelected ? "#0F0A18" : palette.textSecondary
                  }}
                >
                  {pill.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Excel Spreadsheet Ledger Container */}
      <View
        style={{
          backgroundColor: palette.surface,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: palette.border,
          overflow: "hidden"
        }}
      >
        {/* Table Title Bar */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            paddingHorizontal: 16,
            paddingVertical: 12,
            backgroundColor: palette.surfaceAlt,
            borderBottomWidth: 1,
            borderBottomColor: palette.border
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <FileSpreadsheet size={16} color="#107C41" />
            <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 15, color: palette.textPrimary }}>
              Expenses & Bills Sheet
            </Text>
            <View
              style={{
                backgroundColor: "rgba(16, 124, 65, 0.15)",
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 8
              }}
            >
              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 10, color: "#107C41" }}>
                EXCEL VIEW
              </Text>
            </View>
          </View>
          <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textMuted }}>
            {filteredBills.length} records
          </Text>
        </View>

        {/* Horizontal scrollable Excel table grid */}
        <ScrollView horizontal showsHorizontalScrollIndicator={true}>
          <View style={{ minWidth: 640 }}>
            {/* Table Header Row */}
            <View
              style={{
                flexDirection: "row",
                backgroundColor: palette.surfaceAlt,
                borderBottomWidth: 1,
                borderBottomColor: palette.border,
                paddingVertical: 10,
                paddingHorizontal: 12
              }}
            >
              <View style={{ width: 44, alignItems: "center" }}>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textMuted }}>
                  PAID
                </Text>
              </View>
              <View style={{ width: 100 }}>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textMuted }}>
                  DUE DATE
                </Text>
              </View>
              <View style={{ width: 110 }}>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textMuted }}>
                  CATEGORY
                </Text>
              </View>
              <View style={{ width: 180 }}>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textMuted }}>
                  BILL / EXPENSE
                </Text>
              </View>
              <View style={{ width: 90, alignItems: "flex-end", paddingRight: 8 }}>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textMuted }}>
                  AMOUNT
                </Text>
              </View>
              <View style={{ width: 90 }}>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textMuted }}>
                  STATUS
                </Text>
              </View>
              <View style={{ width: 70, alignItems: "center" }}>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textMuted }}>
                  EDIT
                </Text>
              </View>
            </View>

            {/* Table Body Rows */}
            {filteredBills.length === 0 ? (
              <View style={{ paddingVertical: 40, alignItems: "center", justifyContent: "center", gap: 10 }}>
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 16, color: palette.textPrimary }}>
                  No bills found in this sheet
                </Text>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 13, color: palette.textMuted }}>
                  Tap below to add your first bill (e.g. Rent, Truck payment, Water).
                </Text>
                <Pressable
                  onPress={onAddNewBill}
                  style={{
                    backgroundColor: palette.accent,
                    paddingHorizontal: 16,
                    paddingVertical: 8,
                    borderRadius: 12,
                    marginTop: 4
                  }}
                >
                  <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 13, color: "#0F0A18" }}>
                    + Add New Bill
                  </Text>
                </Pressable>
              </View>
            ) : (
              filteredBills.map((bill, index) => {
                const meta = CATEGORY_META[bill.category] || CATEGORY_META.other;
                const IconComp = meta.icon;
                const isOverdue = !bill.isPaid && bill.dueDate < todayStr;
                const isEvenRow = index % 2 === 0;

                return (
                  <Pressable
                    key={bill.id}
                    onPress={() => onEditBill(bill)}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      paddingVertical: 12,
                      paddingHorizontal: 12,
                      backgroundColor: isEvenRow ? palette.surface : palette.surfaceAlt,
                      borderBottomWidth: 1,
                      borderBottomColor: palette.border
                    }}
                  >
                    {/* 1-Tap Paid Checkbox */}
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        Haptics.selectionAsync().catch(() => {});
                        onTogglePaid(bill.id);
                      }}
                      hitSlop={8}
                      style={{ width: 44, alignItems: "center" }}
                    >
                      <View
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: 6,
                          backgroundColor: bill.isPaid ? palette.success : "transparent",
                          borderWidth: 2,
                          borderColor: bill.isPaid ? palette.success : palette.textMuted,
                          alignItems: "center",
                          justifyContent: "center"
                        }}
                      >
                        {bill.isPaid && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
                      </View>
                    </Pressable>

                    {/* Due Date */}
                    <View style={{ width: 100 }}>
                      <Text
                        style={{
                          fontFamily: "Inter_600SemiBold",
                          fontSize: 12,
                          color: isOverdue ? "#EF4444" : palette.textPrimary,
                          textDecorationLine: bill.isPaid ? "line-through" : "none"
                        }}
                      >
                        {bill.dueDate}
                      </Text>
                      {bill.paidDate && (
                        <Text style={{ fontFamily: "Inter_400Regular", fontSize: 10, color: palette.success }}>
                          Paid {bill.paidDate.slice(5)}
                        </Text>
                      )}
                    </View>

                    {/* Category Pill */}
                    <View style={{ width: 110 }}>
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 4,
                          paddingVertical: 3,
                          paddingHorizontal: 8,
                          borderRadius: 8,
                          backgroundColor: `${meta.color}20`,
                          alignSelf: "flex-start"
                        }}
                      >
                        <IconComp size={11} color={meta.color} />
                        <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 10, color: meta.color }}>
                          {meta.label}
                        </Text>
                      </View>
                    </View>

                    {/* Bill Title & Notes */}
                    <View style={{ width: 180, paddingRight: 8 }}>
                      <Text
                        numberOfLines={1}
                        style={{
                          fontFamily: "Baloo2_700Bold",
                          fontSize: 14,
                          color: palette.textPrimary,
                          textDecorationLine: bill.isPaid ? "line-through" : "none"
                        }}
                      >
                        {bill.title}
                      </Text>
                      {Boolean(bill.notes) && (
                        <Text
                          numberOfLines={1}
                          style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}
                        >
                          {bill.notes}
                        </Text>
                      )}
                    </View>

                    {/* Amount */}
                    <View style={{ width: 90, alignItems: "flex-end", paddingRight: 8 }}>
                      <Text
                        style={{
                          fontFamily: "Baloo2_700Bold",
                          fontSize: 14,
                          color: bill.isPaid ? palette.textMuted : palette.textPrimary
                        }}
                      >
                        {currency}{bill.amount.toFixed(2)}
                      </Text>
                    </View>

                    {/* Status Badge */}
                    <View style={{ width: 90 }}>
                      {bill.isPaid ? (
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 3,
                            backgroundColor: "rgba(16, 185, 129, 0.15)",
                            paddingHorizontal: 6,
                            paddingVertical: 2,
                            borderRadius: 6,
                            alignSelf: "flex-start"
                          }}
                        >
                          <CheckCircle2 size={10} color={palette.success} />
                          <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 10, color: palette.success }}>
                            PAID
                          </Text>
                        </View>
                      ) : isOverdue ? (
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 3,
                            backgroundColor: "rgba(239, 68, 68, 0.15)",
                            paddingHorizontal: 6,
                            paddingVertical: 2,
                            borderRadius: 6,
                            alignSelf: "flex-start"
                          }}
                        >
                          <AlertCircle size={10} color="#EF4444" />
                          <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 10, color: "#EF4444" }}>
                            OVERDUE
                          </Text>
                        </View>
                      ) : (
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 3,
                            backgroundColor: "rgba(245, 158, 11, 0.15)",
                            paddingHorizontal: 6,
                            paddingVertical: 2,
                            borderRadius: 6,
                            alignSelf: "flex-start"
                          }}
                        >
                          <Clock size={10} color="#F59E0B" />
                          <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 10, color: "#F59E0B" }}>
                            PENDING
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* Action Buttons */}
                    <View style={{ width: 70, flexDirection: "row", justifyContent: "center", gap: 10 }}>
                      <Pressable
                        onPress={() => onEditBill(bill)}
                        hitSlop={8}
                        style={{ padding: 4 }}
                      >
                        <Edit2 size={14} color={palette.textSecondary} />
                      </Pressable>
                      <Pressable
                        onPress={() => onDeleteBill(bill.id)}
                        hitSlop={8}
                        style={{ padding: 4 }}
                      >
                        <Trash2 size={14} color="#EF4444" />
                      </Pressable>
                    </View>
                  </Pressable>
                );
              })
            )}

            {/* Total Summary Row (Excel Footer) */}
            {filteredBills.length > 0 && (
              <View
                style={{
                  flexDirection: "row",
                  backgroundColor: palette.surfaceAlt,
                  paddingVertical: 12,
                  paddingHorizontal: 12,
                  borderTopWidth: 2,
                  borderTopColor: palette.border
                }}
              >
                <View style={{ width: 44 }} />
                <View style={{ width: 210 }}>
                  <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 13, color: palette.textPrimary }}>
                    TOTAL ({filteredBills.length} Items):
                  </Text>
                  <Text style={{ fontFamily: "Inter_400Regular", fontSize: 10, color: palette.textMuted }}>
                    Paid: {currency}{paidFilteredAmount.toFixed(2)} | Due: {currency}{unpaidFilteredAmount.toFixed(2)}
                  </Text>
                </View>
                <View style={{ width: 170, alignItems: "flex-end", paddingRight: 8 }}>
                  <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 15, color: palette.accent }}>
                    {currency}{totalFilteredAmount.toFixed(2)}
                  </Text>
                </View>
                <View style={{ width: 160 }} />
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}
