import React, { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { get, post } from "@/src/api";
import { useToast } from "@/src/context/ToastContext";
import { colors, radius, font, themedStyles } from "@/src/theme";

type User = {
  id: string;
  name: string;
  email: string;
  role?: string;
  language?: string;
  created_at?: string;
  trial_ends_at?: string;
  complimentary?: { active?: boolean; until?: string | null };
  subscription?: { plan?: string; status?: string };
};

export default function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        setLoading(true);
        try {
          const data = await get("/admin/users");
          if (alive) setUsers(data);
        } catch {}
        if (alive) setLoading(false);
      })();
      return () => {
        alive = false;
      };
    }, [])
  );

  const toggleFree = async (u: User, active: boolean, days?: number) => {
    try {
      const res = await post(`/admin/users/${u.id}/free-access`, { active, days: days ?? null });
      setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, complimentary: res.complimentary } : x)));
      showToast(active ? `Free access granted to ${u.email}` : `Free access removed for ${u.email}`);
    } catch {
      showToast("Could not update free access", "error");
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Users</Text>
        <Text style={styles.subtitle}>{users.length} total</Text>
      </View>
      {loading ? (
        <ActivityIndicator size="large" color={colors.accent} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView>
          <View style={styles.table}>
            <View style={[styles.row, styles.header2]}>
              <Text style={[styles.cellH, { flex: 2 }]}>Name</Text>
              <Text style={[styles.cellH, { flex: 2 }]}>Email</Text>
              <Text style={[styles.cellH, { width: 90 }]}>Role</Text>
              <Text style={[styles.cellH, { width: 90 }]}>Language</Text>
              <Text style={[styles.cellH, { width: 150 }]}>Free access</Text>
              <Text style={[styles.cellH, { width: 140 }]}>Joined</Text>
            </View>
            {users.map((u, i) => (
              <View key={u.id} style={[styles.row, i % 2 === 1 && styles.rowAlt]}>
                <Text style={[styles.cell, { flex: 2 }]}>{u.name}</Text>
                <Text style={[styles.cell, { flex: 2 }]}>{u.email}</Text>
                <View style={{ width: 90 }}>
                  <View style={[styles.tag, u.role === "admin" ? styles.tagAdmin : styles.tagUser]}>
                    <Text style={[styles.tagText, u.role === "admin" && { color: colors.onPrimary }]}>{u.role || "user"}</Text>
                  </View>
                </View>
                <Text style={[styles.cell, { width: 90, textTransform: "uppercase" }]}>{u.language || "en"}</Text>
                <View style={{ width: 150 }}>
                  {u.complimentary?.active ? (
                    <Pressable
                      style={[styles.freeBtn, styles.freeBtnOn]}
                      onPress={() => toggleFree(u, false)}
                      testID={`free-revoke-${u.email}`}
                    >
                      <Feather name="check" size={12} color={colors.onPrimary} />
                      <Text style={[styles.freeText, { color: colors.onPrimary }]}>
                        Free{u.complimentary.until ? ` · ${u.complimentary.until.slice(0, 10)}` : " · lifetime"}
                      </Text>
                    </Pressable>
                  ) : (
                    <View style={{ flexDirection: "row", gap: 6 }}>
                      <Pressable style={styles.freeBtn} onPress={() => toggleFree(u, true, 30)} testID={`free-30-${u.email}`}>
                        <Text style={styles.freeText}>30 days</Text>
                      </Pressable>
                      <Pressable style={styles.freeBtn} onPress={() => toggleFree(u, true)} testID={`free-life-${u.email}`}>
                        <Text style={styles.freeText}>Lifetime</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
                <Text style={[styles.cell, { width: 140, color: colors.sub }]}>{u.created_at ? new Date(u.created_at).toLocaleDateString() : "—"}</Text>
              </View>
            ))}
            {users.length === 0 && <Text style={styles.empty}>No users yet.</Text>}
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
  tagAdmin: { backgroundColor: colors.primary },
  tagUser: { backgroundColor: colors.beige },
  tagText: { fontFamily: font.family, fontSize: 11, color: colors.text, fontWeight: "600", textTransform: "capitalize" },
  empty: { fontFamily: font.family, fontSize: 14, color: colors.sub, textAlign: "center", padding: 40 },
  freeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.card,
  },
  freeBtnOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  freeText: { fontFamily: font.family, fontSize: 11, fontWeight: "700", color: colors.text },
}));
