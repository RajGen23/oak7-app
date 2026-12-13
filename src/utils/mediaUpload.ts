import { Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { storage } from "@/src/utils/storage";
import { TOKEN_KEY } from "@/src/api";

const BASE = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api`;
const CHUNK_SIZE = 4 * 1024 * 1024;

export type PickedFile = { uri: string; name: string; mimeType: string; size?: number };
export type PermissionOutcome = "granted" | "denied" | "blocked";

async function authHeader(): Promise<Record<string, string>> {
  const token = await storage.secureGet(TOKEN_KEY, null);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Library permission is only enforced on native; web pickers use the browser dialog. */
export async function ensureLibraryPermission(): Promise<PermissionOutcome> {
  if (Platform.OS === "web") return "granted";
  const current = await ImagePicker.getMediaLibraryPermissionsAsync();
  if (current.granted) return "granted";
  if (!current.canAskAgain) return "blocked";
  const asked = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (asked.granted) return "granted";
  return asked.canAskAgain ? "denied" : "blocked";
}

export async function pickImages(multiple: boolean): Promise<PickedFile[]> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsMultipleSelection: multiple,
    quality: 0.9,
  });
  if (res.canceled) return [];
  return res.assets.map((a, i) => ({
    uri: a.uri,
    name: a.fileName || `image_${Date.now()}_${i}.jpg`,
    mimeType: a.mimeType || "image/jpeg",
    size: a.fileSize,
  }));
}

export async function pickVideo(): Promise<PickedFile | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: "video/*", copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.length) return null;
  const a = res.assets[0];
  return {
    uri: a.uri,
    name: a.name || `video_${Date.now()}.mp4`,
    mimeType: a.mimeType || "video/mp4",
    size: a.size ?? undefined,
  };
}

async function postForm(path: string, form: FormData) {
  const res = await fetch(`${BASE}${path}`, { method: "POST", headers: await authHeader(), body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || "Upload failed");
  return data;
}

/** Uploads a picked file and returns its public media URL. Large web videos go up in chunks. */
export async function uploadFile(
  file: PickedFile,
  kind: "image" | "video",
  onProgress?: (pct: number) => void,
  endpoint: "/admin/media" | "/media" = "/admin/media"
): Promise<string> {
  if (Platform.OS === "web") {
    const blob = await (await fetch(file.uri)).blob();
    if (blob.size > CHUNK_SIZE) {
      const total = Math.ceil(blob.size / CHUNK_SIZE);
      const uploadId = `${Date.now()}${Math.random().toString(36).slice(2, 8)}`;
      let out: { url?: string } = {};
      for (let i = 0; i < total; i++) {
        const form = new FormData();
        form.append("file", blob.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE), file.name);
        form.append("upload_id", uploadId);
        form.append("chunk_index", String(i));
        form.append("total_chunks", String(total));
        form.append("filename", file.name);
        form.append("content_type", file.mimeType);
        form.append("kind", kind);
        out = await postForm("/admin/media/chunk", form);
        onProgress?.(Math.round(((i + 1) / total) * 100));
      }
      if (!out.url) throw new Error("Upload did not complete");
      return out.url;
    }
    const form = new FormData();
    form.append("file", blob, file.name);
    form.append("kind", kind);
    onProgress?.(50);
    const data = await postForm(endpoint, form);
    onProgress?.(100);
    return data.url;
  }

  const form = new FormData();
  form.append("file", { uri: file.uri, name: file.name, type: file.mimeType } as never);
  form.append("kind", kind);
  onProgress?.(50);
  const data = await postForm(endpoint, form);
  onProgress?.(100);
  return data.url;
}
