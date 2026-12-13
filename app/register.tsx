import React, { useState } from "react";
import { ActivityIndicator, Platform, Pressable, Text, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { Logo } from "@/src/components/Logo";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/context/ToastContext";
import { useI18n } from "@/src/i18n";
import PasswordRules, { isStrongPassword } from "@/src/components/PasswordRules";
import { colors, radius, font, themedStyles } from "@/src/theme";
import Oak7Text from "@/src/components/Oak7Text";

export default function Register() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { register } = useAuth();
  const { showToast } = useToast();
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [terms, setTerms] = useState(false);
  const [marketing, setMarketing] = useState(false);

  const submit = async () => {
    if (!name.trim() || !email.trim() || !password) {
      showToast(t("fillAllFields"), "error");
      return;
    }
    if (!isStrongPassword(password)) {
      showToast(t("passwordTooWeak"), "error");
      return;
    }
    if (password !== confirm) {
      showToast(t("passwordsDoNotMatch"), "error");
      return;
    }
    if (!terms) {
      showToast("Please accept the Terms and Privacy Policy", "error");
      return;
    }
    setBusy(true);
    try {
      const res = await register(name.trim(), email.trim(), password, marketing);
      if (res?.verification_required) {
        router.replace({ pathname: "/verify-email", params: { email: email.trim().toLowerCase() } });
      } else {
        router.replace("/onboarding");
      }
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : t("errorGeneric"), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container} testID="register-screen">
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
        bottomOffset={24}
      >
        <Pressable testID="register-back-btn" style={styles.back} onPress={() => router.back()} hitSlop={12}>
          <Feather name="chevron-left" size={26} color={colors.text} />
        </Pressable>
        <View style={styles.logoWrap}>
          <Logo size={34} />
        </View>
        <Text style={styles.title}>{t("createAccount")}</Text>
        <Text style={styles.subtitle}>{t("joinSubtitle")}</Text>

        <TextInput
          testID="register-name-input"
          style={styles.input}
          placeholder={t("fullName")}
          placeholderTextColor={colors.muted}
          value={name}
          onChangeText={setName}
        />
        <TextInput
          testID="register-email-input"
          style={styles.input}
          placeholder={t("emailAddress")}
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <View style={styles.pwdWrap}>
          <TextInput
            testID="register-password-input"
            style={[styles.input, styles.pwdInput]}
            placeholder={t("password")}
            placeholderTextColor={colors.muted}
            secureTextEntry={!showPwd}
            value={password}
            onChangeText={setPassword}
          />
          <Pressable style={styles.eye} onPress={() => setShowPwd((v) => !v)} hitSlop={10} testID="register-toggle-pwd">
            <Feather name={showPwd ? "eye-off" : "eye"} size={18} color={colors.muted} />
          </Pressable>
        </View>
        <View style={styles.pwdWrap}>
          <TextInput
            testID="register-confirm-password-input"
            style={[styles.input, styles.pwdInput]}
            placeholder={t("confirmPassword")}
            placeholderTextColor={colors.muted}
            secureTextEntry={!showPwd}
            value={confirm}
            onChangeText={setConfirm}
          />
        </View>

        <PasswordRules password={password} confirm={confirm} />

        <Pressable style={styles.checkRow} onPress={() => setTerms((v) => !v)} testID="register-terms-check">
          <Feather name={terms ? "check-square" : "square"} size={19} color={terms ? colors.primary : colors.muted} />
          <Text style={styles.checkText}>
            I have read and agree to the{" "}
            <Text style={styles.linkText} onPress={() => router.push("/legal")}>
              Terms and Conditions
            </Text>{" "}
            and{" "}
            <Text style={styles.linkText} onPress={() => router.push("/legal")}>
              Privacy Policy
            </Text>
            .
          </Text>
        </Pressable>

        <Pressable style={styles.checkRow} onPress={() => setMarketing((v) => !v)} testID="register-marketing-check">
          <Feather
            name={marketing ? "check-square" : "square"}
            size={19}
            color={marketing ? colors.primary : colors.muted}
          />
          <Oak7Text style={styles.checkText}>
            {"I would like to receive news, offers and workout updates from OAK7. I can unsubscribe at any time."}
          </Oak7Text>
        </Pressable>

        <Pressable
          testID="register-submit-button"
          style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.85 }, !terms && { opacity: 0.5 }]}
          onPress={submit}
          disabled={busy}
        >
          {busy ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryBtnText}>{t("createAccount")}</Text>}
        </Pressable>

        <Pressable testID="go-to-login-link" style={styles.loginLink} onPress={() => router.push("/login")}>
          <Text style={styles.loginLinkText}>
            {t("alreadyHaveAccount")} <Text style={{ color: colors.accent, fontWeight: "600" }}>{t("logIn")}</Text>
          </Text>
        </Pressable>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  pwdWrap: { position: "relative", justifyContent: "center" },
  pwdInput: { paddingRight: 46 },
  eye: { position: "absolute", right: 14, top: 0, bottom: 12, justifyContent: "center" },
  checkRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginTop: 14 },
  checkText: { flex: 1, fontFamily: font.family, fontSize: 12, lineHeight: 17, color: colors.sub },
  linkText: { color: colors.accent, fontWeight: "700" },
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
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 12,
  },
  primaryBtnText: { color: "#FFF", fontSize: 16, fontWeight: "600", fontFamily: font.family },
  loginLink: { alignItems: "center", marginTop: 24 },
  loginLinkText: { fontFamily: font.family, fontSize: 14, color: colors.sub },
}));
