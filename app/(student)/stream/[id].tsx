/**
 * Stream Events page — calendar + event list for a specific stream.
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
import { router, useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useColors } from "@/hooks/useColors";
import MiniCalendar from "@/components/MiniCalendar";
import EventCard from "@/components/EventCard";

export default function StreamEventsPage() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { events, registrations, registerForEvent, loading, refresh } = useData();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const streamEvents = events.filter((e) => e.stream === id);
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const filteredEvents = selectedDate
    ? streamEvents.filter((e) => {
        const d = new Date(e.date);
        return (
          d.getFullYear() === parseInt(selectedDate.split("-")[0]) &&
          d.getMonth() + 1 === parseInt(selectedDate.split("-")[1]) &&
          d.getDate() === parseInt(selectedDate.split("-")[2])
        );
      })
    : streamEvents;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: topPadding + 16, paddingBottom: insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refresh}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.header}>
          <Pressable
            style={[styles.backBtn, { backgroundColor: colors.muted }]}
            onPress={() => router.back()}
          >
            <Feather name="arrow-left" size={20} color={colors.foreground} />
          </Pressable>

          <View>
            <Text style={[styles.streamLabel, { color: colors.mutedForeground }]}>
              Stream
            </Text>
            <Text
              style={[
                styles.streamName,
                { color: colors.foreground, fontFamily: "Inter_700Bold" },
              ]}
            >
              {id}
            </Text>
          </View>

          <View style={[styles.countBadge, { backgroundColor: colors.primary + "15" }]}>
            <Text
              style={[
                styles.countText,
                { color: colors.primary, fontFamily: "Inter_600SemiBold" },
              ]}
            >
              {streamEvents.length} events
            </Text>
          </View>
        </View>

        <MiniCalendar
          eventDates={streamEvents.map((e) => e.date)}
          selectedDate={selectedDate}
          onDayPress={(d) => setSelectedDate(selectedDate === d ? null : d)}
        />

        {selectedDate && (
          <Pressable
            style={[styles.filterChip, { backgroundColor: colors.secondary }]}
            onPress={() => setSelectedDate(null)}
          >
            <Feather name="calendar" size={13} color={colors.primary} />
            <Text style={[styles.filterText, { color: colors.primary }]}>
              {new Date(selectedDate + "T00:00:00").toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
              })}
            </Text>
            <Feather name="x" size={13} color={colors.primary} />
          </Pressable>
        )}

        <Text
          style={[
            styles.sectionTitle,
            { color: colors.foreground, fontFamily: "Inter_700Bold" },
          ]}
        >
          {selectedDate ? "Events on this date" : "All Events"}
        </Text>

        {filteredEvents.length === 0 && (
          <View style={styles.empty}>
            <Feather name="calendar" size={36} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              No events found
            </Text>
          </View>
        )}

        {filteredEvents.map((event) => {
          const isReg = registrations.some(
            (r) => r.userId === user?.id && r.eventId === event.id
          );

          const registrationCount = registrations.filter(
            (r) => r.eventId === event.id
          ).length;

          return (
            <EventCard
              key={event.id}
              event={event}
              isRegistered={isReg}
              registrationCount={registrationCount}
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  streamLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  streamName: {
    fontSize: 22,
  },
  countBadge: {
    marginLeft: "auto",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  countText: {
    fontSize: 13,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: "flex-start",
    marginBottom: 14,
  },
  filterText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  sectionTitle: {
    fontSize: 17,
    marginBottom: 12,
  },
  empty: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
});
