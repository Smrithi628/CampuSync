/**
 * Admin Wallet Analytics — revenue by stream/event, registration stats.
 */
import React from "react";
import {
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useData } from "@/context/DataContext";
import { useColors } from "@/hooks/useColors";

const STREAMS = ["CSE", "ECE", "EEE", "Mechanical", "Civil", "Biotechnology"];

export default function AnalyticsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { events, registrations, allUsers, allTransactions, loading, refresh } = useData();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const totalRevenue = registrations.reduce((sum, r) => sum + r.amountPaid, 0);
  const totalRegs = registrations.length;
  const uniqueStudents = new Set(registrations.map((r) => r.userId)).size;

  // Revenue by stream
  const streamRevenue = STREAMS.map((stream) => {
    const streamEventIds = events.filter((e) => e.stream === stream).map((e) => e.id);
    const rev = registrations
      .filter((r) => streamEventIds.includes(r.eventId))
      .reduce((sum, r) => sum + r.amountPaid, 0);
    const regCount = registrations.filter((r) => streamEventIds.includes(r.eventId)).length;
    return { stream, rev, regCount };
  }).sort((a, b) => b.rev - a.rev);

  // Revenue by event (top 5)
  const eventRevenue = events.map((event) => {
    const rev = registrations
      .filter((r) => r.eventId === event.id)
      .reduce((sum, r) => sum + r.amountPaid, 0);
    const count = registrations.filter((r) => r.eventId === event.id).length;
    return { event, rev, count };
  }).sort((a, b) => b.rev - a.rev).slice(0, 6);

  // Most popular event
  const mostPop = [...eventRevenue].sort((a, b) => b.count - a.count)[0];

  // Recent registrations with student info
  const recentRegs = registrations
    .slice(-10)
    .reverse()
    .map((r) => ({
      reg: r,
      event: events.find((e) => e.id === r.eventId),
      student: allUsers.find((u) => u.id === r.userId),
    }))
    .filter((x) => x.event && x.student);

  const maxStreamRev = Math.max(...streamRevenue.map((s) => s.rev), 1);

  const streamColors: Record<string, string> = {
    CSE: colors.streamCSE,
    ECE: colors.streamECE,
    EEE: colors.streamEEE,
    Mechanical: colors.streamMech,
    Civil: colors.streamCivil,
    Biotechnology: colors.streamBio,
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: topPadding + 16, paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={colors.primary} />}
      >
        <Text style={[styles.pageTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          Analytics
        </Text>

        {/* Note banner */}
        <View style={[styles.noteBanner, { backgroundColor: colors.secondary }]}>
          <Feather name="info" size={14} color={colors.primary} />
          <Text style={[styles.noteText, { color: colors.primary }]}>
            Revenue is displayed as analytics only — not added to admin wallet
          </Text>
        </View>

        {/* KPI cards */}
        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, { backgroundColor: colors.primary }]}>
            <MaterialCommunityIcons name="currency-inr" size={20} color="rgba(255,255,255,0.8)" />
            <Text style={styles.kpiVal}>₹{totalRevenue.toLocaleString("en-IN")}</Text>
            <Text style={styles.kpiLbl}>Total Revenue</Text>
          </View>
          <View style={styles.kpiRight}>
            <View style={[styles.kpiSmall, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.kpiSmallVal, { color: colors.success, fontFamily: "Inter_700Bold" }]}>{totalRegs}</Text>
              <Text style={[styles.kpiSmallLbl, { color: colors.mutedForeground }]}>Total Registrations</Text>
            </View>
            <View style={[styles.kpiSmall, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.kpiSmallVal, { color: colors.warning, fontFamily: "Inter_700Bold" }]}>{uniqueStudents}</Text>
              <Text style={[styles.kpiSmallLbl, { color: colors.mutedForeground }]}>Students Registered</Text>
            </View>
          </View>
        </View>

        {/* Most popular */}
        {mostPop && (
          <View style={[styles.popularCard, { backgroundColor: colors.success + "15", borderColor: colors.success + "30" }]}>
            <View style={[styles.popularIcon, { backgroundColor: colors.success + "25" }]}>
              <MaterialCommunityIcons name="star" size={20} color={colors.success} />
            </View>
            <View style={styles.popularInfo}>
              <Text style={[styles.popularLabel, { color: colors.mutedForeground }]}>Most Popular Event</Text>
              <Text style={[styles.popularName, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]} numberOfLines={1}>
                {mostPop.event.title}
              </Text>
              <Text style={[styles.popularSub, { color: colors.mutedForeground }]}>
                {mostPop.count} registrations · {mostPop.event.stream}
              </Text>
            </View>
          </View>
        )}

        {/* Revenue by stream */}
        <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          Revenue by Stream
        </Text>
        <View style={[styles.barCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {streamRevenue.map(({ stream, rev, regCount }) => (
            <View key={stream} style={styles.barRow}>
              <Text style={[styles.barLabel, { color: colors.foreground, fontFamily: "Inter_500Medium" }]}>
                {stream.length > 8 ? stream.substring(0, 7) + "…" : stream}
              </Text>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    { backgroundColor: streamColors[stream] ?? colors.primary, width: `${(rev / maxStreamRev) * 100}%` },
                  ]}
                />
              </View>
              <View style={styles.barMeta}>
                <Text style={[styles.barRevText, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                  ₹{rev}
                </Text>
                <Text style={[styles.barCountText, { color: colors.mutedForeground }]}>
                  {regCount}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Revenue by event */}
        <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          Top Events by Revenue
        </Text>
        {eventRevenue.map(({ event, rev, count }, i) => (
          <View key={event.id} style={[styles.eventRevRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.rankBadge, { backgroundColor: i < 3 ? colors.warning + "25" : colors.muted }]}>
              <Text style={[styles.rankText, { color: i < 3 ? colors.warning : colors.mutedForeground, fontFamily: "Inter_700Bold" }]}>
                #{i + 1}
              </Text>
            </View>
            <View style={styles.eventRevInfo}>
              <Text style={[styles.eventRevTitle, { color: colors.foreground, fontFamily: "Inter_500Medium" }]} numberOfLines={1}>
                {event.title}
              </Text>
              <Text style={[styles.eventRevStream, { color: colors.mutedForeground }]}>
                {event.stream} · {count} registered
              </Text>
            </View>
            <Text style={[styles.eventRevAmount, { color: colors.success, fontFamily: "Inter_700Bold" }]}>
              ₹{rev}
            </Text>
          </View>
        ))}

        {/* Recent registrations */}
        <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          Recent Registrations
        </Text>
        {recentRegs.length === 0 && (
          <View style={styles.empty}>
            <Feather name="inbox" size={32} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No registrations yet</Text>
          </View>
        )}
        {recentRegs.map(({ reg, event, student }) => (
          <View key={reg.id} style={[styles.txRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.txAvatar, { backgroundColor: colors.primary }]}>
              <Text style={styles.txAvatarText}>{student!.fullName.charAt(0)}</Text>
            </View>
            <View style={styles.txInfo}>
              <Text style={[styles.txName, { color: colors.foreground, fontFamily: "Inter_500Medium" }]}>
                {student!.fullName}
              </Text>
              <Text style={[styles.txEvent, { color: colors.mutedForeground }]} numberOfLines={1}>
                {event!.title}
              </Text>
              <Text style={[styles.txDate, { color: colors.mutedForeground }]}>
                {new Date(reg.registrationDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
              </Text>
            </View>
            <Text style={[styles.txAmount, { color: colors.success, fontFamily: "Inter_700Bold" }]}>
              ₹{reg.amountPaid}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 20 },
  pageTitle: { fontSize: 26, marginBottom: 12 },
  noteBanner: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 12, padding: 12, marginBottom: 20 },
  noteText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  kpiRow: { flexDirection: "row", gap: 12, marginBottom: 20 },
  kpiCard: { flex: 1.2, borderRadius: 18, padding: 18, justifyContent: "flex-end", shadowColor: "#3d5af1", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 4 },
  kpiVal: { color: "#fff", fontSize: 28, fontFamily: "Inter_700Bold", marginVertical: 4 },
  kpiLbl: { color: "rgba(255,255,255,0.75)", fontSize: 12, fontFamily: "Inter_400Regular" },
  kpiRight: { flex: 1, gap: 10 },
  kpiSmall: { flex: 1, borderRadius: 14, padding: 12, borderWidth: 1, justifyContent: "center" },
  kpiSmallVal: { fontSize: 22 },
  kpiSmallLbl: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  popularCard: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 24 },
  popularIcon: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  popularInfo: { flex: 1 },
  popularLabel: { fontSize: 11, fontFamily: "Inter_400Regular", marginBottom: 2 },
  popularName: { fontSize: 15 },
  popularSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  sectionTitle: { fontSize: 18, marginBottom: 14 },
  barCard: { borderRadius: 16, padding: 16, borderWidth: 1, marginBottom: 24, gap: 14 },
  barRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  barLabel: { fontSize: 12, width: 68 },
  barTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: "#e2e8f0", overflow: "hidden" },
  barFill: { height: 8, borderRadius: 4, minWidth: 4 },
  barMeta: { width: 64, alignItems: "flex-end" },
  barRevText: { fontSize: 12 },
  barCountText: { fontSize: 11 },
  eventRevRow: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 8, gap: 10 },
  rankBadge: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rankText: { fontSize: 12 },
  eventRevInfo: { flex: 1 },
  eventRevTitle: { fontSize: 14 },
  eventRevStream: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  eventRevAmount: { fontSize: 15 },
  empty: { alignItems: "center", paddingVertical: 32, gap: 8 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  txRow: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 8, gap: 10 },
  txAvatar: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  txAvatarText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  txInfo: { flex: 1 },
  txName: { fontSize: 14 },
  txEvent: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  txDate: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  txAmount: { fontSize: 14 },
});
