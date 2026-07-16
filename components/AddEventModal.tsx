/**
 * AddEventModal — admin form to create or edit events.
 */
import React, { useEffect, useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { Event } from "@/services/storage";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const STREAMS = ["CSE", "ECE", "EEE", "Mechanical", "Civil", "Biotechnology"];

interface Props {
  visible: boolean;
  onClose: () => void;
  onSave: (data: Omit<Event, "id" | "createdAt">) => Promise<void>;
  editingEvent?: Event | null;
  defaultStream?: string;
  createdBy: string;
}

export default function AddEventModal({
  visible,
  onClose,
  onSave,
  editingEvent,
  defaultStream,
  createdBy,
}: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [fee, setFee] = useState("");
  const [maxRegistrations, setMaxRegistrations] = useState("");
  const [stream, setStream] = useState(defaultStream ?? "CSE");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingEvent) {
      setTitle(editingEvent.title);
      setDescription(editingEvent.description);
      setDate(new Date(editingEvent.date).toISOString().split("T")[0]);
      setFee(String(editingEvent.fee));
      setMaxRegistrations(String(editingEvent.maxRegistrations ?? 60));
      setStream(editingEvent.stream);
    } else {
      setTitle("");
      setDescription("");
      setDate("");
      setFee("");
      setMaxRegistrations("");
      setStream(defaultStream ?? "CSE");
    }
  }, [editingEvent, visible, defaultStream]);

  async function handleSave() {
    if (
      !title.trim() ||
      !description.trim() ||
      !date.trim() ||
      !fee.trim() ||
      !maxRegistrations.trim()
    ) {
      Alert.alert("Missing Fields", "Please fill in all fields.");
      return;
    }

    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) {
      Alert.alert("Invalid Date", "Use format YYYY-MM-DD.");
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const minimumAllowedDate = new Date(today);
    minimumAllowedDate.setDate(minimumAllowedDate.getDate() + 7);

    const eventDateOnly = new Date(parsedDate);
    eventDateOnly.setHours(0, 0, 0, 0);

    if (eventDateOnly < minimumAllowedDate) {
      Alert.alert(
        "Invalid Event Date",
        `Events must be scheduled at least 7 days from today.\n\nEarliest allowed date: ${minimumAllowedDate.toLocaleDateString("en-IN")}.`
      );
      return;
    }

    const parsedFee = Number(fee);

    if (isNaN(parsedFee) || parsedFee < 0) {
      Alert.alert("Invalid Fee", "Enter a valid fee amount.");
      return;
    }

    const parsedLimit = Number(maxRegistrations);

    if (
      isNaN(parsedLimit) ||
      parsedLimit <= 0 ||
      !Number.isInteger(parsedLimit)
    ) {
      Alert.alert(
        "Invalid Registration Limit",
        "Enter a valid whole number greater than 0."
      );
      return;
    }

    setSaving(true);

    await onSave({
      title: title.trim(),
      description: description.trim(),
      date: parsedDate.toISOString(),
      fee: parsedFee,
      maxRegistrations: parsedLimit,
      stream,
      createdBy,
    });

    setSaving(false);
    onClose();
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: colors.background, paddingBottom: insets.bottom + 16 }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Pressable onPress={onClose}>
            <Feather name="x" size={22} color={colors.foreground} />
          </Pressable>

          <Text style={[styles.headerTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
            {editingEvent ? "Edit Event" : "New Event"}
          </Text>

          <Pressable
            onPress={handleSave}
            disabled={saving}
            style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: saving ? 0.6 : 1 }]}
          >
            <Text style={styles.saveBtnText}>{saving ? "Saving..." : "Save"}</Text>
          </Pressable>
        </View>

        <KeyboardAwareScrollView contentContainerStyle={styles.form} bottomOffset={40}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Event Title</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Hackathon 2025"
            placeholderTextColor={colors.mutedForeground}
          />

          <Text style={[styles.label, { color: colors.mutedForeground }]}>Description</Text>
          <TextInput
            style={[
              styles.input,
              styles.multiline,
              { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border },
            ]}
            value={description}
            onChangeText={setDescription}
            placeholder="Event description..."
            placeholderTextColor={colors.mutedForeground}
            multiline
            numberOfLines={3}
          />

          <Text style={[styles.label, { color: colors.mutedForeground }]}>Date (YYYY-MM-DD)</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
            value={date}
            onChangeText={setDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.mutedForeground}
            keyboardType="default"
          />

          <Text style={[styles.label, { color: colors.mutedForeground }]}>Registration Fee (₹)</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
            value={fee}
            onChangeText={setFee}
            placeholder="150"
            placeholderTextColor={colors.mutedForeground}
            keyboardType="numeric"
          />

          <Text style={[styles.label, { color: colors.mutedForeground }]}>Maximum Registrations</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
            value={maxRegistrations}
            onChangeText={setMaxRegistrations}
            placeholder="30"
            placeholderTextColor={colors.mutedForeground}
            keyboardType="numeric"
          />

          <Text style={[styles.label, { color: colors.mutedForeground }]}>Stream</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.streamScroll}>
            {STREAMS.map((s) => (
              <Pressable
                key={s}
                style={[
                  styles.streamChip,
                  {
                    borderColor: colors.border,
                    backgroundColor: stream === s ? colors.primary : colors.muted,
                  },
                ]}
                onPress={() => setStream(s)}
              >
                <Text
                  style={{
                    color: stream === s ? "#fff" : colors.foreground,
                    fontFamily: "Inter_500Medium",
                    fontSize: 13,
                  }}
                >
                  {s}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </KeyboardAwareScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 17 },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
  },
  saveBtnText: {
    color: "#fff",
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
  form: {
    padding: 20,
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 13,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  multiline: {
    height: 90,
    textAlignVertical: "top",
  },
  streamScroll: {
    marginTop: 4,
  },
  streamChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
});