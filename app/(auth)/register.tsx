/**
 * Register Screen — full name, email, password, role, stream.
 * After success, navigates directly to the correct dashboard.
 */
import React, { useState } from "react";
import {
  ActivityIndicator,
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
import { useColors } from "@/hooks/useColors";
import { UserRole } from "@/services/storage";

const STREAMS = ["CSE", "ECE", "EEE", "Mechanical", "Civil", "Biotechnology"];

export default function RegisterScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { register } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [role, setRole] = useState<UserRole>("student");
  const [stream, setStream] = useState("CSE");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleRegister() {
    setErrorMsg("");

    if (!fullName.trim()) { setErrorMsg("Please enter your full name."); return; }
    if (!email.trim()) { setErrorMsg("Please enter your email address."); return; }
    if (!password) { setErrorMsg("Please enter a password."); return; }
    if (password.length < 6) { setErrorMsg("Password must be at least 6 characters."); return; }
    if (password !== confirm) { setErrorMsg("Passwords do not match."); return; }

    setLoading(true);
    const result = await register({ fullName: fullName.trim(), email: email.trim(), password, role, stream });
    setLoading(false);

    if (!result.success || !result.user) {
      setErrorMsg(result.error ?? "Registration failed. Please try again.");
      return;
    }

    // Explicit navigation based on role
    const dest = result.user.role === "admin"
      ? "/(admin)/dashboard"
      : "/(student)/dashboard";

    console.log("[RegisterScreen] Navigation result → replacing with:", dest);
    router.replace(dest as any);
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Back */}
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>

        {/* Logo */}
        <View style={styles.logoWrap}>
          <View style={[styles.logoCircle, { backgroundColor: colors.primary }]}>
            <MaterialCommunityIcons name="account-plus" size={32} color="#fff" />
          </View>
          <Text style={[styles.pageTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
            Create Account
          </Text>
          <Text style={[styles.sub, { color: colors.mutedForeground }]}>Join CampuSync</Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {/* Full name */}
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Full Name</Text>
          <View style={[styles.inputWrap, { backgroundColor: colors.muted, borderColor: colors.border }]}>
            <Feather name="user" size={16} color={colors.mutedForeground} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              value={fullName}
              onChangeText={(t) => { setFullName(t); setErrorMsg(""); }}
              placeholder="Your full name"
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="words"
            />
          </View>

          {/* Email */}
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Email</Text>
          <View style={[styles.inputWrap, { backgroundColor: colors.muted, borderColor: colors.border }]}>
            <Feather name="mail" size={16} color={colors.mutedForeground} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              value={email}
              onChangeText={(t) => { setEmail(t); setErrorMsg(""); }}
              placeholder="you@college.edu"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          {/* Password */}
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Password</Text>
          <View style={[styles.inputWrap, { backgroundColor: colors.muted, borderColor: colors.border }]}>
            <Feather name="lock" size={16} color={colors.mutedForeground} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              value={password}
              onChangeText={(t) => { setPassword(t); setErrorMsg(""); }}
              placeholder="Min 6 characters"
              placeholderTextColor={colors.mutedForeground}
              secureTextEntry={!showPw}
            />
            <Pressable onPress={() => setShowPw(!showPw)}>
              <Feather name={showPw ? "eye-off" : "eye"} size={16} color={colors.mutedForeground} />
            </Pressable>
          </View>

          {/* Confirm */}
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Confirm Password</Text>
          <View style={[styles.inputWrap, { backgroundColor: colors.muted, borderColor: colors.border }]}>
            <Feather name="lock" size={16} color={colors.mutedForeground} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              value={confirm}
              onChangeText={(t) => { setConfirm(t); setErrorMsg(""); }}
              placeholder="Repeat password"
              placeholderTextColor={colors.mutedForeground}
              secureTextEntry
            />
          </View>

          {/* Role */}
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Role</Text>
          <View style={[styles.roleRow, { backgroundColor: colors.muted }]}>
            {(["student", "admin"] as UserRole[]).map((r) => (
              <Pressable
                key={r}
                style={[styles.roleBtn, role === r && { backgroundColor: colors.primary }]}
                onPress={() => setRole(r)}
              >
                <Text style={{ color: role === r ? "#fff" : colors.mutedForeground, fontFamily: "Inter_600SemiBold", fontSize: 14 }}>
                  {r === "student" ? "Student" : "Admin"}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Stream */}
          <Text style={[styles.label, { color: colors.mutedForeground }]}>Department / Stream</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
            {STREAMS.map((s) => (
              <Pressable
                key={s}
                style={[
                  styles.streamChip,
                  { borderColor: colors.border, backgroundColor: stream === s ? colors.primary : colors.muted },
                ]}
                onPress={() => setStream(s)}
              >
                <Text style={{ color: stream === s ? "#fff" : colors.foreground, fontFamily: "Inter_500Medium", fontSize: 13 }}>
                  {s}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Inline error */}
          {!!errorMsg && (
            <View style={[styles.errorBox, { backgroundColor: "#fff1f1", borderColor: "#fca5a5" }]}>
              <Feather name="alert-circle" size={14} color="#dc2626" />
              <Text style={[styles.errorText, { color: "#dc2626" }]}>{errorMsg}</Text>
            </View>
          )}

          <Pressable
            style={[styles.btn, { backgroundColor: colors.primary, opacity: loading ? 0.7 : 1 }]}
            onPress={handleRegister}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : (
              <Text style={[styles.btnText, { fontFamily: "Inter_700Bold" }]}>Create Account</Text>
            )}
          </Pressable>
        </View>

        <Pressable style={styles.loginRow} onPress={() => router.back()}>
          <Text style={[styles.loginText, { color: colors.mutedForeground }]}>
            Already have an account?{"  "}
            <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>Sign In</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 24, flexGrow: 1 },
  backBtn: { marginBottom: 12 },
  logoWrap: { alignItems: "center", marginBottom: 28 },
  logoCircle: { width: 68, height: 68, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  pageTitle: { fontSize: 24, marginBottom: 4 },
  sub: { fontSize: 14, fontFamily: "Inter_400Regular" },
  card: { borderRadius: 20, padding: 24, borderWidth: 1, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.07, shadowRadius: 14, elevation: 2 },
  label: { fontSize: 12, fontFamily: "Inter_500Medium", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6, marginTop: 4 },
  inputWrap: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, marginBottom: 14 },
  input: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  roleRow: { flexDirection: "row", borderRadius: 12, padding: 4, marginBottom: 16 },
  roleBtn: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: "center" },
  streamChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, marginRight: 8 },
  errorBox: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 10, padding: 10, marginBottom: 14 },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  btn: { borderRadius: 14, paddingVertical: 16, alignItems: "center" },
  btnText: { color: "#fff", fontSize: 16 },
  loginRow: { marginTop: 20, alignItems: "center" },
  loginText: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
