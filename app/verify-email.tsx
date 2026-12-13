import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Platform, Pressable, Text, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { Logo } from "@/src/components/Logo";
import { post } from "@/src/api";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/context/ToastContext";
import { useI18n } from "@/src/i18n";
import { colors, radius, font, themedStyles } from "@/src/theme";

const RESEND_SECONDS = 45;

export default function VerifyEmail() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { t } = useI18n();
  const { refreshUser, logout } = useAuth();
  const params = useLocalSearchParams<{ email?: string; sent?: string }>();
  const email = typeof params.email === "string" ? params.email : "";
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [savingEmail, setSavingEmail] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_SECONDS);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    timer.current = setInterval(() => setCooldown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  const submit = async () => {
    if (code.trim().length < 6) {
      showToast(t("verifyEnterCode"), "error");
      return;
    }
    setBusy(true);
    try {
      await post("/auth/verify-email", { email, code: code.trim() });
      await refreshUser();
      showToast(t("verifySuccess"));
      router.replace("/onboarding");
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : t("errorGeneric"), "error");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (cooldown > 0) return;
    setCooldown(RESEND_SECONDS);
    try {
      await post("/auth/resend-verification", { email });
      showToast(t("verifyResent"));
    } catch {
      showToast(t("errorGeneric"), "error");
    }
  };

  const changeEmail = async () => {
    const next = newEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next)) {
      showToast(t("verifyNewEmail"), "error");
      return;
    }
    setSavingEmail(true);
    try {
      await post("/auth/change-email", { email: next });
      await refreshUser();
      router.setParams({ email: next });
      setEditing(false);
      setNewEmail("");
      setCode("");
      setCooldown(RESEND_SECONDS);
      showToast(t("verifyEmailUpdated"));
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : t("errorGeneric"), "error");
    } finally {
      setSavingEmail(false);
    }
  };

  const leave = async () => {
    await logout();
    router.replace("/");
  };

  const confirmLeave = () => {
    if (Platform.OS === "web") {
      leave();
      return;
    }
    Alert.alert(t("verifyLeaveTitle"), t("verifyLeaveBody"), [
      { text: t("cancel"), style: "cancel" },
      { text: t("verifyLeaveConfirm"), style: "destructive", onPress: leave },
    ]);
  };

  return (
    <View style={styles.container} testID="verify-email-screen">
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
        bottomOffset={24}
      >
        <Pressable testID="verify-back-button" style={styles.back} onPress={confirmLeave} hitSlop={12}>
          <Feather name="chevron-left" size={26} color={colors.text} />
        </Pressable>
        <View style={styles.logoWrap}>
          <Logo size={34} />
        </View>
        <View style={styles.iconBubble}>
          <Feather name="mail" size={26} color={colors.taupe} />
        </View>
        <Text style={styles.title}>{t("verifyTitle")}</Text>
        <Text style={styles.subtitle}>
          {t("verifySubtitle")} <Text style={styles.email}>{email}</Text>
        </Text>

        <TextInput
          testID="verify-code-input"
          style={styles.codeInput}
          placeholder="------"
          placeholderTextColor={colors.muted}
          keyboardType="number-pad"
          maxLength={6}
          value={code}
          onChangeText={(v) => setCode(v.replace(/\D/g, ""))}
        />

        <Pressable
          testID="verify-submit-button"
          style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.85 }, code.length < 6 && { opacity: 0.5 }]}
          onPress={submit}
          disabled={busy || code.length < 6}
        >
          {busy ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryBtnText}>{t("verifyCta")}</Text>}
        </Pressable>

        <Pressable testID="verify-resend-button" onPress={resend} style={styles.resend} disabled={cooldown > 0}>
          <Text style={[styles.resendText, cooldown > 0 && { color: colors.muted }]}>
            {cooldown > 0 ? `${t("verifyResendIn")} ${cooldown}s` : t("verifyResend")}
          </Text>
        </Pressable>

        <Text style={styles.hint}>{t("verifyHint")}</Text>

        {editing ? (
          <View style={styles.editWrap}>
            <TextInput
              testID="verify-new-email-input"
              style={styles.emailInput}
              placeholder={t("verifyNewEmail")}
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              value={newEmail}
              onChangeText={setNewEmail}
            />
            <View style={styles.editRow}>
              <Pressable
                testID="verify-change-email-cancel"
                style={styles.secondaryBtn}
                onPress={() => {
                  setEditing(false);
                  setNewEmail("");
                }}
              >
                <Text style={styles.secondaryBtnText}>{t("cancel")}</Text>
              </Pressable>
              <Pressable
                testID="verify-change-email-save"
                style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.85 }]}
                onPress={changeEmail}
                disabled={savingEmail}
              >
                {savingEmail ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>{t("verifySendNewCode")}</Text>
                )}
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable testID="verify-change-email-button" style={styles.resend} onPress={() => setEditing(true)}>
            <Text style={styles.changeEmailText}>{t("verifyWrongEmail")}</Text>
          </Pressable>
        )}
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { paddingHorizontal: 24, flexGrow: 1 },
  back: { alignSelf: "flex-start", padding: 4, marginBottom: 4 },
  logoWrap: { alignItems: "center", marginTop: 12, marginBottom: 24 },
  iconBubble: {
    alignSelf: "center",
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.chip,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  title: { fontFamily: font.serif, fontSize: 24, color: colors.heading, textAlign: "center" },
  subtitle: {
    fontFamily: font.family,
    fontSize: 14,
    color: colors.sub,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
    marginBottom: 26,
  },
  email: { color: colors.text, fontWeight: "700" },
  codeInput: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingVertical: Platform.OS === "ios" ? 18 : 14,
    fontSize: 28,
    letterSpacing: 14,
    textAlign: "center",
    fontFamily: font.family,
    color: colors.text,
    marginBottom: 20,
  },
  primaryBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 16, alignItems: "center" },
  primaryBtnText: { color: "#FFF", fontSize: 16, fontWeight: "600", fontFamily: font.family },
  resend: { alignItems: "center", marginTop: 20 },
  resendText: { fontFamily: font.family, fontSize: 14, color: colors.accent, fontWeight: "600" },
  hint: {
    fontFamily: font.family,
    fontSize: 12,
    color: colors.muted,
    textAlign: "center",
    marginTop: 24,
    lineHeight: 18,
  },
  changeEmailText: { fontFamily: font.family, fontSize: 14, color: colors.sub, fontWeight: "600", textDecorationLine: "underline" },
  editWrap: { marginTop: 18 },
  emailInput: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingVertical: Platform.OS === "ios" ? 15 : 12,
    paddingHorizontal: 16,
    fontSize: 15,
    fontFamily: font.family,
    color: colors.text,
  },
  editRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  secondaryBtn: {
    flex: 1,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  secondaryBtnText: { fontFamily: font.family, fontSize: 15, color: colors.sub, fontWeight: "600" },
  saveBtn: { flex: 1.4, backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 14, alignItems: "center" },
}));
