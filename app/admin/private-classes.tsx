import React, { useCallback, useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { del, get, post, put } from "@/src/api";
import { useToast } from "@/src/context/ToastContext";
import { colors, radius, font } from "@/src/theme";
import { FormFields, FieldDef } from "@/src/components/admin/FormFields";

type Slot = { id: string; starts_at: string; duration_min: number; booked?: boolean; booked_by?: string };
type Booking = { id: string; starts_at: string; duration_min: number; user_name?: string; user_email?: string; note?: string; equipment?: string; status?: string; payment_status?: string; join_url?: string | null };
type Request = {
  id: string;
  user_name?: string;
  user_email?: string;
  preferred_date: string;
  preferred_time: string;
  goal: string;
  note?: string;
  equipment?: string;
  created_at: string;
};
type Payload = {
  info: Record<string, unknown>;
  slots: Slot[];
  bookings: Booking[];
  requests: Request[];
};

const INFO_FIELDS: FieldDef[] = [
  { key: "title", label: "Title", type: "multilingual", placeholder: "Private 1-to-1 Online Class" },
  { key: "description", label: "Description", type: "multilingual", placeholder: "What the session includes", multiline: true },
  { key: "duration_min", label: "Duration (minutes)", type: "number", placeholder: "50" },
  { key: "price_eur", label: "Price (EUR — converted for CHF/USD members)", type: "number", placeholder: "55" },
  { key: "benefits", label: "What you get", type: "list", hint: "One bullet per line" },
  { key: "image", label: "Cover image", type: "media" },
];

const fmt = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleString();
};

export default function AdminPrivateClasses() {
  const { showToast } = useToast();
  const [data, setData] = useState<Payload | null>(null);
  const [info, setInfo] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [slotDate, setSlotDate] = useState("");
  const [slotTime, setSlotTime] = useState("");

  const load = useCallback(async () => {
    try {
      const d: Payload = await get("/admin/private-classes");
      setData(d);
      setInfo(d.info);
    } catch {}
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const saveInfo = async () => {
    setSaving(true);
    try {
      await put("/admin/private-classes", {
        title: info.title,
        description: info.description,
        duration_min: Number(info.duration_min) || undefined,
        price_eur: Number(info.price_eur) || undefined,
        benefits: info.benefits,
        image: info.image,
      });
      showToast("Class details saved");
      await load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Could not save", "error");
    }
    setSaving(false);
  };

  const addSlot = async () => {
    if (!slotDate.trim() || !slotTime.trim()) {
      showToast("Add a date and time", "error");
      return;
    }
    const iso = new Date(`${slotDate}T${slotTime}:00`).toISOString();
    try {
      await post("/admin/private-slots", { starts_at: iso });
      setSlotDate("");
      setSlotTime("");
      showToast("Slot added");
      await load();
    } catch {
      showToast("Could not add slot — check the date format", "error");
    }
  };

  const removeSlot = async (id: string) => {
    try {
      await del(`/admin/private-slots/${id}`);
      await load();
    } catch {
      showToast("Could not delete slot", "error");
    }
  };

  const removeRequest = async (id: string) => {
    try {
      await del(`/admin/private-requests/${id}`);
      await load();
    } catch {
      showToast("Could not delete request", "error");
    }
  };

  if (!data) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.container} testID="admin-private-classes">
      <Text style={styles.title}>Private 1-to-1 Classes</Text>
      <Text style={styles.subtitle}>
        {data.slots.filter((s) => !s.booked).length} open slots · {data.bookings.length} booked · {data.requests.length} requests
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Class details</Text>
        <FormFields fields={INFO_FIELDS} values={info} onChange={(k, v) => setInfo((p) => ({ ...p, [k]: v }))} />
        <Pressable style={styles.primaryBtn} onPress={saveInfo} disabled={saving} testID="pc-save-info">
          {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryText}>Save details</Text>}
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Availability</Text>
        <View style={styles.slotForm}>
          <TextInput
            style={styles.input}
            value={slotDate}
            onChangeText={setSlotDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.muted}
            testID="pc-slot-date"
          />
          <TextInput
            style={styles.input}
            value={slotTime}
            onChangeText={setSlotTime}
            placeholder="HH:MM"
            placeholderTextColor={colors.muted}
            testID="pc-slot-time"
          />
          <Pressable style={styles.addBtn} onPress={addSlot} testID="pc-add-slot">
            <Feather name="plus" size={14} color={colors.onPrimary} />
            <Text style={styles.addBtnText}>Add slot</Text>
          </Pressable>
        </View>
        {data.slots.map((s) => (
          <View key={s.id} style={styles.row} testID={`pc-slot-${s.id}`}>
            <Feather name={s.booked ? "user-check" : "clock"} size={14} color={s.booked ? colors.success : colors.taupe} />
            <Text style={styles.rowText}>{fmt(s.starts_at)}</Text>
            <Text style={styles.rowMeta}>{s.duration_min} min{s.booked ? " · booked" : ""}</Text>
            <Pressable style={styles.iconBtn} onPress={() => removeSlot(s.id)} testID={`pc-del-slot-${s.id}`}>
              <Feather name="trash-2" size={13} color={colors.error} />
            </Pressable>
          </View>
        ))}
        {data.slots.length === 0 ? <Text style={styles.empty}>No slots yet — add your available times above.</Text> : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Booked sessions</Text>
        {data.bookings.map((b) => (
          <View key={b.id} style={styles.row}>
            <Feather name="calendar" size={14} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowText}>{fmt(b.starts_at)}</Text>
              <Text style={styles.rowMeta}>
                {b.user_name} · {b.user_email} · {b.equipment === "with" ? "with equipment" : "no equipment"} ·{" "}
                {b.status ?? "confirmed"} · payment {b.payment_status ?? "—"}
              </Text>
              {b.join_url ? (
                <Text style={styles.rowMeta} onPress={() => Linking.openURL(b.join_url as string)}>
                  Session link: {b.join_url}
                </Text>
              ) : (
                <Text style={styles.rowMeta}>Session link pending — connect Zoom in the backend settings</Text>
              )}
            </View>
          </View>
        ))}
        {data.bookings.length === 0 ? <Text style={styles.empty}>No bookings yet.</Text> : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Custom time requests</Text>
        {data.requests.map((r) => (
          <View key={r.id} style={styles.row} testID={`pc-request-${r.id}`}>
            <Feather name="send" size={14} color={colors.taupe} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowText}>
                {r.preferred_date} {r.preferred_time} — {r.goal}
              </Text>
              <Text style={styles.rowMeta}>
                {r.user_name} · {r.user_email} · {r.equipment === "with" ? "with equipment" : "no equipment"}
                {r.note ? ` · ${r.note}` : ""}
              </Text>
            </View>
            <Pressable style={styles.iconBtn} onPress={() => removeRequest(r.id)} testID={`pc-del-request-${r.id}`}>
              <Feather name="trash-2" size={13} color={colors.error} />
            </Pressable>
          </View>
        ))}
        {data.requests.length === 0 ? <Text style={styles.empty}>No requests yet.</Text> : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 32, gap: 16 },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: font.family, fontSize: 26, fontWeight: "800", color: colors.text },
  subtitle: { fontFamily: font.family, fontSize: 13, color: colors.sub, marginTop: -8 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 20, gap: 12 },
  cardTitle: { fontFamily: font.family, fontSize: 16, fontWeight: "700", color: colors.text },
  slotForm: { flexDirection: "row", gap: 8, flexWrap: "wrap", alignItems: "center" },
  input: {
    minWidth: 150, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: 12, paddingVertical: 10, fontFamily: font.family, fontSize: 13.5, color: colors.text,
  },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10 },
  addBtnText: { fontFamily: font.family, fontSize: 13, fontWeight: "700", color: colors.onPrimary },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9, borderTopWidth: 1, borderTopColor: colors.border },
  rowText: { fontFamily: font.family, fontSize: 13.5, color: colors.text, fontWeight: "600" },
  rowMeta: { flex: 1, fontFamily: font.family, fontSize: 12, color: colors.sub },
  iconBtn: { width: 28, height: 28, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  empty: { fontFamily: font.family, fontSize: 13, color: colors.sub, paddingVertical: 8 },
  primaryBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 12, alignItems: "center", marginTop: 4 },
  primaryText: { fontFamily: font.family, fontSize: 14, fontWeight: "700", color: colors.onPrimary },
});
