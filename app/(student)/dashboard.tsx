/**
 * Student Dashboard — stream cards, stats, upcoming events.
 */
import React from "react";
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
import StatsRow from "@/components/StatsRow";

const STREAMS = ["CSE", "ECE", "EEE", "Mechanical", "Civil", "Biotechnology"];

export default function StudentDashboard() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { events, registrations, wallet, loading, refresh } = useData();

  const now = new Date();
  const upcomingCount = events.filter((e) => new Date(e.date) > now).length;
  const myRegCount = registrations.filter((r) => r.userId === user?.id).length;

  const stats = [
    { label: "Upcoming", value: upcomingCount, icon: "calendar-clock", color: colors.primary },
    { label: "Registered", value: myRegCount, icon: "ticket-confirmation-outline", color: colors.success },
    { label: "Balance", value: `₹${wallet.balance}`, icon: "wallet-outline", color: colors.warning },
  ];

  function streamEventCount(s: string) {
    return events.filter((e) => e.stream === s).length;
  }

  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: topPadding + 16, paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={colors.primary} />}
      >
        {/* Greeting */}
        <View style={styles.greetRow}>
          <View>
            <Text style={[styles.greetSub, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
              Good {getGreeting()}
            </Text>
            <Text style={[styles.greetName, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
              {user?.fullName?.split(" ")[0] ?? "Student"} 👋
            </Text>
          </View>
          <Pressable
            style={[styles.notifBtn, { backgroundColor: colors.muted }]}
            onPress={() => router.push("/(student)/calendar")}
          >
            <MaterialCommunityIcons name="calendar-month" size={22} color={colors.primary} />
          </Pressable>
        </View>

        {/* Stats */}
        <StatsRow stats={stats} />

        {/* Streams */}
        <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          Browse by Stream
        </Text>
        <View style={styles.streamGrid}>
          {STREAMS.map((s) => (
            <StreamCard
              key={s}
              stream={s}
              eventCount={streamEventCount(s)}
              onPress={() => router.push({ pathname: "/(student)/stream/[id]", params: { id: s } })}
            />
          ))}
        </View>

        {/* Upcoming events preview */}
        <View style={styles.upcomingHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
            Nearest Events
          </Text>
          <Pressable onPress={() => router.push("/(student)/calendar")}>
            <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
          </Pressable>
        </View>
        {events.slice(0, 3).filter((e) => new Date(e.date) > now).map((event) => {
          const isReg = registrations.some((r) => r.userId === user?.id && r.eventId === event.id);
          return (
            <Pressable
              key={event.id}
              style={[styles.miniEvent, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => router.push({ pathname: "/(student)/stream/[id]", params: { id: event.stream } })}
            >
              <View style={[styles.datePill, { backgroundColor: colors.primary }]}>
                <Text style={styles.dateDay}>
                  {new Date(event.date).getDate()}
                </Text>
                <Text style={styles.dateMon}>
                  {new Date(event.date).toLocaleString("en", { month: "short" })}
                </Text>
              </View>
              <View style={styles.miniEventInfo}>
                <Text style={[styles.miniEventTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]} numberOfLines={1}>
                  {event.title}
                </Text>
                <Text style={[styles.miniEventStream, { color: colors.mutedForeground }]}>{event.stream}</Text>
              </View>
              {isReg ? (
                <View style={[styles.miniReg, { backgroundColor: colors.success + "20" }]}>
                  <Feather name="check" size={12} color={colors.success} />
                </View>
              ) : (
                <Text style={[styles.miniFee, { color: colors.primary, fontFamily: "Inter_600SemiBold" }]}>
                  ₹{event.fee}
                </Text>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 20 },
  greetRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  greetSub: { fontSize: 13 },
  greetName: { fontSize: 24 },
  notifBtn: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  sectionTitle: { fontSize: 18, marginBottom: 14 },
  streamGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  upcomingHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4, marginBottom: 14 },
  seeAll: { fontSize: 13, fontFamily: "Inter_500Medium" },
  miniEvent: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 10, gap: 14 },
  datePill: { width: 46, height: 52, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  dateDay: { color: "#fff", fontSize: 18, fontFamily: "Inter_700Bold" },
  dateMon: { color: "rgba(255,255,255,0.8)", fontSize: 11, fontFamily: "Inter_500Medium", textTransform: "uppercase" },
  miniEventInfo: { flex: 1 },
  miniEventTitle: { fontSize: 14, marginBottom: 2 },
  miniEventStream: { fontSize: 12, fontFamily: "Inter_400Regular" },
  miniReg: { width: 28, height: 28, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  miniFee: { fontSize: 14 },
});
