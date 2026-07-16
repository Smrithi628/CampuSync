/**
 * Admin Dashboard — stream management cards + overall calendar overview.
 */
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useColors } from "@/hooks/useColors";
import StreamCard from "@/components/StreamCard";
import MiniCalendar from "@/components/MiniCalendar";
import AddEventModal from "@/components/AddEventModal";
import { Event } from "@/services/storage";

const STREAMS = ["CSE", "ECE", "EEE", "Mechanical", "Civil", "Biotechnology"];

export default function AdminDashboard() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { events, allEvents, registrations, allUsers, loading, refresh, addEvent } = useData();
  const [showAddModal, setShowAddModal] = useState(false);
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const now = new Date();
  const totalEvents = events.length;
  const totalRegs = registrations.length;
  const students = allUsers.filter((u) => u.role === "student").length;

  const stats = [
    { label: "Events", value: totalEvents, icon: "calendar-multiple", color: colors.primary },
    { label: "Registrations", value: totalRegs, icon: "ticket-confirmation-outline", color: colors.success },
    { label: "Students", value: students, icon: "account-group-outline", color: colors.warning },
  ];

  function streamEventCount(s: string) {
    return events.filter((e) => e.stream === s).length;
  }

  async function handleAddEvent(data: Omit<Event, "id" | "createdAt">) {
    await addEvent(data);
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: topPadding + 16, paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={colors.primary} />}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.greetSub, { color: colors.mutedForeground }]}>Admin Panel</Text>
            <Text style={[styles.greetName, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
              {user?.fullName?.split(" ")[0]}
            </Text>
          </View>
          <View style={[styles.adminBadge, { backgroundColor: colors.warning + "20" }]}>
            <MaterialCommunityIcons name="shield-account" size={14} color={colors.warning} />
            <Text style={[styles.adminBadgeText, { color: colors.warning }]}>Admin</Text>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          {stats.map((s, i) => (
            <View key={i} style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <MaterialCommunityIcons name={s.icon as any} size={20} color={s.color} />
              <Text style={[styles.statVal, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>{s.value}</Text>
              <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Calendar overview */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
            Event Calendar
          </Text>
        </View>
        <MiniCalendar eventDates={events.map((e) => e.date)} />

        {/* Add event button */}
        <Pressable
          style={[styles.addEventBtn, { backgroundColor: colors.primary }]}
          onPress={() => setShowAddModal(true)}
        >
          <Feather name="plus" size={18} color="#fff" />
          <Text style={styles.addEventText}>Add New Event</Text>
        </Pressable>

        {/* Stream cards */}
        <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          Manage Streams
        </Text>
        <View style={styles.streamGrid}>
          {STREAMS.map((s) => (
            <StreamCard
              key={s}
              stream={s}
              eventCount={streamEventCount(s)}
              onPress={() => router.push({ pathname: "/(admin)/stream/[id]", params: { id: s } })}
            />
          ))}
        </View>

        {/* Recent registrations */}
        <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          Recent Registrations
        </Text>
        {registrations.length === 0 && (
          <View style={styles.empty}>
            <Feather name="inbox" size={32} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No registrations yet</Text>
          </View>
        )}
        {registrations.slice(-5).reverse().map((reg) => {
          const event = allEvents.find((e) => e.id === reg.eventId);
          const student = allUsers.find((u) => u.id === reg.userId);
          if (!event || !student) return null;
          return (
            <View key={reg.id} style={[styles.regRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={[styles.regIcon, { backgroundColor: colors.success + "20" }]}>
                <Feather name="user-check" size={15} color={colors.success} />
              </View>
              <View style={styles.regInfo}>
                <Text style={[styles.regName, { color: colors.foreground, fontFamily: "Inter_500Medium" }]}>
                  {student.fullName}
                </Text>
                <Text style={[styles.regEvent, { color: colors.mutedForeground }]} numberOfLines={1}>
                  {event.title}
                </Text>
              </View>
              <Text style={[styles.regFee, { color: colors.success, fontFamily: "Inter_600SemiBold" }]}>
                ₹{reg.amountPaid}
              </Text>
            </View>
          );
        })}
      </ScrollView>

      <AddEventModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSave={handleAddEvent}
        createdBy={user?.id ?? ""}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 20 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  greetSub: { fontSize: 13, fontFamily: "Inter_400Regular" },
  greetName: { fontSize: 24 },
  adminBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  adminBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 20 },
  statCard: { flex: 1, borderRadius: 14, padding: 14, alignItems: "center", borderWidth: 1, gap: 4 },
  statVal: { fontSize: 22 },
  statLbl: { fontSize: 11, fontFamily: "Inter_400Regular" },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sectionTitle: { fontSize: 18, marginBottom: 14 },
  addEventBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 14, paddingVertical: 14, marginBottom: 24 },
  addEventText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  streamGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  empty: { alignItems: "center", paddingVertical: 32, gap: 8 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  regRow: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 8, gap: 10 },
  regIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  regInfo: { flex: 1 },
  regName: { fontSize: 14 },
  regEvent: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  regFee: { fontSize: 14 },
});