import React, { useCallback, useState } from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { Image } from "expo-image";
import { useFocusEffect } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { get, put } from "@/src/api";
import { useToast } from "@/src/context/ToastContext";
import { ensureLibraryPermission, pickImages, uploadFile } from "@/src/utils/mediaUpload";
import { APP_PHOTO_SLOTS, AppPhotoSlot, AppPhotos, appPhoto } from "@/src/constants/appPhotos";
import { CharacterArt, mediaUri } from "@/src/constants/characterSlots";
import { colors, radius, font, themedStyles } from "@/src/theme";

export default function AdminAppPhotos() {
  const { showToast } = useToast();
  const [photos, setPhotos] = useState<AppPhotos | null>(null);
  const [art, setArt] = useState<CharacterArt>({});
  const [busy, setBusy] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      get("/app-photos")
        .then((r: { photos: AppPhotos }) => setPhotos(r.photos || {}))
        .catch(() => showToast("Could not load app photos", "error"));
      get("/character-art")
        .then((r: { art: CharacterArt }) => setArt(r.art || {}))
        .catch(() => {});
    }, [showToast])
  );

  const customUrl = (slot: AppPhotoSlot) =>
    slot.characterSlot ? art[slot.characterSlot]?.female : photos?.[slot.key];

  const preview = (slot: AppPhotoSlot) => {
    const url = customUrl(slot);
    return url ? { uri: mediaUri(url) } : appPhoto(slot.key, {});
  };

  const save = async (slot: AppPhotoSlot, url: string) => {
    if (slot.characterSlot) {
      const r = await put("/admin/character-art", { slot: slot.characterSlot, gender: "female", url });
      setArt(r.art || {});
    } else {
      const r = await put("/admin/app-photos", { slot: slot.key, url });
      setPhotos(r.photos || {});
    }
  };

  const change = async (slot: AppPhotoSlot) => {
    if (Platform.OS !== "web") {
      const perm = await ensureLibraryPermission();
      if (perm !== "granted") {
        showToast("Allow photo access in Settings to upload pictures", "error");
        return;
      }
    }
    try {
      const [file] = await pickImages(false);
      if (!file) return;
      setBusy(slot.key);
      const url = await uploadFile(file, "image");
      await save(slot, url);
      showToast("Photo updated");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Upload failed", "error");
    } finally {
      setBusy(null);
    }
  };

  const reset = async (slot: AppPhotoSlot) => {
    setBusy(slot.key);
    try {
      await save(slot, "");
      showToast("Back to the original photo");
    } catch {
      showToast("Could not reset", "error");
    } finally {
      setBusy(null);
    }
  };

  if (!photos) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container} testID="admin-app-photos">
      <Text style={styles.title}>App photos</Text>
      <Text style={styles.subtitle}>
        The studio photos used across the app. Upload a new photo to replace one, or reset it to the original. Members
        see the change the next time they open that screen. The preview shows the shape the photo is shown in.
      </Text>

      <View style={styles.grid}>
        {APP_PHOTO_SLOTS.map((slot) => {
          const custom = !!customUrl(slot);
          return (
            <View key={slot.key} style={styles.card} testID={`photo-row-${slot.key}`}>
              <View style={styles.cardHead}>
                <Text style={styles.screen}>{slot.screen}</Text>
                <Text style={[styles.tag, custom && styles.tagCustom]}>{custom ? "Custom" : "Original"}</Text>
              </View>
              <View style={[styles.preview, { aspectRatio: slot.aspect }]}>
                {busy === slot.key ? (
                  <ActivityIndicator color={colors.accent} />
                ) : (
                  <Image
                    source={preview(slot)}
                    style={styles.img}
                    contentFit="cover"
                    contentPosition={slot.key === "about" || slot.key.startsWith("private") ? "top" : "center"}
                  />
                )}
              </View>
              <Text style={styles.hint}>{slot.hint}</Text>
              <View style={styles.actions}>
                <Pressable
                  style={styles.btn}
                  onPress={() => change(slot)}
                  disabled={busy !== null}
                  testID={`photo-change-${slot.key}`}
                >
                  <Feather name="upload" size={14} color={colors.onPrimary} />
                  <Text style={styles.btnText}>Change photo</Text>
                </Pressable>
                {custom && (
                  <Pressable
                    style={styles.btnGhost}
                    onPress={() => reset(slot)}
                    disabled={busy !== null}
                    testID={`photo-reset-${slot.key}`}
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
    </ScrollView>
  );
}

const styles = themedStyles((colors) => ({
  container: { padding: 32, paddingBottom: 60 },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: font.family, fontSize: 28, fontWeight: "800", color: colors.text },
  subtitle: { fontFamily: font.family, fontSize: 14, color: colors.sub, marginTop: 4, marginBottom: 24, maxWidth: 720 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
  card: { flexGrow: 1, flexBasis: 320, maxWidth: 520, backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 16 },
  cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 12 },
  screen: { flex: 1, fontFamily: font.family, fontSize: 15, fontWeight: "700", color: colors.text },
  tag: { fontFamily: font.family, fontSize: 11, fontWeight: "700", color: colors.muted, backgroundColor: colors.chip, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2, overflow: "hidden" },
  tagCustom: { color: colors.onPrimary, backgroundColor: colors.primary },
  preview: { width: "100%", borderRadius: radius.md, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
  img: { width: "100%", height: "100%" },
  hint: { fontFamily: font.family, fontSize: 12, color: colors.sub, marginTop: 8, lineHeight: 17 },
  actions: { flexDirection: "row", gap: 8, marginTop: 10 },
  btn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10, minHeight: 44 },
  btnText: { fontFamily: font.family, color: colors.onPrimary, fontSize: 14, fontWeight: "600" },
  btnGhost: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10, minHeight: 44 },
  btnGhostText: { fontFamily: font.family, color: colors.text, fontSize: 14, fontWeight: "600" },
}));
