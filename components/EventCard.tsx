/**
 * EventCard — displays event details with registration status,
 * live registration count, and admin actions.
 */
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  Feather,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { Event } from "@/services/storage";

type EventStatus = "soon" | "open" | "completed";

function getStatus(event: Event): EventStatus {
  const now = new Date();
  const eventDate = new Date(event.date);
  const registrationOpenDate = new Date(eventDate);

  registrationOpenDate.setDate(
    registrationOpenDate.getDate() - 14
  );

  if (now > eventDate) {
    return "completed";
  }

  if (now >= registrationOpenDate) {
    return "open";
  }

  return "soon";
}

interface Props {
  event: Event;
  isRegistered: boolean;
  registrationCount?: number;
  onRegister?: () => Promise<{
    success: boolean;
    error?: string;
  }>;
  onEdit?: () => void;
  onDelete?: () => void;
  isAdmin?: boolean;
}

export default function EventCard({
  event,
  isRegistered,
  registrationCount = 0,
  onRegister,
  onEdit,
  onDelete,
  isAdmin = false,
}: Props) {
  const colors = useColors();

  const [loading, setLoading] = useState(false);
  const [displayedRegistrationCount, setDisplayedRegistrationCount] =
    useState(registrationCount);
  const [locallyRegistered, setLocallyRegistered] =
    useState(isRegistered);

  /*
   * Keep local display values synchronized whenever the parent context
   * supplies newer registration information.
   */
  useEffect(() => {
    setDisplayedRegistrationCount(registrationCount);
  }, [registrationCount]);

  useEffect(() => {
    setLocallyRegistered(isRegistered);
  }, [isRegistered]);

  const status = getStatus(event);
  const maxRegistrations = event.maxRegistrations ?? 30;

  const isFull =
    displayedRegistrationCount >= maxRegistrations;

  const eventDate = new Date(event.date);

  const registrationOpenDate = new Date(eventDate);
  registrationOpenDate.setDate(
    registrationOpenDate.getDate() - 14
  );

  const lockDate = new Date(eventDate);
  lockDate.setDate(lockDate.getDate() - 7);

  const isLocked =
    isAdmin && new Date().getTime() >= lockDate.getTime();

  const formattedDate = eventDate.toLocaleDateString(
    "en-IN",
    {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  );

  async function handleRegister() {
    if (!onRegister || loading) {
      return;
    }

    if (isFull) {
      Alert.alert(
        "Event Full",
        "The maximum number of registrations has been reached."
      );
      return;
    }

    setLoading(true);

    void Haptics.impactAsync(
      Haptics.ImpactFeedbackStyle.Medium
    );

    try {
      const result = await onRegister();

      if (!result.success) {
        Alert.alert(
          "Registration Failed",
          result.error ?? "Something went wrong."
        );
        return;
      }

      /*
       * Update this card immediately. DataContext will then provide the
       * stored count and keep it synchronized across all screens.
       */
      setDisplayedRegistrationCount((currentCount) =>
        Math.min(currentCount + 1, maxRegistrations)
      );

      setLocallyRegistered(true);

      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success
      );

      Alert.alert(
        "Registration Successful",
        "You have registered for the event."
      );
    } catch (error) {
      console.error("[EventCard] Registration error:", error);

      Alert.alert(
        "Registration Failed",
        "Unable to complete registration. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleEdit() {
    if (isLocked) {
      Alert.alert(
        "Locked",
        "Events cannot be modified within 7 days of the scheduled date."
      );
      return;
    }

    onEdit?.();
  }

  function handleDelete() {
    if (isLocked) {
      Alert.alert(
        "Cannot Delete",
        "Events cannot be deleted within 7 days of the scheduled date."
      );
      return;
    }

    if (!onDelete) {
      Alert.alert(
        "Delete Failed",
        "This event cannot be deleted right now."
      );
      return;
    }

    const confirmationMessage =
      `Are you sure you want to delete "${event.title}"? This action cannot be undone.`;

    if (Platform.OS === "web") {
      const confirmed =
        typeof globalThis.confirm === "function"
          ? globalThis.confirm(confirmationMessage)
          : false;

      if (confirmed) {
        onDelete();
      }

      return;
    }

    Alert.alert(
      "Delete Event",
      confirmationMessage,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Yes, Delete",
          style: "destructive",
          onPress: () => onDelete(),
        },
      ],
      {
        cancelable: true,
      }
    );
  }

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.streamBadge}>
          <Text
            style={[
              styles.streamText,
              { color: colors.primary },
            ]}
          >
            {event.stream}
          </Text>
        </View>

        {isAdmin && (
          <View style={styles.adminActions}>
            <Pressable
              onPress={handleEdit}
              style={[
                styles.iconButton,
                { backgroundColor: colors.muted },
              ]}
            >
              <Feather
                name="edit-2"
                size={14}
                color={
                  isLocked
                    ? colors.mutedForeground
                    : colors.primary
                }
              />
            </Pressable>

            <Pressable
              onPress={handleDelete}
              style={[
                styles.iconButton,
                { backgroundColor: colors.muted },
              ]}
            >
              <Feather
                name="trash-2"
                size={14}
                color={
                  isLocked
                    ? colors.mutedForeground
                    : colors.destructive
                }
              />
            </Pressable>
          </View>
        )}
      </View>

      <Text
        style={[
          styles.title,
          {
            color: colors.foreground,
            fontFamily: "Inter_600SemiBold",
          },
        ]}
      >
        {event.title}
      </Text>

      <Text
        style={[
          styles.description,
          { color: colors.mutedForeground },
        ]}
        numberOfLines={2}
      >
        {event.description}
      </Text>

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Feather
            name="calendar"
            size={13}
            color={colors.mutedForeground}
          />

          <Text
            style={[
              styles.metaText,
              { color: colors.mutedForeground },
            ]}
          >
            {formattedDate}
          </Text>
        </View>

        <View style={styles.metaItem}>
          <MaterialCommunityIcons
            name="currency-inr"
            size={14}
            color={colors.success}
          />

          <Text
            style={[
              styles.metaText,
              {
                color: colors.success,
                fontFamily: "Inter_600SemiBold",
              },
            ]}
          >
            {event.fee}
          </Text>
        </View>
      </View>

      <View style={styles.registrationRow}>
        <Feather
          name="users"
          size={13}
          color={
            isFull
              ? colors.destructive
              : colors.mutedForeground
          }
        />

        <Text
          style={[
            styles.metaText,
            {
              color: isFull
                ? colors.destructive
                : colors.mutedForeground,
              fontFamily: isFull
                ? "Inter_600SemiBold"
                : "Inter_400Regular",
            },
          ]}
        >
          {displayedRegistrationCount}/{maxRegistrations} registered
        </Text>
      </View>

      {!isAdmin && (
        <View style={styles.actionRow}>
          {status === "completed" &&
            !locallyRegistered && (
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: colors.muted },
                ]}
              >
                <Feather
                  name="check-circle"
                  size={13}
                  color={colors.mutedForeground}
                />

                <Text
                  style={[
                    styles.statusText,
                    { color: colors.mutedForeground },
                  ]}
                >
                  Event Completed
                </Text>
              </View>
            )}

          {status === "soon" &&
            !locallyRegistered && (
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor:
                      colors.warning + "20",
                  },
                ]}
              >
                <Feather
                  name="clock"
                  size={13}
                  color={colors.warning}
                />

                <Text
                  style={[
                    styles.statusText,
                    { color: colors.warning },
                  ]}
                >
                  Opens{" "}
                  {registrationOpenDate.toLocaleDateString(
                    "en-IN",
                    {
                      day: "numeric",
                      month: "short",
                    }
                  )}
                </Text>
              </View>
            )}

          {status === "open" &&
            !locallyRegistered &&
            isFull && (
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor:
                      colors.destructive + "20",
                  },
                ]}
              >
                <Feather
                  name="x-circle"
                  size={13}
                  color={colors.destructive}
                />

                <Text
                  style={[
                    styles.statusText,
                    { color: colors.destructive },
                  ]}
                >
                  Event Full
                </Text>
              </View>
            )}

          {status === "open" &&
            !locallyRegistered &&
            !isFull && (
              <Pressable
                style={[
                  styles.registerButton,
                  { backgroundColor: colors.primary },
                  loading && { opacity: 0.7 },
                ]}
                onPress={handleRegister}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator
                    color="#fff"
                    size="small"
                  />
                ) : (
                  <>
                    <Feather
                      name="check"
                      size={14}
                      color="#fff"
                    />

                    <Text style={styles.registerText}>
                      Register ₹{event.fee}
                    </Text>
                  </>
                )}
              </Pressable>
            )}

          {locallyRegistered &&
            status !== "completed" && (
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor:
                      colors.success + "20",
                  },
                ]}
              >
                <Feather
                  name="check-circle"
                  size={13}
                  color={colors.success}
                />

                <Text
                  style={[
                    styles.statusText,
                    { color: colors.success },
                  ]}
                >
                  Registered
                </Text>
              </View>
            )}

          {locallyRegistered &&
            status === "completed" && (
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor:
                      colors.success + "20",
                  },
                ]}
              >
                <Feather
                  name="award"
                  size={13}
                  color={colors.success}
                />

                <Text
                  style={[
                    styles.statusText,
                    { color: colors.success },
                  ]}
                >
                  Attended
                </Text>
              </View>
            )}
        </View>
      )}

      {isAdmin && isLocked && (
        <View
          style={[
            styles.lockedBanner,
            {
              backgroundColor: colors.warning + "15",
            },
          ]}
        >
          <Feather
            name="lock"
            size={12}
            color={colors.warning}
          />

          <Text
            style={[
              styles.lockedText,
              { color: colors.warning },
            ]}
          >
            Locked — within 7 days
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  streamBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    backgroundColor: "#3d5af115",
  },
  streamText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  adminActions: {
    flexDirection: "row",
    gap: 6,
  },
  iconButton: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 16,
    marginBottom: 6,
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: "Inter_400Regular",
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 10,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  metaText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  registrationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 12,
  },
  actionRow: {},
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: "flex-start",
  },
  statusText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  registerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: "flex-start",
  },
  registerText: {
    color: "#fff",
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  lockedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    marginTop: 4,
  },
  lockedText: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
});