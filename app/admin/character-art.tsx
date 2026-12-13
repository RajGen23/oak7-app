import React, { useCallback, useState } from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { Image } from "expo-image";
import { useFocusEffect } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { get, put } from "@/src/api";
import { useToast } from "@/src/context/ToastContext";
import { ensureLibraryPermission, pickImages, uploadFile } from "@/src/utils/mediaUpload";
import { CHARACTER_SLOTS, CharacterArt, Gender, characterImage } from "@/src/constants/characterSlots";
import { colors, radius, font, themedStyles } from "@/src/theme";

const GENDERS: { key: Gender; label: string }[] = [
  { key: "female", label: "Female" },
  { key: "male", label: "Male" },
];

export default function AdminCharacterArt() {
  const { showToast } = useToast();
  const [art, setArt] = useState<CharacterArt | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      get("/character-art")
        .then((r: { art: CharacterArt }) => setArt(r.art || {}))
        .catch(() => showToast("Could not load character art", "error"));
    }, [showToast])
  );

  const save = async (slot: string, gender: Gender, url: string) => {
    const r = await put("/admin/character-art", { slot, gender, url });
    setArt(r.art || {});
  };

  const change = async (slot: string, gender: Gender) => {
    if (Platform.OS !== "web") {
      const perm = await ensureLibraryPermission();
      if (perm !== "granted") {
        showToast("Allow photo access in Settings to upload pictures", "error");
        return;
      }
    }
    const id = `${slot}-${gender}`;
    try {
      const [file] = await pickImages(false);
      if (!file) return;
      setBusy(id);
      const url = await uploadFile(file, "image");
      await save(slot, gender, url);
      showToast("Picture updated");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Upload failed", "error");
    } finally {
      setBusy(null);
    }
  };

  const reset = async (slot: string, gender: Gender) => {
    setBusy(`${slot}-${gender}`);
    try {
      await save(slot, gender, "");
      showToast("Back to the default picture");
    } catch {
      showToast("Could not reset", "error");
    } finally {
      setBusy(null);
    }
  };

  if (!art) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container} testID="admin-character-art">
      <Text style={styles.title}>Character art</Text>
      <Text style={styles.subtitle}>
        Every character picture in the app, for female and male members. Upload a new picture (transparent PNG works
        best) or reset it to the default. Members see changes the next time they open that screen.
      </Text>

      {CHARACTER_SLOTS.map((slot) => (
        <View key={slot.key} style={styles.row} testID={`art-row-${slot.key}`}>
          <Text style={styles.screen}>{slot.screen}</Text>
          <View style={styles.pair}>
            {GENDERS.map((g) => {
              const id = `${slot.key}-${g.key}`;
              const custom = !!art[slot.key]?.[g.key];
              return (
                <View key={g.key} style={styles.cell}>
                  <View style={styles.cellHead}>
                    <Text style={styles.gender}>{g.label}</Text>
                    <Text style={[styles.tag, custom && styles.tagCustom]}>{custom ? "Custom" : "Default"}</Text>
                  </View>
                  <View style={styles.preview}>
                    {busy === id ? (
                      <ActivityIndicator color={colors.accent} />
                    ) : (
                      <Image source={characterImage(slot.key, g.key, art)} style={styles.img} contentFit="contain" />
                    )}
                  </View>
                  <View style={styles.actions}>
                    <Pressable
                      style={styles.btn}
                      onPress={() => change(slot.key, g.key)}
                      disabled={busy !== null}
                      testID={`art-change-${id}`}
                    >
                      <Feather name="upload" size={14} color={colors.onPrimary} />
                      <Text style={styles.btnText}>Change</Text>
                    </Pressable>
                    {custom && (
                      <Pressable
                        style={styles.btnGhost}
                        onPress={() => reset(slot.key, g.key)}
                        disabled={busy !== null}
                        testID={`art-reset-${id}`}
                      >
                        <Feather name="rotate-ccw" size={14} color={colors.text} />
                        <Text style={styles.btnGhostText}>Reset</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = themedStyles((colors) => ({
  container: { padding: 32, paddingBottom: 60 },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: font.family, fontSize: 28, fontWeight: "800", color: colors.text },
  subtitle: { fontFamily: font.family, fontSize: 14, color: colors.sub, marginTop: 4, marginBottom: 24, maxWidth: 720 },
  row: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 16, marginBottom: 16 },
  screen: { fontFamily: font.family, fontSize: 16, fontWeight: "700", color: colors.text, marginBottom: 12 },
  pair: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
  cell: { flex: 1, minWidth: 220 },
  cellHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  gender: { fontFamily: font.family, fontSize: 13, fontWeight: "700", color: colors.sub },
  tag: { fontFamily: font.family, fontSize: 11, fontWeight: "700", color: colors.muted, backgroundColor: colors.chip, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2, overflow: "hidden" },
  tagCustom: { color: colors.onPrimary, backgroundColor: colors.primary },
  preview: { height: 180, borderRadius: radius.md, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  img: { width: "100%", height: "100%" },
  actions: { flexDirection: "row", gap: 8, marginTop: 10 },
  btn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10, minHeight: 44 },
  btnText: { fontFamily: font.family, color: colors.onPrimary, fontSize: 14, fontWeight: "600" },
  btnGhost: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10, minHeight: 44 },
  btnGhostText: { fontFamily: font.family, color: colors.text, fontSize: 14, fontWeight: "600" },
}));
