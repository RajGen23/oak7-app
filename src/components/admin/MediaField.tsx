import React, { useState } from "react";
import { ActivityIndicator, Alert, Linking, Platform, Pressable, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { colors, radius, font, themedStyles } from "@/src/theme";
import { ensureLibraryPermission, pickImages, pickVideo, uploadFile } from "@/src/utils/mediaUpload";

type Props = {
  kind: "image" | "video" | "gallery";
  value: string | string[] | undefined;
  onChange: (value: string | string[]) => void;
  label?: string;
};

function permissionAlert(blocked: boolean) {
  Alert.alert(
    "Photo access needed",
    blocked
      ? "Enable photo access in Settings to upload media."
      : "We need access to your photos so you can upload media.",
    blocked
      ? [{ text: "Cancel", style: "cancel" }, { text: "Open Settings", onPress: () => Linking.openSettings() }]
      : [{ text: "OK" }]
  );
}

export function MediaField({ kind, value, onChange }: Props) {
  const isGallery = kind === "gallery";
  const items = isGallery ? ((value as string[]) || []) : value ? [value as string] : [];
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [link, setLink] = useState("");
  const [error, setError] = useState<string | null>(null);

  const addUrls = (urls: string[]) => {
    if (isGallery) onChange([...(items || []), ...urls]);
    else onChange(urls[0] ?? "");
  };

  const removeAt = (i: number) => {
    if (isGallery) onChange(items.filter((_, idx) => idx !== i));
    else onChange("");
  };

  const moveTo = (from: number, to: number) => {
    if (!isGallery || to < 0 || to >= items.length) return;
    const next = [...items];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    onChange(next);
  };

  const doUpload = async () => {
    setError(null);
    if (Platform.OS !== "web" && kind !== "video") {
      const perm = await ensureLibraryPermission();
      if (perm !== "granted") {
        permissionAlert(perm === "blocked");
        return;
      }
    }
    try {
      const picked = kind === "video" ? [await pickVideo()].filter(Boolean) : await pickImages(isGallery);
      if (!picked.length) return;
      setBusy(true);
      setProgress(0);
      const urls: string[] = [];
      for (const f of picked) {
        const url = await uploadFile(f!, kind === "video" ? "video" : "image", setProgress);
        urls.push(url);
      }
      addUrls(urls);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      setProgress(0);
    }
  };

  const addLink = () => {
    const url = link.trim();
    if (!url) return;
    addUrls([url]);
    setLink("");
  };

  return (
    <View>
      {items.length > 0 ? (
        <View style={styles.thumbRow}>
          {items.map((url, i) => (
            <View key={`${url}-${i}`} style={styles.thumbWrap}>
              {kind === "video" ? (
                <View style={[styles.thumb, styles.videoThumb]}>
                  <Feather name="film" size={22} color={colors.taupe} />
                </View>
              ) : (
                <Image source={{ uri: url }} style={styles.thumb} contentFit="cover" />
              )}
              {isGallery && i === 0 ? (
                <View style={styles.mainBadge}>
                  <Text style={styles.mainBadgeText}>MAIN</Text>
                </View>
              ) : null}
              <Pressable style={styles.thumbRemove} onPress={() => removeAt(i)} testID={`media-remove-${i}`}>
                <Feather name="x" size={12} color="#FFF" />
              </Pressable>
              {isGallery && items.length > 1 ? (
                <View style={styles.moveRow}>
                  <Pressable style={styles.moveBtn} onPress={() => moveTo(i, i - 1)} testID={`media-left-${i}`}>
                    <Feather name="chevron-left" size={12} color={colors.text} />
                  </Pressable>
                  <Pressable style={styles.moveBtn} onPress={() => moveTo(i, i + 1)} testID={`media-right-${i}`}>
                    <Feather name="chevron-right" size={12} color={colors.text} />
                  </Pressable>
                </View>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.actions}>
        <Pressable style={styles.uploadBtn} onPress={doUpload} disabled={busy} testID={`media-upload-${kind}`}>
          {busy ? (
            <ActivityIndicator size="small" color={colors.onPrimary} />
          ) : (
            <Feather name="upload" size={14} color={colors.onPrimary} />
          )}
          <Text style={styles.uploadText}>
            {busy ? `Uploading ${progress}%` : kind === "video" ? "Upload video" : isGallery ? "Upload images" : "Upload image"}
          </Text>
        </Pressable>
        <TextInput
          style={styles.linkInput}
          value={link}
          onChangeText={setLink}
          onSubmitEditing={addLink}
          placeholder="…or paste a link (https://…)"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          testID={`media-link-${kind}`}
        />
        <Pressable style={styles.linkBtn} onPress={addLink} testID={`media-link-add-${kind}`}>
          <Text style={styles.linkBtnText}>Add link</Text>
        </Pressable>
      </View>
      {kind === "video" ? (
        <Text style={styles.hint}>MP4 up to 600 MB. Large files upload in chunks — keep this tab open.</Text>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = themedStyles((colors) => ({
  thumbRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 10 },
  thumbWrap: { width: 84 },
  thumb: { width: 84, height: 84, borderRadius: radius.md, backgroundColor: colors.beige },
  videoThumb: { alignItems: "center", justifyContent: "center" },
  thumbRemove: {
    position: "absolute", top: -6, right: -6, width: 22, height: 22, borderRadius: 11,
    backgroundColor: colors.error, alignItems: "center", justifyContent: "center",
  },
  mainBadge: {
    position: "absolute", bottom: 26, left: 4, backgroundColor: colors.primary,
    paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.sm,
  },
  mainBadgeText: { fontFamily: font.family, fontSize: 8, fontWeight: "800", color: colors.onPrimary },
  moveRow: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 4 },
  moveBtn: {
    width: 26, height: 20, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.surface, alignItems: "center", justifyContent: "center",
  },
  actions: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  uploadBtn: {
    flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.primary,
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.md,
  },
  uploadText: { fontFamily: font.family, fontSize: 13, fontWeight: "700", color: colors.onPrimary },
  linkInput: {
    flex: 1, minWidth: 180, backgroundColor: colors.surface, borderRadius: radius.md,
    paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: colors.border,
    fontFamily: font.family, fontSize: 13, color: colors.text,
  },
  linkBtn: {
    paddingHorizontal: 12, paddingVertical: 10, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  linkBtnText: { fontFamily: font.family, fontSize: 13, fontWeight: "600", color: colors.text },
  hint: { fontFamily: font.family, fontSize: 11, color: colors.muted, marginTop: 6 },
  error: { fontFamily: font.family, fontSize: 12, color: colors.error, marginTop: 6 },
}));
