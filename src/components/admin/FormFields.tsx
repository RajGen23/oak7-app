import React from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { colors, radius, font, themedStyles } from "@/src/theme";
import { LANGUAGES } from "@/src/i18n";
import { MediaField } from "./MediaField";

export type FieldDef =
  | { key: string; label: string; type: "text" | "url" | "number"; placeholder?: string }
  | { key: string; label: string; type: "textarea"; placeholder?: string; rows?: number }
  | { key: string; label: string; type: "select"; options: { value: string; label: string }[] }
  | { key: string; label: string; type: "multilingual"; placeholder?: string; multiline?: boolean }
  | { key: string; label: string; type: "media"; hint?: string }
  | { key: string; label: string; type: "video"; hint?: string }
  | { key: string; label: string; type: "gallery"; hint?: string }
  | { key: string; label: string; type: "list"; hint?: string }
  | { key: string; label: string; type: "toggle"; onLabel: string; offLabel: string; hint?: string };

type Props = {
  fields: FieldDef[];
  values: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
};

const LANGS = LANGUAGES.map((l) => l.code);
const LANG_LABEL: Record<string, string> = Object.fromEntries(LANGUAGES.map((l) => [l.code, l.label]));

export function FormFields({ fields, values, onChange }: Props) {
  return (
    <View style={styles.form}>
      {fields.map((f) => {
        if (f.type === "multilingual") {
          const obj = (values[f.key] as Record<string, string>) || {};
          return (
            <View key={f.key} style={styles.row}>
              <Text style={styles.label}>{f.label}</Text>
              <View style={styles.langCols}>
                {LANGS.map((l) => (
                  <View key={l} style={styles.langCol}>
                    <Text style={styles.langLabel}>{LANG_LABEL[l]}</Text>
                    <TextInput
                      style={[styles.input, f.multiline && styles.textarea]}
                      value={obj[l] || ""}
                      onChangeText={(v) => onChange(f.key, { ...obj, [l]: v })}
                      placeholder={f.placeholder}
                      placeholderTextColor={colors.muted}
                      multiline={f.multiline}
                    />
                  </View>
                ))}
              </View>
            </View>
          );
        }
        if (f.type === "toggle") {
          const on = values[f.key] !== false;
          return (
            <View key={f.key} style={styles.row}>
              <Text style={styles.label}>{f.label}</Text>
              <View style={styles.selectRow}>
                {[
                  { v: true, label: f.onLabel },
                  { v: false, label: f.offLabel },
                ].map((opt) => {
                  const active = on === opt.v;
                  return (
                    <Pressable
                      key={String(opt.v)}
                      testID={`toggle-${f.key}-${opt.v ? "on" : "off"}`}
                      onPress={() => onChange(f.key, opt.v)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && { color: colors.onPrimary, fontWeight: "700" }]}>{opt.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              {f.hint ? <Text style={styles.hintText}>{f.hint}</Text> : null}
            </View>
          );
        }
        if (f.type === "select") {
          const current = (values[f.key] as string) || "";
          return (
            <View key={f.key} style={styles.row}>
              <Text style={styles.label}>{f.label}</Text>
              <View style={styles.selectRow}>
                {f.options.map((opt) => {
                  const active = current === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => onChange(f.key, opt.value)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && { color: colors.onPrimary, fontWeight: "700" }]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        }
        if (f.type === "media" || f.type === "video" || f.type === "gallery") {
          return (
            <View key={f.key} style={styles.row}>
              <Text style={styles.label}>{f.label}</Text>
              {f.hint ? <Text style={styles.hint}>{f.hint}</Text> : null}
              <MediaField
                kind={f.type === "media" ? "image" : f.type}
                value={values[f.key] as string | string[] | undefined}
                onChange={(v) => onChange(f.key, v)}
              />
            </View>
          );
        }
        if (f.type === "list") {
          const arr = (values[f.key] as string[]) || [];
          const text = arr.join("\n");
          return (
            <View key={f.key} style={styles.row}>
              <Text style={styles.label}>{f.label}</Text>
              {f.hint ? <Text style={styles.hint}>{f.hint}</Text> : null}
              <TextInput
                style={[styles.input, styles.textarea]}
                multiline
                numberOfLines={5}
                value={text}
                onChangeText={(v) => onChange(f.key, v.split("\n").filter((s) => s.length > 0 || v.endsWith("\n")))}
                placeholder="One per line"
                placeholderTextColor={colors.muted}
              />
            </View>
          );
        }
        if (f.type === "textarea") {
          return (
            <View key={f.key} style={styles.row}>
              <Text style={styles.label}>{f.label}</Text>
              <TextInput
                style={[styles.input, styles.textarea]}
                multiline
                value={(values[f.key] as string) || ""}
                onChangeText={(v) => onChange(f.key, v)}
                placeholder={f.placeholder}
                placeholderTextColor={colors.muted}
              />
            </View>
          );
        }
        const raw = values[f.key];
        const isNum = f.type === "number";
        return (
          <View key={f.key} style={styles.row}>
            <Text style={styles.label}>{f.label}</Text>
            <TextInput
              style={styles.input}
              value={raw === undefined || raw === null ? "" : String(raw)}
              onChangeText={(v) => onChange(f.key, isNum ? (v === "" ? "" : Number(v)) : v)}
              keyboardType={isNum ? "decimal-pad" : "default"}
              autoCapitalize={f.type === "url" ? "none" : "sentences"}
              placeholder={f.placeholder}
              placeholderTextColor={colors.muted}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = themedStyles((colors) => ({
  hintText: { fontFamily: font.family, fontSize: 12, color: colors.sub, marginTop: 8, lineHeight: 17 },
  form: { gap: 16 },
  row: { marginBottom: 12 },
  label: { fontFamily: font.family, fontSize: 12, fontWeight: "700", color: colors.sub, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 },
  hint: { fontFamily: font.family, fontSize: 11, color: colors.muted, marginBottom: 6 },
  input: {
    backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10,
    fontFamily: font.family, fontSize: 14, color: colors.text, borderWidth: 1, borderColor: colors.border,
  },
  textarea: { minHeight: 80, textAlignVertical: "top" },
  langCols: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  langCol: { flex: 1, minWidth: 180 },
  langLabel: { fontFamily: font.family, fontSize: 10, color: colors.muted, marginBottom: 4 },
  selectRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontFamily: font.family, fontSize: 13, color: colors.text },
}));
