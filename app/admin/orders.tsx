import React, { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { get } from "@/src/api";
import { colors, radius, font, themedStyles } from "@/src/theme";

type Order = {
  id: string;
  user_id: string;
  user_email?: string | null;
  user_name?: string | null;
  items: { product_id: string; quantity: number; line_total: number }[];
  subtotal: number;
  shipping: number;
  total: number;
  status: string;
  created_at: string;
};

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        setLoading(true);
        try {
          const data = await get("/admin/orders");
          if (alive) setOrders(data);
        } catch {}
        if (alive) setLoading(false);
      })();
      return () => {
        alive = false;
      };
    }, [])
  );

  const revenue = orders.filter((o) => o.status === "paid").reduce((sum, o) => sum + o.total, 0);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Orders</Text>
        <Text style={styles.subtitle}>
          {orders.length} total · ${revenue.toFixed(2)} paid revenue
        </Text>
      </View>
      {loading ? (
        <ActivityIndicator size="large" color={colors.accent} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView>
          <View style={styles.table}>
            <View style={[styles.row, styles.header2]}>
              <Text style={[styles.cellH, { width: 100 }]}>Order</Text>
              <Text style={[styles.cellH, { flex: 2 }]}>Customer</Text>
              <Text style={[styles.cellH, { width: 60 }]}>Items</Text>
              <Text style={[styles.cellH, { width: 100 }]}>Total</Text>
              <Text style={[styles.cellH, { width: 100 }]}>Status</Text>
              <Text style={[styles.cellH, { width: 140 }]}>Date</Text>
            </View>
            {orders.map((o, i) => (
              <View key={o.id} style={[styles.row, i % 2 === 1 && styles.rowAlt]}>
                <Text style={[styles.cell, { width: 100, fontFamily: "monospace", fontSize: 11, color: colors.sub }]}>{o.id.slice(0, 8)}</Text>
                <View style={{ flex: 2 }}>
                  <Text style={styles.cell}>{o.user_name || "—"}</Text>
                  <Text style={[styles.cell, { fontSize: 11, color: colors.sub }]}>{o.user_email || o.user_id.slice(0, 8)}</Text>
                </View>
                <Text style={[styles.cell, { width: 60 }]}>{o.items?.length || 0}</Text>
                <Text style={[styles.cell, { width: 100, fontWeight: "600" }]}>${o.total.toFixed(2)}</Text>
                <View style={{ width: 100 }}>
                  <View style={[styles.tag, o.status === "paid" ? styles.tagPaid : styles.tagOther]}>
                    <Text style={[styles.tagText, o.status === "paid" && { color: colors.onPrimary }]}>{o.status}</Text>
                  </View>
                </View>
                <Text style={[styles.cell, { width: 140, color: colors.sub }]}>
                  {o.created_at ? new Date(o.created_at).toLocaleDateString() : "—"}
                </Text>
              </View>
            ))}
            {orders.length === 0 && <Text style={styles.empty}>No orders yet.</Text>}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, padding: 32 },
  header: { marginBottom: 20 },
  title: { fontFamily: font.family, fontSize: 26, fontWeight: "800", color: colors.text },
  subtitle: { fontFamily: font.family, fontSize: 13, color: colors.sub, marginTop: 4 },
  table: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 8 },
  header2: { backgroundColor: colors.beige },
  rowAlt: { backgroundColor: colors.surface },
  cellH: { fontFamily: font.family, fontSize: 11, fontWeight: "700", color: colors.sub, textTransform: "uppercase", letterSpacing: 0.5 },
  cell: { fontFamily: font.family, fontSize: 13, color: colors.text },
  tag: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  tagPaid: { backgroundColor: colors.success },
  tagOther: { backgroundColor: colors.beige },
  tagText: { fontFamily: font.family, fontSize: 11, color: colors.text, fontWeight: "600", textTransform: "capitalize" },
  empty: { fontFamily: font.family, fontSize: 14, color: colors.sub, textAlign: "center", padding: 40 },
}));
