/**
 * Admin Profile page.
 */
import React, { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useColors } from "@/hooks/useColors";
import { updateUser, setCurrentUser } from "@/services/storage";

export default function AdminProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout, refreshUser } = useAuth();
  const { events, registrations } = useData();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.fullName ?? "");
  const [saving, setSaving] = useState(false);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const myEvents = events.filter((e) => e.createdBy === user?.id).length;
  const initial = user?.fullName?.charAt(0).toUpperCase() ?? "?";

  async function handleSave() {
    if (!user) return;

    if (!name.trim()) {
      Alert.alert("Name required");
      return;
    }

    const updatedUser = {
      ...user,
      fullName: name.trim(),
    };

    setSaving(true);
    await updateUser(user.id, { fullName: name.trim() });
    await setCurrentUser(updatedUser);
    await refreshUser();
    setSaving(false);
    setEditing(false);
  }

  async function doLogout() {
    console.log("[AdminProfile] Sign Out confirmed — calling logout()");
    await logout();
    console.log("[AdminProfile] logout() done — navigating to login");
    router.replace("/login");
  }

  function handleLogout() {
    console.log("[AdminProfile] Sign Out button pressed");

    if (Platform.OS === "web") {
      const confirmed = window.confirm("Are you sure you want to sign out?");
      if (confirmed) {
        void doLogout();
      }
      return;
    }

    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: () => { void doLogout(); } },
    ]);
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: topPadding + 16, paddingBottom: insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.avatarSection}>
          <View style={[styles.avatar, { backgroundColor: colors.warning }]}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>

          {editing ? (
            <TextInput
              style={[
                styles.nameInput,
                {
                  color: colors.foreground,
                  borderColor: colors.border,
                  backgroundColor: colors.muted,
                  fontFamily: "Inter_600SemiBold",
                },
              ]}
              value={name}
              onChangeText={setName}
              autoFocus
            />
          ) : (
            <Text style={[styles.nameText, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
              {user?.fullName}
            </Text>
          )}

          <View style={[styles.adminPill, { backgroundColor: colors.warning + "20" }]}>
            <MaterialCommunityIcons name="shield-account" size={14} color={colors.warning} />
            <Text style={[styles.adminPillText, { color: colors.warning }]}>Administrator</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={[styles.statBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.statVal, { color: colors.primary, fontFamily: "Inter_700Bold" }]}>{events.length}</Text>
            <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Total Events</Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.statVal, { color: colors.success, fontFamily: "Inter_700Bold" }]}>{registrations.length}</Text>
            <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Registrations</Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.statVal, { color: colors.warning, fontFamily: "Inter_700Bold" }]}>{myEvents}</Text>
            <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>My Events</Text>
          </View>
        </View>

        <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {[
            { icon: "user", label: "Full Name", value: user?.fullName },
            { icon: "mail", label: "Email", value: user?.email },
            { icon: "shield", label: "Role", value: "Administrator" },
            { icon: "briefcase", label: "Department", value: user?.stream },
          ].map((item, i) => (
            <View key={i} style={[styles.infoRow, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
              <View style={[styles.infoIcon, { backgroundColor: colors.muted }]}>
                <Feather name={item.icon as any} size={15} color={colors.warning} />
              </View>

              <View>
                <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>{item.label}</Text>
                <Text style={[styles.infoValue, { color: colors.foreground, fontFamily: "Inter_500Medium" }]}>
                  {item.value}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {editing ? (
          <View style={styles.editRow}>
            <Pressable
              style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: saving ? 0.6 : 1 }]}
              onPress={handleSave}
              disabled={saving}
            >
              <Text style={styles.saveBtnText}>{saving ? "Saving..." : "Save Changes"}</Text>
            </Pressable>

            <Pressable
              style={[styles.cancelBtn, { borderColor: colors.border }]}
              onPress={() => {
                setEditing(false);
                setName(user?.fullName ?? "");
              }}
            >
              <Text style={[styles.cancelBtnText, { color: colors.foreground }]}>Cancel</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable
            style={[styles.editBtn, { backgroundColor: colors.secondary }]}
            onPress={() => setEditing(true)}
          >
            <Feather name="edit-2" size={16} color={colors.primary} />
            <Text style={[styles.editBtnText, { color: colors.primary, fontFamily: "Inter_600SemiBold" }]}>
              Edit Profile
            </Text>
          </Pressable>
        )}

        <Pressable style={[styles.logoutBtn, { borderColor: colors.destructive + "50" }]} onPress={handleLogout}>
          <Feather name="log-out" size={16} color={colors.destructive} />
          <Text style={[styles.logoutText, { color: colors.destructive, fontFamily: "Inter_600SemiBold" }]}>
            Sign Out
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 24 },
  avatarSection: { alignItems: "center", marginBottom: 24 },
  avatar: { width: 88, height: 88, borderRadius: 28, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  avatarText: { color: "#fff", fontSize: 36, fontFamily: "Inter_700Bold" },
  nameText: { fontSize: 24, marginBottom: 8 },
  nameInput: { fontSize: 20, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, marginBottom: 8, minWidth: 200, textAlign: "center" },
  adminPill: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20 },
  adminPillText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 20 },
  statBox: { flex: 1, borderRadius: 14, padding: 14, alignItems: "center", borderWidth: 1, gap: 4 },
  statVal: { fontSize: 24 },
  statLbl: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center" },
  infoCard: { borderRadius: 16, borderWidth: 1, marginBottom: 20, overflow: "hidden" },
  infoRow: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  infoIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  infoLabel: { fontSize: 11, fontFamily: "Inter_400Regular", textTransform: "uppercase", letterSpacing: 0.3 },
  infoValue: { fontSize: 15, marginTop: 2 },
  editRow: { gap: 10, marginBottom: 12 },
  saveBtn: { borderRadius: 14, paddingVertical: 14, alignItems: "center" },
  saveBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold" },
  cancelBtn: { borderRadius: 14, paddingVertical: 14, alignItems: "center", borderWidth: 1 },
  cancelBtnText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  editBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 14, paddingVertical: 14, marginBottom: 12 },
  editBtnText: { fontSize: 15 },
  logoutBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 14, paddingVertical: 14, borderWidth: 1 },
  logoutText: { fontSize: 15 },
});