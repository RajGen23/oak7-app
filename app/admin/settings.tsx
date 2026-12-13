import React, { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { get, put } from "@/src/api";
import { useToast } from "@/src/context/ToastContext";
import { colors, radius, font, themedStyles } from "@/src/theme";

type Settings = {
  before_you_begin: { video_url: string; instructor: string; duration_label: string };
  community: { url: string; enabled: string };
  subscription_pricing: { monthly_eur: number; yearly_eur: number; trial_days: number };
};

export default function AdminSettings() {
  const { showToast } = useToast();
  const [data, setData] = useState<Settings | null>(null);
  const [sub, setSub] = useState({ monthly_eur: "", yearly_eur: "", trial_days: "" });
  const [saving, setSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      get("/admin/settings")
        .then((d: Settings) => {
          setData(d);
          setSub({
            monthly_eur: String(d.subscription_pricing?.monthly_eur ?? 30),
            yearly_eur: String(d.subscription_pricing?.yearly_eur ?? 300),
            trial_days: String(d.subscription_pricing?.trial_days ?? 3),
          });
        })
        .catch(() => showToast("Could not load settings", "error"));
    }, [showToast])
  );

  const save = async () => {
    if (!data) return;
    setSaving(true);
    try {
      const fresh = await put("/admin/settings", {
        before_you_begin: data.before_you_begin,
        community: data.community,
        subscription_pricing: {
          monthly_eur: parseFloat(sub.monthly_eur) || 0,
          yearly_eur: parseFloat(sub.yearly_eur) || 0,
          trial_days: parseInt(sub.trial_days, 10) || 0,
        },
      });
      setData(fresh);
      setSub({
        monthly_eur: String(fresh.subscription_pricing?.monthly_eur ?? 30),
        yearly_eur: String(fresh.subscription_pricing?.yearly_eur ?? 300),
        trial_days: String(fresh.subscription_pricing?.trial_days ?? 3),
      });
      showToast("Settings saved");
    } catch {
      showToast("Save failed", "error");
    }
    setSaving(false);
  };

  if (!data) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  const setByb = (k: keyof Settings["before_you_begin"], v: string) =>
    setData({ ...data, before_you_begin: { ...data.before_you_begin, [k]: v } });

  return (
    <ScrollView contentContainerStyle={styles.container} testID="admin-settings">
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Settings</Text>
          <Text style={styles.subtitle}>Subscription pricing, Before You Begin video and community</Text>
        </View>
        <Pressable style={styles.saveBtn} onPress={save} disabled={saving} testID="admin-settings-save">
          {saving ? <ActivityIndicator color="#FFF" size="small" /> : <Feather name="save" size={15} color="#FFF" />}
          <Text style={styles.saveText}>Save changes</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Subscription pricing</Text>
        <Text style={styles.hint}>
          Enter prices in EUR (€). Members in Switzerland/Liechtenstein are charged in CHF and members outside the
          eurozone in USD — both converted automatically from these EUR amounts. Changes apply immediately.
        </Text>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Monthly price (€)</Text>
            <TextInput
              style={styles.input}
              value={sub.monthly_eur}
              onChangeText={(v) => setSub({ ...sub, monthly_eur: v })}
              keyboardType="decimal-pad"
              placeholder="30"
              placeholderTextColor={colors.muted}
              testID="admin-sub-monthly"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Annual price (€)</Text>
            <TextInput
              style={styles.input}
              value={sub.yearly_eur}
              onChangeText={(v) => setSub({ ...sub, yearly_eur: v })}
              keyboardType="decimal-pad"
              placeholder="300"
              placeholderTextColor={colors.muted}
              testID="admin-sub-yearly"
            />
          </View>
        </View>
        <Text style={styles.label}>Free trial length (days)</Text>
        <TextInput
          style={styles.input}
          value={sub.trial_days}
          onChangeText={(v) => setSub({ ...sub, trial_days: v })}
          keyboardType="number-pad"
          placeholder="3"
          placeholderTextColor={colors.muted}
          testID="admin-sub-trial"
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Before You Begin — instructor video</Text>
        <Text style={styles.label}>Video URL (MP4 or HLS)</Text>
        <TextInput
          style={styles.input}
          value={data.before_you_begin.video_url}
          onChangeText={(v) => setByb("video_url", v)}
          placeholder="https://.../pilates-basics.mp4"
          placeholderTextColor={colors.muted}
          testID="admin-byb-video"
        />
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Instructor name</Text>
            <TextInput
              style={styles.input}
              value={data.before_you_begin.instructor}
              onChangeText={(v) => setByb("instructor", v)}
              placeholder="Donika"
              placeholderTextColor={colors.muted}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Duration label</Text>
            <TextInput
              style={styles.input}
              value={data.before_you_begin.duration_label}
              onChangeText={(v) => setByb("duration_label", v)}
              placeholder="8 min"
              placeholderTextColor={colors.muted}
            />
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Community button (floating Instagram link)</Text>
        <Text style={styles.hint}>
          Paste your Instagram profile or community/broadcast invite link. Leave empty to hide the floating button.
        </Text>
        <Text style={styles.label}>Instagram / community URL</Text>
        <TextInput
          style={styles.input}
          value={data.community.url}
          onChangeText={(v) => setData({ ...data, community: { ...data.community, url: v } })}
          placeholder="https://www.instagram.com/oak7pilates"
          placeholderTextColor={colors.muted}
          testID="admin-community-url"
        />
        <Pressable
          style={styles.toggleRow}
          onPress={() =>
            setData({
              ...data,
              community: { ...data.community, enabled: data.community.enabled === "false" ? "true" : "false" },
            })
          }
          testID="admin-community-toggle"
        >
          <Feather
            name={data.community.enabled === "false" ? "square" : "check-square"}
            size={17}
            color={colors.primary}
          />
          <Text style={styles.toggleText}>Show the floating button in the app</Text>
        </Pressable>
      </View>

    </ScrollView>
  );
}

const styles = themedStyles((colors) => ({
  container: { padding: 32, paddingBottom: 60 },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 24 },
  title: { fontFamily: font.family, fontSize: 28, fontWeight: "800", color: colors.text },
  subtitle: { fontFamily: font.family, fontSize: 14, color: colors.sub, marginTop: 4 },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  saveText: { fontFamily: font.family, fontSize: 14, fontWeight: "700", color: "#FFF" },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    marginBottom: 20,
  },
  cardTitle: { fontFamily: font.family, fontSize: 17, fontWeight: "700", color: colors.text, marginBottom: 12 },
  hint: { fontFamily: font.family, fontSize: 12.5, color: colors.sub, marginBottom: 6, lineHeight: 18 },
  label: { fontFamily: font.family, fontSize: 12, fontWeight: "600", color: colors.sub, marginBottom: 6, marginTop: 10 },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: font.family,
    fontSize: 13.5,
    color: colors.text,
  },
  row: { flexDirection: "row", gap: 16 },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 9, marginTop: 16 },
  toggleText: { fontFamily: font.family, fontSize: 13.5, color: colors.text },
}));
