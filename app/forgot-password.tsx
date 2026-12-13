import React, { useState } from "react";
import { ActivityIndicator, Platform, Pressable, Text, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { Logo } from "@/src/components/Logo";
import { post } from "@/src/api";
import { useToast } from "@/src/context/ToastContext";
import { useI18n } from "@/src/i18n";
import { colors, radius, font, themedStyles } from "@/src/theme";

export default function ForgotPassword() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  const submit = async () => {
    if (!email.trim()) {
      showToast(t("fillAllFields"), "error");
      return;
    }
    setBusy(true);
    try {
      const res = await post("/auth/forgot-password", { email: email.trim() });
      setToken(res.token);
      showToast(t("resetTokenGenerated"));
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : t("errorGeneric"), "error");
    } finally {
      setBusy(false);
    }
  };

  const copyToken = async () => {
    if (!token) return;
    try {
      if (Platform.OS === "web" && typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(token);
      }
      showToast(t("copied"));
    } catch {}
  };

  const useTokenNow = () => {
    if (!token) return;
    router.push({ pathname: "/reset-password", params: { token } });
  };

  return (
    <View style={styles.container} testID="forgot-password-screen">
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
        bottomOffset={24}
      >
        <Pressable testID="forgot-back-btn" style={styles.back} onPress={() => router.back()} hitSlop={12}>
          <Feather name="chevron-left" size={26} color={colors.text} />
        </Pressable>
        <View style={styles.logoWrap}>
          <Logo size={34} />
        </View>
        <Text style={styles.title}>{t("resetPasswordTitle")}</Text>
        <Text style={styles.subtitle}>{t("forgotSubtitle")}</Text>

        <TextInput
          testID="forgot-email-input"
          style={styles.input}
          placeholder={t("emailAddress")}
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />

        <Pressable
          testID="forgot-submit-button"
          style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.85 }]}
          onPress={submit}
          disabled={busy}
        >
          {busy ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryBtnText}>{t("sendResetCode")}</Text>}
        </Pressable>

        {token ? (
          <View style={styles.tokenBox} testID="reset-token-box">
            <Text style={styles.tokenLabel}>{t("resetCode")}</Text>
            <Text selectable style={styles.tokenValue} testID="reset-token-value">{token}</Text>
            <View style={styles.tokenActions}>
              <Pressable style={styles.tokenBtn} onPress={copyToken} testID="copy-token-btn">
                <Feather name="copy" size={14} color={colors.text} />
                <Text style={styles.tokenBtnText}>{t("copyToken")}</Text>
              </Pressable>
              <Pressable style={[styles.tokenBtn, styles.tokenBtnPrimary]} onPress={useTokenNow} testID="use-token-btn">
                <Text style={[styles.tokenBtnText, { color: colors.onPrimary }]}>{t("useTokenNow")}</Text>
              </Pressable>
            </View>
            <Text style={styles.tokenHint}>
              {t("resetTokenGenerated")}
            </Text>
          </View>
        ) : null}

        <Pressable onPress={() => router.replace("/login")} style={styles.footerLink}>
          <Text style={styles.footerLinkText}>{t("backToLogin")}</Text>
        </Pressable>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { paddingHorizontal: 24 },
  back: { width: 40, height: 40, alignItems: "center", justifyContent: "center", marginLeft: -8 },
  logoWrap: { alignItems: "flex-start", marginTop: 16, marginBottom: 24 },
  title: { fontFamily: font.family, fontSize: 26, fontWeight: "700", color: colors.text, marginBottom: 6 },
  subtitle: { fontFamily: font.family, fontSize: 14, color: colors.sub, marginBottom: 28, lineHeight: 20 },
  input: {
    backgroundColor: colors.card, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 14,
    fontFamily: font.family, fontSize: 15, color: colors.text, marginBottom: 14,
    borderWidth: 1, borderColor: colors.border,
  },
  primaryBtn: {
    backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 16, alignItems: "center", marginTop: 12,
  },
  primaryBtnText: { fontFamily: font.family, color: colors.onPrimary, fontSize: 16, fontWeight: "600" },
  tokenBox: {
    marginTop: 24, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.accent,
    borderRadius: radius.lg, padding: 16,
  },
  tokenLabel: { fontFamily: font.family, fontSize: 12, fontWeight: "700", color: colors.sub, textTransform: "uppercase", marginBottom: 8 },
  tokenValue: { fontFamily: Platform.OS === "web" ? "monospace" : font.family, fontSize: 13, color: colors.text, marginBottom: 12, lineHeight: 18 },
  tokenActions: { flexDirection: "row", gap: 8, marginBottom: 8 },
  tokenBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    paddingVertical: 10, paddingHorizontal: 14, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, flex: 1,
  },
  tokenBtnPrimary: { backgroundColor: colors.primary, borderColor: colors.primary, marginLeft: 8 },
  tokenBtnText: { fontFamily: font.family, fontSize: 13, color: colors.text, fontWeight: "600", marginLeft: 6 },
  tokenHint: { fontFamily: font.family, fontSize: 11, color: colors.muted, marginTop: 6 },
  footerLink: { marginTop: 20, alignItems: "center", paddingVertical: 8 },
  footerLinkText: { fontFamily: font.family, fontSize: 14, color: colors.accent, fontWeight: "600" },
}));
