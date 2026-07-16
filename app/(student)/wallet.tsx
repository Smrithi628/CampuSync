/**
 * Student Wallet page — balance, stats, transactions, add funds.
 */
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useData } from "@/context/DataContext";
import { useColors } from "@/hooks/useColors";
import * as Haptics from "expo-haptics";

export default function WalletScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { wallet, transactions, topUpWallet, loading, refresh } = useData();
  const [showAdd, setShowAdd] = useState(false);
  const [amount, setAmount] = useState("");
  const [adding, setAdding] = useState(false);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  async function handleAdd() {
    const n = Number(amount);
    if (!amount || isNaN(n) || n <= 0) {
      Alert.alert("Invalid Amount", "Enter a valid amount.");
      return;
    }
    if (n > 10000) {
      Alert.alert("Limit Exceeded", "Maximum top-up is ₹10,000 at a time.");
      return;
    }
    setAdding(true);
    await topUpWallet(n);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setAdding(false);
    setAmount("");
    setShowAdd(false);
  }

  const QUICK = [100, 200, 500, 1000];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: topPadding + 16, paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={colors.primary} />}
      >
        {/* Balance card */}
        <View style={[styles.balanceCard, { backgroundColor: colors.primary }]}>
          <MaterialCommunityIcons name="wallet" size={28} color="rgba(255,255,255,0.7)" />
          <Text style={styles.balanceLabel}>Current Balance</Text>
          <Text style={styles.balanceAmount}>₹{wallet.balance.toLocaleString("en-IN")}</Text>
          <Pressable
            style={styles.addBtn}
            onPress={() => setShowAdd(true)}
          >
            <Feather name="plus" size={16} color={colors.primary} />
            <Text style={[styles.addBtnText, { color: colors.primary }]}>Add Funds</Text>
          </Pressable>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <MaterialCommunityIcons name="arrow-down-circle" size={22} color={colors.success} />
            <Text style={[styles.statValue, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
              ₹{wallet.totalAdded.toLocaleString("en-IN")}
            </Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Total Added</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <MaterialCommunityIcons name="arrow-up-circle" size={22} color={colors.destructive} />
            <Text style={[styles.statValue, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
              ₹{wallet.totalSpent.toLocaleString("en-IN")}
            </Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Total Spent</Text>
          </View>
        </View>

        {/* Transaction history */}
        <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          Transaction History
        </Text>
        {transactions.length === 0 && (
          <View style={styles.empty}>
            <Feather name="credit-card" size={36} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No transactions yet</Text>
          </View>
        )}
        {transactions.map((tx) => (
          <View key={tx.id} style={[styles.txRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.txIcon, { backgroundColor: tx.type === "credit" ? colors.success + "20" : colors.destructive + "20" }]}>
              <Feather name={tx.type === "credit" ? "arrow-down-left" : "arrow-up-right"} size={16} color={tx.type === "credit" ? colors.success : colors.destructive} />
            </View>
            <View style={styles.txInfo}>
              <Text style={[styles.txDesc, { color: colors.foreground, fontFamily: "Inter_500Medium" }]} numberOfLines={1}>
                {tx.description}
              </Text>
              <Text style={[styles.txDate, { color: colors.mutedForeground }]}>
                {new Date(tx.timestamp).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
              </Text>
            </View>
            <Text style={[styles.txAmount, { color: tx.type === "credit" ? colors.success : colors.destructive, fontFamily: "Inter_700Bold" }]}>
              {tx.type === "credit" ? "+" : "-"}₹{tx.amount}
            </Text>
          </View>
        ))}
      </ScrollView>

      {/* Add Funds Modal */}
      <Modal visible={showAdd} transparent animationType="slide" onRequestClose={() => setShowAdd(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setShowAdd(false)}>
          <Pressable style={[styles.modalSheet, { backgroundColor: colors.card, paddingBottom: insets.bottom + 24 }]}>
            <View style={[styles.handle, { backgroundColor: colors.border }]} />
            <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
              Add Funds
            </Text>
            <Text style={[styles.modalSub, { color: colors.mutedForeground }]}>
              This is a demo wallet — no real payment
            </Text>

            <View style={[styles.amountInputWrap, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <Text style={[styles.rupeeSymbol, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>₹</Text>
              <TextInput
                style={[styles.amountInput, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}
                value={amount}
                onChangeText={setAmount}
                placeholder="0"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numeric"
                autoFocus
              />
            </View>

            <View style={styles.quickRow}>
              {QUICK.map((q) => (
                <Pressable
                  key={q}
                  style={[styles.quickChip, { backgroundColor: colors.muted, borderColor: colors.border }]}
                  onPress={() => setAmount(String(q))}
                >
                  <Text style={[styles.quickText, { color: colors.foreground }]}>₹{q}</Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              style={[styles.confirmBtn, { backgroundColor: colors.primary, opacity: adding ? 0.7 : 1 }]}
              onPress={handleAdd}
              disabled={adding}
            >
              {adding ? <ActivityIndicator color="#fff" /> : (
                <Text style={[styles.confirmText, { fontFamily: "Inter_700Bold" }]}>Add ₹{amount || "0"}</Text>
              )}
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 20 },
  balanceCard: { borderRadius: 20, padding: 24, alignItems: "center", marginBottom: 20, shadowColor: "#3d5af1", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 6 },
  balanceLabel: { color: "rgba(255,255,255,0.75)", fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 8 },
  balanceAmount: { color: "#fff", fontSize: 44, fontFamily: "Inter_700Bold", marginVertical: 4 },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#fff", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, marginTop: 8 },
  addBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  statsRow: { flexDirection: "row", gap: 12, marginBottom: 24 },
  statCard: { flex: 1, borderRadius: 16, padding: 16, alignItems: "center", borderWidth: 1, gap: 6 },
  statValue: { fontSize: 20 },
  statLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  sectionTitle: { fontSize: 18, marginBottom: 12 },
  empty: { alignItems: "center", paddingVertical: 40, gap: 10 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  txRow: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 8, gap: 12 },
  txIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  txInfo: { flex: 1 },
  txDesc: { fontSize: 14 },
  txDate: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  txAmount: { fontSize: 15 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingTop: 12 },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 20 },
  modalTitle: { fontSize: 22, marginBottom: 4 },
  modalSub: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 20 },
  amountInputWrap: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, marginBottom: 16 },
  rupeeSymbol: { fontSize: 24, marginRight: 8 },
  amountInput: { flex: 1, fontSize: 32 },
  quickRow: { flexDirection: "row", gap: 8, marginBottom: 20 },
  quickChip: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1, alignItems: "center" },
  quickText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  confirmBtn: { borderRadius: 14, paddingVertical: 16, alignItems: "center" },
  confirmText: { color: "#fff", fontSize: 16 },
});
