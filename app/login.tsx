import React, { useState } from "react";
import { ActivityIndicator, Platform, Pressable, Text, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, FontAwesome } from "@expo/vector-icons";
import { Logo } from "@/src/components/Logo";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/context/ToastContext";
import { useI18n } from "@/src/i18n";
import { colors, radius, font, themedStyles } from "@/src/theme";

export default function Login() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const { showToast } = useToast();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) {
      showToast(t("fillAllFields"), "error");
      return;
    }
    setBusy(true);
    try {
      const u = await login(email.trim(), password);
      router.replace(u?.on_boarded === false && u?.role !== "admin" ? "/onboarding" : "/(tabs)/home");
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : t("errorGeneric"), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container} testID="login-screen">
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
        bottomOffset={24}
      >
        <Pressable testID="login-back-btn" style={styles.back} onPress={() => router.back()} hitSlop={12}>
          <Feather name="chevron-left" size={26} color={colors.text} />
        </Pressable>
        <View style={styles.logoWrap}>
          <Logo size={34} />
        </View>
        <Text style={styles.title}>{t("welcomeBack")}</Text>
        <Text style={styles.subtitle}>{t("loginSubtitle")}</Text>

        <TextInput
          testID="login-email-input"
          style={styles.input}
          placeholder={t("emailAddress")}
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          testID="login-password-input"
          style={styles.input}
          placeholder={t("password")}
          placeholderTextColor={colors.muted}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        <Pressable testID="forgot-password-link" style={styles.forgot} onPress={() => router.push("/forgot-password")}>
          <Text style={styles.forgotText}>{t("forgotPassword")}</Text>
        </Pressable>

        <Pressable
          testID="login-submit-button"
          style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.85 }]}
          onPress={submit}
          disabled={busy}
        >
          {busy ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryBtnText}>{t("logIn")}</Text>}
        </Pressable>

        <View style={styles.dividerRow}>
          <View style={styles.divider} />
          <Text style={styles.dividerText}>{t("orContinueWith")}</Text>
          <View style={styles.divider} />
        </View>

        <View style={styles.socialRow}>
          <Pressable testID="login-apple-btn" style={styles.socialBtn} onPress={() => showToast(t("comingSoon"))}>
            <FontAwesome name="apple" size={18} color={colors.text} />
            <Text style={styles.socialText}>Apple</Text>
          </Pressable>
          <Pressable testID="login-google-btn" style={styles.socialBtn} onPress={() => showToast(t("comingSoon"))}>
            <FontAwesome name="google" size={16} color={colors.text} />
            <Text style={styles.socialText}>Google</Text>
          </Pressable>
        </View>

        <Pressable
          testID="create-account-btn"
          style={({ pressed }) => [styles.outlineBtn, pressed && { opacity: 0.85 }]}
          onPress={() => router.push("/register")}
        >
          <Text style={styles.outlineBtnText}>{t("createNewAccount")}</Text>
        </Pressable>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { paddingHorizontal: 24, flexGrow: 1 },
  back: { width: 40, height: 40, justifyContent: "center" },
  logoWrap: { alignItems: "center", marginTop: 12, marginBottom: 28 },
  title: { fontFamily: font.family, fontSize: 24, fontWeight: "700", color: colors.text, textAlign: "center" },
  subtitle: { fontFamily: font.family, fontSize: 14, color: colors.sub, textAlign: "center", marginTop: 6, marginBottom: 28 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === "ios" ? 16 : 13,
    fontSize: 15,
    fontFamily: font.family,
    color: colors.text,
    marginBottom: 12,
  },
  forgot: { alignSelf: "flex-end", marginBottom: 20 },
  forgotText: { fontFamily: font.family, fontSize: 13, color: colors.sub },
  primaryBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 16, alignItems: "center" },
  primaryBtnText: { color: "#FFF", fontSize: 16, fontWeight: "600", fontFamily: font.family },
  dividerRow: { flexDirection: "row", alignItems: "center", marginVertical: 24 },
  divider: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { fontFamily: font.family, fontSize: 12, color: colors.muted, marginHorizontal: 12 },
  socialRow: { flexDirection: "row", gap: 12 },
  socialBtn: {
    flex: 1,
    flexDirection: "row",
    gap: 8,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  socialText: { fontFamily: font.family, fontSize: 14, fontWeight: "600", color: colors.text },
  outlineBtn: {
    marginTop: 16,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingVertical: 15,
    alignItems: "center",
  },
  outlineBtnText: { fontFamily: font.family, fontSize: 15, fontWeight: "600", color: colors.text },
}));
