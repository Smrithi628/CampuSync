/**
 * Overall Events Calendar — all streams, monthly view + upcoming list.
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
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useColors } from "@/hooks/useColors";
import MiniCalendar from "@/components/MiniCalendar";
import EventCard from "@/components/EventCard";

export default function CalendarScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { events, registrations, registerForEvent, loading, refresh } = useData();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "week" | "next">("all");

  const now = new Date();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  function getWeekEnd() {
    const d = new Date(now);
    d.setDate(d.getDate() + 7);
    return d;
  }
  function getNextWeekEnd() {
    const d = new Date(now);
    d.setDate(d.getDate() + 14);
    return d;
  }

  const upcomingEvents = events.filter((e) => new Date(e.date) > now);

  let displayEvents = upcomingEvents;
  if (selectedDate) {
    displayEvents = events.filter((e) => {
      const d = new Date(e.date);
      return (
        d.getFullYear() === parseInt(selectedDate.split("-")[0]) &&
        d.getMonth() + 1 === parseInt(selectedDate.split("-")[1]) &&
        d.getDate() === parseInt(selectedDate.split("-")[2])
      );
    });
  } else if (filter === "week") {
    displayEvents = upcomingEvents.filter((e) => new Date(e.date) <= getWeekEnd());
  } else if (filter === "next") {
    displayEvents = upcomingEvents.filter(
      (e) => new Date(e.date) > getWeekEnd() && new Date(e.date) <= getNextWeekEnd()
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: topPadding + 16, paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={colors.primary} />}
      >
        <Text style={[styles.pageTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          All Events
        </Text>

        <MiniCalendar
          eventDates={events.map((e) => e.date)}
          selectedDate={selectedDate}
          onDayPress={(d) => { setSelectedDate(selectedDate === d ? null : d); setFilter("all"); }}
        />

        {/* Filter chips */}
        {!selectedDate && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
            {(["all", "week", "next"] as const).map((f) => (
              <Pressable
                key={f}
                style={[
                  styles.chip,
                  { backgroundColor: filter === f ? colors.primary : colors.muted, borderColor: colors.border },
                ]}
                onPress={() => setFilter(f)}
              >
                <Text style={{ color: filter === f ? "#fff" : colors.foreground, fontFamily: "Inter_500Medium", fontSize: 13 }}>
                  {f === "all" ? "All Upcoming" : f === "week" ? "This Week" : "Next Week"}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        {selectedDate && (
          <Pressable style={[styles.clearFilter, { backgroundColor: colors.secondary }]} onPress={() => setSelectedDate(null)}>
            <Feather name="x" size={13} color={colors.primary} />
            <Text style={[styles.clearText, { color: colors.primary }]}>
              {new Date(selectedDate + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
            </Text>
          </Pressable>
        )}

        <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          {selectedDate ? "On This Day" : filter === "week" ? "This Week" : filter === "next" ? "Next Week" : "Upcoming Events"}
        </Text>

        {displayEvents.length === 0 && (
          <View style={styles.empty}>
            <Feather name="calendar" size={40} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>No events</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Try a different filter</Text>
          </View>
        )}

        {displayEvents.map((event) => {
          const isReg = registrations.some((r) => r.userId === user?.id && r.eventId === event.id);
          return (
            <EventCard
              key={event.id}
              event={event}
              isRegistered={isReg}
              onRegister={() => registerForEvent(event)}
            />
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 20 },
  pageTitle: { fontSize: 26, marginBottom: 16 },
  filterScroll: { marginBottom: 16 },
  chip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, borderWidth: 1, marginRight: 8 },
  clearFilter: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, alignSelf: "flex-start", marginBottom: 14 },
  clearText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  sectionTitle: { fontSize: 17, marginBottom: 12 },
  empty: { alignItems: "center", paddingVertical: 48, gap: 8 },
  emptyTitle: { fontSize: 16, marginTop: 8 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
