import React, { useState } from "react";
import { ActivityIndicator, Platform, Pressable, Text, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/context/ToastContext";
import { useI18n } from "@/src/i18n";
import { colors, radius, font, themedStyles } from "@/src/theme";
import { COUNTRIES } from "@/src/utils/money";

export default function PersonalInfo() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();
  const { t } = useI18n();
  const [name, setName] = useState(user?.name ?? "");
  const [target, setTarget] = useState(String(user?.target_weight ?? ""));
  const [goal, setGoal] = useState(String(user?.weekly_goal ?? "5"));
  const [country, setCountry] = useState(user?.country ?? "");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await updateProfile({
        name: name.trim() || undefined,
        target_weight: parseFloat(target.replace(",", ".")) || undefined,
        weekly_goal: parseInt(goal, 10) || undefined,
        country: country || undefined,
      });
      showToast(t("saved"));
      router.back();
    } catch {
      showToast(t("errorGeneric"), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container} testID="personal-info-screen">
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable testID="personal-info-back-btn" onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Feather name="chevron-left" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>{t("personalInformation")}</Text>
        <View style={styles.back} />
      </View>
      <KeyboardAwareScrollView contentContainerStyle={{ padding: 20 }} bottomOffset={24}>
        <Text style={styles.label}>{t("fullName")}</Text>
        <TextInput
          testID="personal-name-input"
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholderTextColor={colors.muted}
        />
        <Text style={styles.label}>{t("emailAddress")}</Text>
        <TextInput style={[styles.input, { color: colors.muted }]} value={user?.email} editable={false} />
        <Text style={styles.label}>{t("targetWeight")} (kg)</Text>
        <TextInput
          testID="personal-target-weight-input"
          style={styles.input}
          value={target}
          onChangeText={setTarget}
          keyboardType="decimal-pad"
        />
        <Text style={styles.label}>{t("weeklyGoal")} ({t("workouts")})</Text>
        <TextInput
          testID="personal-weekly-goal-input"
          style={styles.input}
          value={goal}
          onChangeText={setGoal}
          keyboardType="number-pad"
        />
        <Text style={styles.label}>Country</Text>
        <View style={styles.countryRow}>
          {COUNTRIES.map((c) => (
            <Pressable
              key={c.code}
              onPress={() => setCountry(c.code)}
              style={[styles.countryChip, country === c.code && styles.countryChipOn]}
              testID={`personal-country-${c.code}`}
            >
              <Text style={[styles.countryText, country === c.code && { color: colors.onPrimary, fontWeight: "700" }]}>
                {c.flag} {c.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.countryHint}>Sets your prices and delivery options.</Text>
        <Pressable
          testID="personal-info-save-btn"
          style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.85 }]}
          onPress={save}
          disabled={busy}
        >
          {busy ? <ActivityIndicator color="#FFF" /> : <Text style={styles.saveText}>{t("save")}</Text>}
        </Pressable>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  countryRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  countryChip: {
    paddingHorizontal: 12, paddingVertical: 9, borderRadius: radius.pill,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card,
  },
  countryChipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  countryText: { fontFamily: font.family, fontSize: 13, color: colors.text },
  countryHint: { fontFamily: font.family, fontSize: 11.5, color: colors.muted, marginTop: 8 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  back: { width: 40 },
  title: { fontFamily: font.family, fontSize: 17, fontWeight: "700", color: colors.text },
  label: { fontFamily: font.family, fontSize: 13, fontWeight: "600", color: colors.text, marginBottom: 8, marginTop: 14 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === "ios" ? 15 : 12,
    fontSize: 15,
    fontFamily: font.family,
    color: colors.text,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 28,
  },
  saveText: { fontFamily: font.family, color: "#FFF", fontSize: 16, fontWeight: "600" },
}));
