import React, { useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { Logo } from "@/src/components/Logo";
import { post } from "@/src/api";
import { useToast } from "@/src/context/ToastContext";
import { useI18n } from "@/src/i18n";
import PasswordRules, { isStrongPassword } from "@/src/components/PasswordRules";
import { colors, radius, font, themedStyles } from "@/src/theme";

export default function ResetPassword() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { t } = useI18n();
  const params = useLocalSearchParams<{ token?: string }>();
  const initialToken = typeof params.token === "string" ? params.token : "";
  const [token, setToken] = useState(initialToken);
  const [pwd, setPwd] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!token.trim() || !pwd || !confirm) {
      showToast(t("fillAllFields"), "error");
      return;
    }
    if (!isStrongPassword(pwd)) {
      showToast(t("passwordTooWeak"), "error");
      return;
    }
    if (pwd !== confirm) {
      showToast(t("passwordsDoNotMatch"), "error");
      return;
    }
    setBusy(true);
    try {
      await post("/auth/reset-password", { token: token.trim(), new_password: pwd });
      showToast(t("resetSuccess"));
      router.replace("/login");
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : t("errorGeneric"), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container} testID="reset-password-screen">
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
        bottomOffset={24}
      >
        <Pressable testID="reset-back-btn" style={styles.back} onPress={() => router.back()} hitSlop={12}>
          <Feather name="chevron-left" size={26} color={colors.text} />
        </Pressable>
        <View style={styles.logoWrap}>
          <Logo size={34} />
        </View>
        <Text style={styles.title}>{t("resetPasswordTitle")}</Text>
        <Text style={styles.subtitle}>{t("resetSubtitle")}</Text>

        <TextInput
          testID="reset-token-input"
          style={styles.input}
          placeholder={t("resetCode")}
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          value={token}
          onChangeText={setToken}
        />
        <TextInput
          testID="reset-newpwd-input"
          style={styles.input}
          placeholder={t("newPassword")}
          placeholderTextColor={colors.muted}
          secureTextEntry
          value={pwd}
          onChangeText={setPwd}
        />
        <TextInput
          testID="reset-confirmpwd-input"
          style={styles.input}
          placeholder={t("confirmPassword")}
          placeholderTextColor={colors.muted}
          secureTextEntry
          value={confirm}
          onChangeText={setConfirm}
        />

        <PasswordRules password={pwd} confirm={confirm} />

        <Pressable
          testID="reset-submit-button"
          style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.85 }]}
          onPress={submit}
          disabled={busy}
        >
          {busy ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryBtnText}>{t("resetPasswordTitle")}</Text>}
        </Pressable>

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
  footerLink: { marginTop: 20, alignItems: "center", paddingVertical: 8 },
  footerLinkText: { fontFamily: font.family, fontSize: 14, color: colors.accent, fontWeight: "600" },
}));
