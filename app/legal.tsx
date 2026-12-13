import React, { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { FAQS, LEGAL_SECTIONS, LEGAL_UPDATED } from "@/src/constants/legal";
import { colors, radius, font, themedStyles } from "@/src/theme";
import Oak7Text from "@/src/components/Oak7Text";

export default function LegalScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState<string | null>(null);

  const toggle = (id: string) => setOpen((p) => (p === id ? null : id));

  return (
    <View style={styles.container} testID="legal-screen">
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10} testID="legal-back-btn">
          <Feather name="arrow-left" size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Help & Legal</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 50 }}>
        <Text style={styles.updated}>{LEGAL_UPDATED}</Text>

        <Text style={styles.sectionTitle}>Frequently asked questions</Text>
        <View style={styles.card}>
          {FAQS.map((f, i) => (
            <View key={f.q} style={[styles.row, i < FAQS.length - 1 && styles.rowBorder]}>
              <Pressable onPress={() => toggle(f.q)} style={styles.rowHead} testID={`faq-${i}`}>
                <Feather name="help-circle" size={15} color={colors.taupe} />
                <Oak7Text style={styles.rowTitle}>{f.q}</Oak7Text>
                <Feather name={open === f.q ? "chevron-up" : "chevron-down"} size={16} color={colors.muted} />
              </Pressable>
              {open === f.q && <Oak7Text style={styles.body}>{f.a}</Oak7Text>}
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Legal information</Text>
        <View style={styles.card}>
          {LEGAL_SECTIONS.map((s, i) => (
            <View key={s.id} style={[styles.row, i < LEGAL_SECTIONS.length - 1 && styles.rowBorder]}>
              <Pressable onPress={() => toggle(s.id)} style={styles.rowHead} testID={`legal-${s.id}`}>
                <Feather name="file-text" size={15} color={colors.taupe} />
                <Oak7Text style={styles.rowTitle}>{s.title}</Oak7Text>
                <Feather name={open === s.id ? "chevron-up" : "chevron-down"} size={16} color={colors.muted} />
              </Pressable>
              {open === s.id && <Oak7Text style={styles.body}>{s.body}</Oak7Text>}
            </View>
          ))}
        </View>

        <Text style={styles.footNote}>
          Questions? Contact us at [support email]. Bracketed details are placeholders to be completed with your
          registered company information.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontFamily: font.serif, fontSize: 20, color: colors.heading },
  updated: { fontFamily: font.family, fontSize: 11.5, color: colors.sub },
  sectionTitle: { fontFamily: font.serif, fontSize: 19, color: colors.heading, marginTop: 20, marginBottom: 10 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  row: { paddingHorizontal: 14, paddingVertical: 13 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  rowTitle: { flex: 1, fontFamily: font.family, fontSize: 13.5, fontWeight: "600", color: colors.text },
  body: { fontFamily: font.family, fontSize: 12.5, lineHeight: 20, color: colors.sub, marginTop: 10 },
  footNote: { fontFamily: font.family, fontSize: 11, lineHeight: 16, color: colors.muted, marginTop: 18 },
}));
