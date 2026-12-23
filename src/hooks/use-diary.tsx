import { createContext, useCallback, useContext } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import {
  changePin,
  createUpload,
  deleteItem,
  getDiary,
  openLetter,
  saveEntry,
  saveItem,
  saveSettings,
  signUrls,
} from "@/lib/diary.functions";
import { localToday, type DiaryDTO } from "@/lib/diary-logic";
import type { EntryInput, ItemInput } from "@/lib/diary-schemas";
import { useSession } from "@/lib/session";

export const DiaryContext = createContext<DiaryDTO | null>(null);

export function useDiaryData(): DiaryDTO {
  const value = useContext(DiaryContext);
  if (!value) throw new Error("El diario todavía no cargó.");
  return value;
}

export function useDiaryQuery() {
  const session = useSession();
  const fetchDiary = useServerFn(getDiary);
  const token = session?.role === "ella" ? session.token : "";
  return useQuery({
    queryKey: ["diario", token],
    queryFn: () => fetchDiary({ data: { token, today: localToday() } }),
    enabled: token !== "",
    retry: false,
  });
}

export function useDiaryActions() {
  const session = useSession();
  const token = session?.token ?? "";
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["diario"] });

  const saveEntryFn = useServerFn(saveEntry);
  const saveItemFn = useServerFn(saveItem);
  const deleteItemFn = useServerFn(deleteItem);
  const saveSettingsFn = useServerFn(saveSettings);
  const openLetterFn = useServerFn(openLetter);
  const changePinFn = useServerFn(changePin);

  return {
    saveEntry: useMutation({
      mutationFn: (entry: EntryInput) => saveEntryFn({ data: { token, entry } }),
      onSuccess: refresh,
    }),
    saveItem: useMutation({
      mutationFn: (item: ItemInput) => saveItemFn({ data: { token, item } }),
      onSuccess: refresh,
    }),
    deleteItem: useMutation({
      mutationFn: (id: string) => deleteItemFn({ data: { token, id } }),
      onSuccess: refresh,
    }),
    saveSettings: useMutation({
      mutationFn: (input: {
        herName: string;
        hisName: string;
        startDate: string | null;
        theme: "rosa" | "lila" | "fresa" | "princesa";
      }) => saveSettingsFn({ data: { token, ...input } }),
      onSuccess: refresh,
    }),
    openLetter: useMutation({
      mutationFn: (id: string) => openLetterFn({ data: { token, id, today: localToday() } }),
      onSuccess: refresh,
    }),
    changePin: useMutation({
      mutationFn: (input: {
        currentPin: string;
        newPin: string;
        question: string;
        answer: string;
      }) => changePinFn({ data: { token, ...input } }),
    }),
  };
}

/** Temporary links for private photos and voice messages. */
export function useSignedUrls(paths: string[]): Record<string, string> {
  const session = useSession();
  const sign = useServerFn(signUrls);
  const token = session?.token ?? "";
  const sorted = [...new Set(paths)].sort();
  const query = useQuery({
    queryKey: ["enlaces", token, sorted],
    queryFn: () => sign({ data: { token, paths: sorted } }),
    enabled: token !== "" && sorted.length > 0,
    staleTime: 30 * 60_000,
  });
  return query.data ?? {};
}

export type UploadExt = "jpg" | "png" | "webp" | "webm" | "mp4" | "ogg" | "mp3" | "m4a" | "wav";

export function useUpload() {
  const session = useSession();
  const create = useServerFn(createUpload);
  const token = session?.token ?? "";
  return useCallback(
    async (file: Blob, ext: UploadExt): Promise<string> => {
      const { path, uploadToken } = await create({ data: { token, ext } });
      const { error } = await supabase.storage
        .from("diario")
        .uploadToSignedUrl(path, uploadToken, file, file.type ? { contentType: file.type } : {});
      if (error) throw new Error("No se pudo subir el archivo.");
      return path;
    },
    [create, token],
  );
}

/** Shrinks phone photos so they upload fast and take little room. */
export async function shrinkImage(file: File, max = 1600): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85),
    );
    return blob ?? file;
  } catch {
    return file;
  }
}
