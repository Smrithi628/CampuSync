/**
 * Admin Stream Events page — full CRUD for events in a stream.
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
import AddEventModal from "@/components/AddEventModal";
import { Event } from "@/services/storage";

export default function AdminStreamPage() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { events, allEvents, registrations, addEvent, editEvent, removeEvent, loading, refresh } = useData();
  const [showModal, setShowModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const streamEvents = events.filter((e) => e.stream === id);
  const allStreamEvents = allEvents.filter((e) => e.stream === id);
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

  async function handleSave(data: Omit<Event, "id" | "createdAt">) {
    if (editingEvent) {
      await editEvent(editingEvent.id, data);
    } else {
      await addEvent(data);
    }
  }

  function openEdit(event: Event) {
    setEditingEvent(event);
    setShowModal(true);
  }

  function openAdd() {
    setEditingEvent(null);
    setShowModal(true);
  }

  const totalReg = registrations.filter((r) =>
    allStreamEvents.some((e) => e.id === r.eventId)
  ).length;

  const revenue = registrations
    .filter((r) => allStreamEvents.some((e) => e.id === r.eventId))
    .reduce((sum, r) => sum + r.amountPaid, 0);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: topPadding + 16, paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={colors.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable style={[styles.backBtn, { backgroundColor: colors.muted }]} onPress={() => router.back()}>
            <Feather name="arrow-left" size={20} color={colors.foreground} />
          </Pressable>
          <View>
            <Text style={[styles.streamLabel, { color: colors.mutedForeground }]}>Admin · Stream</Text>
            <Text style={[styles.streamName, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>{id}</Text>
          </View>
          <Pressable style={[styles.addBtn, { backgroundColor: colors.primary }]} onPress={openAdd}>
            <Feather name="plus" size={18} color="#fff" />
          </Pressable>
        </View>

        {/* Quick stats */}
        <View style={styles.quickRow}>
          <View style={[styles.quickCard, { backgroundColor: colors.primary + "15" }]}>
            <Text style={[styles.quickVal, { color: colors.primary, fontFamily: "Inter_700Bold" }]}>{streamEvents.length}</Text>
            <Text style={[styles.quickLbl, { color: colors.mutedForeground }]}>Events</Text>
          </View>
          <View style={[styles.quickCard, { backgroundColor: colors.success + "15" }]}>
            <Text style={[styles.quickVal, { color: colors.success, fontFamily: "Inter_700Bold" }]}>{totalReg}</Text>
            <Text style={[styles.quickLbl, { color: colors.mutedForeground }]}>Registrations</Text>
          </View>
          <View style={[styles.quickCard, { backgroundColor: colors.warning + "15" }]}>
            <Text style={[styles.quickVal, { color: colors.warning, fontFamily: "Inter_700Bold" }]}>₹{revenue}</Text>
            <Text style={[styles.quickLbl, { color: colors.mutedForeground }]}>Revenue</Text>
          </View>
        </View>

        {/* Calendar */}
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
            <Feather name="x" size={12} color={colors.primary} />
            <Text style={[styles.filterText, { color: colors.primary }]}>
              {new Date(selectedDate + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long" })}
            </Text>
          </Pressable>
        )}

        <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          {selectedDate ? "Events on this date" : "All Events"}
        </Text>

        {filteredEvents.length === 0 && (
          <View style={styles.empty}>
            <Feather name="calendar" size={36} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No events</Text>
            <Pressable style={[styles.addFirstBtn, { backgroundColor: colors.primary }]} onPress={openAdd}>
              <Text style={styles.addFirstText}>Add First Event</Text>
            </Pressable>
          </View>
        )}

        {filteredEvents.map((event) => {
          const regCount = registrations.filter((r) => r.eventId === event.id).length;
          return (
            <View key={event.id}>
              <EventCard
                event={event}
                isRegistered={false}
                isAdmin
                onEdit={() => openEdit(event)}
                onDelete={() => removeEvent(event.id)}
              />
              <View style={[styles.regCountRow, { backgroundColor: colors.muted }]}>
                <Feather name="users" size={12} color={colors.mutedForeground} />
                <Text style={[styles.regCountText, { color: colors.mutedForeground }]}>
                  {regCount} registered · ₹{regCount * event.fee} collected
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>

      <AddEventModal
        visible={showModal}
        onClose={() => { setShowModal(false); setEditingEvent(null); }}
        onSave={handleSave}
        editingEvent={editingEvent}
        defaultStream={id}
        createdBy={user?.id ?? ""}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 20 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 20 },
  backBtn: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  streamLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  streamName: { fontSize: 22 },
  addBtn: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", marginLeft: "auto" },
  quickRow: { flexDirection: "row", gap: 10, marginBottom: 20 },
  quickCard: { flex: 1, borderRadius: 14, padding: 12, alignItems: "center", gap: 2 },
  quickVal: { fontSize: 20 },
  quickLbl: { fontSize: 11, fontFamily: "Inter_400Regular" },
  filterChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, alignSelf: "flex-start", marginBottom: 14 },
  filterText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  sectionTitle: { fontSize: 17, marginBottom: 12 },
  empty: { alignItems: "center", paddingVertical: 40, gap: 12 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  addFirstBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, marginTop: 4 },
  addFirstText: { color: "#fff", fontFamily: "Inter_600SemiBold" },
  regCountRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, marginTop: -8, marginBottom: 12 },
  regCountText: { fontSize: 12, fontFamily: "Inter_400Regular" },
});
