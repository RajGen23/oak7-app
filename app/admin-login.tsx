import React, { useEffect, useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { useAuth } from "@/src/context/AuthContext";
import Oak7Text, { Oak7Mark } from "@/src/components/Oak7Text";
import { colors, radius, font, themedStyles } from "@/src/theme";

const BRAND_PHOTO = require("../assets/images/studio/admin-login.jpg");
const LOGO_LIGHT = require("../assets/images/oak7-wordmark-light.png");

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
        <View style={styles.brandPanel} testID="admin-login-brand">
          <Image source={BRAND_PHOTO} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" />
          {/* rose wash: darker at the top for the logo, deep rose at the bottom for the words */}
          <LinearGradient
            colors={["rgba(120,64,68,0.55)", "rgba(205,123,124,0.10)", "rgba(205,123,124,0.30)", "rgba(150,78,82,0.94)"]}
            locations={[0, 0.24, 0.55, 1]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <Animated.View entering={FadeInUp.duration(700)} style={styles.brandTop}>
            <Image source={LOGO_LIGHT} style={styles.brandLogo} contentFit="contain" accessibilityLabel="OAK7 Pilates Studio" />
          </Animated.View>
          <Animated.View entering={FadeInUp.delay(200).duration(700)} style={styles.brandBottom}>
            <View style={styles.brandRule} />
            <Text style={styles.brandHeadline}>Your studio,{"\n"}beautifully managed.</Text>
            <Text style={styles.brandBody}>Programs, members, classes, shop and payments — all in one calm place.</Text>
          </Animated.View>
        </View>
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
  brandPanel: { flex: 1, padding: 56, justifyContent: "space-between", overflow: "hidden", backgroundColor: colors.primary },
  brandTop: { zIndex: 1 },
  brandLogo: { width: 168, height: 168 / 2.46 },
  brandBottom: { zIndex: 1, maxWidth: 520 },
  brandRule: { width: 44, height: 2, backgroundColor: "rgba(255,255,255,0.8)", marginBottom: 22 },
  brandHeadline: { fontFamily: font.serif, color: "#FFFFFF", fontSize: 44, lineHeight: 52, textShadow: "0px 2px 18px rgba(90,40,44,0.35)" },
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
