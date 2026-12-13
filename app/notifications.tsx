import React, { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { get } from "@/src/api";
import { colors, radius, font, themedStyles } from "@/src/theme";

type Item = { id: string; icon: keyof typeof Feather.glyphMap; title: string; body: string; action?: string };

export default function Notifications() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<Item[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      get("/notifications")
        .then((d: { items: Item[] }) => setItems(d.items))
        .catch(() => setItems([]));
    }, [])
  );

  return (
    <View style={styles.container} testID="notifications-screen">
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back} testID="notif-back-btn">
          <Feather name="chevron-left" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>Notifications</Text>
        <View style={styles.back} />
      </View>

      {!items ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} size="large" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }}>
          {items.map((n) => (
            <Pressable
              key={n.id}
              style={styles.card}
              testID={`notif-${n.id}`}
              onPress={n.action ? () => router.push(n.action as never) : undefined}
            >
              <View style={styles.iconWrap}>
                <Feather name={n.icon} size={16} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{n.title}</Text>
                <Text style={styles.cardBody}>{n.body}</Text>
              </View>
              {n.action ? <Feather name="chevron-right" size={18} color={colors.muted} /> : null}
            </Pressable>
          ))}
          {items.length === 0 ? <Text style={styles.empty}>Nothing new right now.</Text> : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 12 },
  back: { width: 40 },
  title: { fontFamily: font.family, fontSize: 18, fontWeight: "700", color: colors.text },
  card: {
    flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.card,
    borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 14,
  },
  iconWrap: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.chip, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontFamily: font.family, fontSize: 14, fontWeight: "700", color: colors.text },
  cardBody: { fontFamily: font.family, fontSize: 12.5, color: colors.sub, marginTop: 3, lineHeight: 18 },
  empty: { fontFamily: font.family, fontSize: 13.5, color: colors.sub, textAlign: "center", paddingVertical: 30 },
}));
