import React, { useCallback, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { del, get, post, put } from "@/src/api";
import { useToast } from "@/src/context/ToastContext";
import { colors, radius, font, themedStyles } from "@/src/theme";
import { FieldDef, FormFields } from "./FormFields";

type Column<T> = {
  key: string;
  label: string;
  width?: number;
  render: (row: T) => React.ReactNode;
};

type Props<T> = {
  title: string;
  endpoint: string; // e.g. "/admin/programs"
  fields: FieldDef[];
  columns: Column<T>[];
  emptyValues: Record<string, unknown>;
  itemKey?: string; // default "id"
  entityLabel: string; // e.g. "Program"
};

export function AdminList<T extends Record<string, unknown>>({ title, endpoint, fields, columns, emptyValues, itemKey = "id", entityLabel }: Props<T>) {
  const { showToast } = useToast();
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<T | null>(null);
  const [creating, setCreating] = useState(false);
  const [formValues, setFormValues] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await get(endpoint);
      setRows(data);
    } catch {}
    setLoading(false);
  }, [endpoint]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const openCreate = () => {
    setCreating(true);
    setEditing(null);
    setFormValues({ ...emptyValues });
  };
  const openEdit = (row: T) => {
    setCreating(false);
    setEditing(row);
    setFormValues({ ...row });
  };
  const closeModal = () => {
    setCreating(false);
    setEditing(null);
    setFormValues({});
  };

  const save = async () => {
    setSaving(true);
    try {
      // Sanitize: coerce number fields, drop empty top-level strings for optional fields
      const payload: Record<string, unknown> = {};
      fields.forEach((f) => {
        const v = formValues[f.key];
        if (v === undefined || v === "") return;
        payload[f.key] = v;
      });
      // Preserve unknown existing fields (e.g., id when editing) from formValues
      if (editing && formValues[itemKey]) payload[itemKey] = formValues[itemKey];

      if (creating) {
        await post(endpoint, payload);
        showToast(`${entityLabel} created`);
      } else if (editing) {
        const id = (editing as Record<string, unknown>)[itemKey] as string;
        await put(`${endpoint}/${id}`, payload);
        showToast(`${entityLabel} updated`);
      }
      closeModal();
      await load();
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : "Failed to save", "error");
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async (id: string) => {
    try {
      await del(`${endpoint}/${id}`);
      showToast(`${entityLabel} deleted`);
      setConfirmDelete(null);
      await load();
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : "Failed to delete", "error");
    }
  };

  return (
    <View style={styles.container} testID={`admin-list-${entityLabel.toLowerCase()}`}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{rows.length} total</Text>
        </View>
        <Pressable style={styles.newBtn} onPress={openCreate} testID="admin-new-btn">
          <Feather name="plus" size={16} color={colors.onPrimary} />
          <Text style={styles.newBtnText}>New {entityLabel}</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : (
        <ScrollView horizontal={false} style={{ flex: 1 }}>
          <View style={styles.table}>
            <View style={[styles.tableRow, styles.tableHeader]}>
              {columns.map((c) => (
                <Text key={c.key} style={[styles.tableCellHeader, c.width ? { width: c.width } : { flex: 1 }]}>
                  {c.label}
                </Text>
              ))}
              <View style={{ width: 100 }} />
            </View>
            {rows.map((row, idx) => {
              const id = row[itemKey] as string;
              return (
                <View key={id || idx} style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}>
                  {columns.map((c) => (
                    <View key={c.key} style={[styles.tableCell, c.width ? { width: c.width } : { flex: 1 }]}>
                      {c.render(row)}
                    </View>
                  ))}
                  <View style={styles.actionCol}>
                    <Pressable style={styles.iconBtn} onPress={() => openEdit(row)} testID={`admin-edit-${id}`}>
                      <Feather name="edit-2" size={14} color={colors.text} />
                    </Pressable>
                    <Pressable style={styles.iconBtn} onPress={() => setConfirmDelete(id)} testID={`admin-delete-${id}`}>
                      <Feather name="trash-2" size={14} color={colors.error} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
            {rows.length === 0 && <Text style={styles.empty}>No {entityLabel.toLowerCase()}s yet. Click &quot;New {entityLabel}&quot; to add one.</Text>}
          </View>
        </ScrollView>
      )}

      {/* Editor modal */}
      <Modal visible={creating || editing !== null} transparent animationType="fade" onRequestClose={closeModal}>
        <View style={styles.scrim}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {creating ? `New ${entityLabel}` : `Edit ${entityLabel}`}
              </Text>
              <Pressable onPress={closeModal} hitSlop={8}>
                <Feather name="x" size={22} color={colors.sub} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: 20 }} style={{ flex: 1 }}>
              <FormFields fields={fields} values={formValues} onChange={(k, v) => setFormValues((prev) => ({ ...prev, [k]: v }))} />
            </ScrollView>
            <View style={styles.modalFooter}>
              <Pressable style={styles.secondaryBtn} onPress={closeModal}>
                <Text style={styles.secondaryText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.primaryBtn} onPress={save} disabled={saving} testID="admin-save-btn">
                {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryText}>Save</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Confirm delete */}
      <Modal visible={confirmDelete !== null} transparent animationType="fade" onRequestClose={() => setConfirmDelete(null)}>
        <View style={styles.scrim}>
          <View style={styles.confirmBox}>
            <Feather name="alert-triangle" size={30} color={colors.error} />
            <Text style={styles.confirmTitle}>Delete {entityLabel}?</Text>
            <Text style={styles.confirmText}>This action cannot be undone.</Text>
            <View style={styles.confirmActions}>
              <Pressable style={styles.secondaryBtn} onPress={() => setConfirmDelete(null)}>
                <Text style={styles.secondaryText}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.primaryBtn, { backgroundColor: colors.error }]} onPress={() => confirmDelete && doDelete(confirmDelete)} testID="admin-confirm-delete-btn">
                <Text style={styles.primaryText}>Delete</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = themedStyles((colors) => ({
  container: { flex: 1, padding: 32 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 20 },
  title: { fontFamily: font.family, fontSize: 26, fontWeight: "800", color: colors.text },
  subtitle: { fontFamily: font.family, fontSize: 13, color: colors.sub, marginTop: 4 },
  newBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.md },
  newBtnText: { fontFamily: font.family, fontSize: 13, fontWeight: "600", color: colors.onPrimary, marginLeft: 6 },
  loader: { paddingVertical: 60, alignItems: "center" },
  table: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
  tableRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 8 },
  tableRowAlt: { backgroundColor: colors.surface },
  tableHeader: { backgroundColor: colors.beige, borderBottomWidth: 1, borderBottomColor: colors.border },
  tableCellHeader: { fontFamily: font.family, fontSize: 11, fontWeight: "700", color: colors.sub, textTransform: "uppercase", letterSpacing: 0.5 },
  tableCell: { justifyContent: "center" },
  actionCol: { width: 100, flexDirection: "row", gap: 8, justifyContent: "flex-end" },
  iconBtn: { width: 30, height: 30, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  empty: { fontFamily: font.family, fontSize: 14, color: colors.sub, textAlign: "center", padding: 40 },
  scrim: { flex: 1, backgroundColor: "rgba(28,27,26,0.6)", alignItems: "center", justifyContent: "center", padding: 20 },
  modal: { backgroundColor: colors.card, borderRadius: radius.lg, width: "100%", maxWidth: 720, maxHeight: "90%", overflow: "hidden" },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { fontFamily: font.family, fontSize: 18, fontWeight: "700", color: colors.text },
  modalFooter: { flexDirection: "row", justifyContent: "flex-end", gap: 10, padding: 16, borderTopWidth: 1, borderTopColor: colors.border },
  primaryBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: 24, paddingVertical: 12, marginLeft: 10 },
  primaryText: { fontFamily: font.family, fontSize: 14, fontWeight: "600", color: colors.onPrimary },
  secondaryBtn: { backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: 24, paddingVertical: 12, borderWidth: 1, borderColor: colors.border },
  secondaryText: { fontFamily: font.family, fontSize: 14, fontWeight: "600", color: colors.text },
  confirmBox: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 24, width: "100%", maxWidth: 380, alignItems: "center" },
  confirmTitle: { fontFamily: font.family, fontSize: 18, fontWeight: "700", color: colors.text, marginTop: 12 },
  confirmText: { fontFamily: font.family, fontSize: 13, color: colors.sub, marginTop: 6, textAlign: "center", marginBottom: 16 },
  confirmActions: { flexDirection: "row", gap: 10 },
}));
