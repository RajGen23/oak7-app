import React, { useEffect, useState } from "react";
import { ActivityIndicator, Platform, Pressable, Text, TextInput, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { useAuth } from "@/src/context/AuthContext";
import Oak7Text, { Oak7Mark } from "@/src/components/Oak7Text";
import { FloatingBlob } from "@/src/components/admin/dashboard/Motion";
import { colors, radius, font, themedStyles } from "@/src/theme";

/** Dedicated OAK7 studio admin sign-in — separate from the member login. */
export default function AdminLogin() {
  const router = useRouter();
  const { user, loading, login } = useAuth();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Already signed in as admin -> straight to the panel.
  useEffect(() => {
    if (!loading && user?.role === "admin") router.replace("/admin");
  }, [loading, user, router]);

  const submit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter your admin email and password.");
      return;
    }
    setBusy(true);
    try {
      await login(email.trim(), password, "/auth/admin-login");
      router.replace("/admin");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not sign in");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.root, wide && styles.rootWide]} testID="admin-login-screen">
      {wide && (
        <LinearGradient colors={[colors.primary, colors.taupe]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.brandPanel}>
          <FloatingBlob size={320} color="rgba(255,255,255,0.10)" style={{ top: -90, left: -80 }} />
          <FloatingBlob size={200} color="rgba(255,255,255,0.12)" style={{ bottom: 40, right: -60 }} delay={1000} />
          <FloatingBlob size={90} color="rgba(255,255,255,0.14)" style={{ top: "45%", right: "30%" }} delay={2000} />
          <Animated.View entering={FadeInUp.duration(700)}>
            <Oak7Mark size={44} style={styles.brandMark} />
            <Text style={styles.brandStudio}>PILATES STUDIO</Text>
          </Animated.View>
          <Animated.View entering={FadeInUp.delay(200).duration(700)} style={{ marginTop: 40 }}>
            <Text style={styles.brandHeadline}>Your studio,{"\n"}beautifully managed.</Text>
            <Text style={styles.brandBody}>Programs, members, classes, shop and payments — all in one calm place.</Text>
          </Animated.View>
        </LinearGradient>
      )}

      <View style={styles.formSide}>
        <Animated.View entering={FadeInDown.springify().damping(16)} style={styles.card}>
          {!wide && (
            <View style={{ alignItems: "center", marginBottom: 12 }}>
              <Oak7Mark size={30} style={styles.cardMark} />
            </View>
          )}
          <View style={styles.badge}>
            <Feather name="shield" size={13} color={colors.taupe} />
            <Text style={styles.badgeText}>Studio admin</Text>
          </View>
          <Text style={styles.title}>Admin sign in</Text>
          <Oak7Text style={styles.subtitle}>Only OAK7 studio admin accounts can sign in here.</Oak7Text>

          <Text style={styles.label}>Email</Text>
          <View style={styles.inputRow}>
            <Feather name="mail" size={16} color={colors.muted} />
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="admin@oak7.com"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              keyboardType="email-address"
              testID="admin-login-email"
            />
          </View>

          <Text style={styles.label}>Password</Text>
          <View style={styles.inputRow}>
            <Feather name="lock" size={16} color={colors.muted} />
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor={colors.muted}
              secureTextEntry={!show}
              onSubmitEditing={submit}
              testID="admin-login-password"
            />
            <Pressable onPress={() => setShow((s) => !s)} style={styles.eye} testID="admin-login-toggle-password">
              <Feather name={show ? "eye-off" : "eye"} size={16} color={colors.sub} />
            </Pressable>
          </View>

          {error && (
            <Animated.View entering={FadeInDown} style={styles.error} testID="admin-login-error">
              <Feather name="alert-circle" size={14} color={colors.error} />
              <Text style={styles.errorText}>{error}</Text>
            </Animated.View>
          )}

          <Pressable
            onPress={submit}
            disabled={busy}
            style={({ pressed }) => [styles.btn, pressed && { opacity: 0.88 }]}
            testID="admin-login-submit"
          >
            {busy ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.btnText}>Sign in to admin</Text>}
          </Pressable>

          <Pressable onPress={() => router.replace("/")} style={styles.back} testID="admin-login-member-link">
            <Feather name="arrow-left" size={14} color={colors.sub} />
            <Text style={styles.backText}>Back to the member app</Text>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.surface },
  rootWide: { flexDirection: "row" },
  brandPanel: { flex: 1, padding: 56, justifyContent: "center", overflow: "hidden" },
  brandMark: { color: "#FFFFFF" },
  brandStudio: { fontFamily: font.family, color: "rgba(255,255,255,0.85)", fontSize: 12, letterSpacing: 3, marginTop: 6, fontWeight: "700" },
  brandHeadline: { fontFamily: font.serif, color: "#FFFFFF", fontSize: 40, lineHeight: 48 },
  brandBody: { fontFamily: font.family, color: "rgba(255,255,255,0.88)", fontSize: 15, marginTop: 14, maxWidth: 380, lineHeight: 22 },
  formSide: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  card: {
    width: "100%", maxWidth: 420, backgroundColor: colors.card, borderRadius: 24, padding: 32,
    borderWidth: 1, borderColor: colors.border, boxShadow: "0px 16px 40px rgba(205, 123, 124, 0.14)",
  },
  cardMark: { color: colors.heading },
  badge: {
    flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: colors.chip,
    borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5, marginBottom: 14,
  },
  badgeText: { fontFamily: font.family, fontSize: 12, fontWeight: "700", color: colors.taupe },
  title: { fontFamily: font.family, fontSize: 26, fontWeight: "800", color: colors.heading },
  subtitle: { fontFamily: font.family, fontSize: 13.5, color: colors.sub, marginTop: 6, marginBottom: 22 },
  label: { fontFamily: font.family, fontSize: 13, fontWeight: "600", color: colors.text, marginBottom: 6 },
  inputRow: {
    flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.surface, borderWidth: 1,
    borderColor: colors.borderStrong, borderRadius: radius.md, paddingHorizontal: 14, marginBottom: 16, minHeight: 48,
  },
  input: { flex: 1, fontFamily: font.family, fontSize: 15, color: colors.text, paddingVertical: Platform.OS === "ios" ? 14 : 11 },
  eye: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginRight: -10 },
  error: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.chip, borderRadius: radius.md, padding: 10, marginBottom: 14 },
  errorText: { fontFamily: font.family, fontSize: 13, color: colors.error, flex: 1 },
  btn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 15, alignItems: "center", minHeight: 50, justifyContent: "center" },
  btnText: { fontFamily: font.family, color: colors.onPrimary, fontSize: 15.5, fontWeight: "700" },
  back: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 18, minHeight: 44 },
  backText: { fontFamily: font.family, fontSize: 13, color: colors.sub },
}));
