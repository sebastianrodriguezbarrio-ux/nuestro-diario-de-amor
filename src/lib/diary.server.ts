import { z } from "zod";
import { supabaseAdmin as db } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import {
  EMPTY_ITEM_DATA,
  effectiveToday,
  isLetterUnlocked,
  type AuthResult,
  type CarteroDTO,
  type DiaryDTO,
  type EntryDTO,
  type ItemDTO,
  type ItemKind,
  type LetterDTO,
  type LetterKind,
  type Role,
  type SettingsDTO,
} from "./diary-logic";
import {
  itemDataSchema,
  photoSchema,
  stickerSchema,
  type EntryInput,
  type ItemInput,
  type LetterInput,
} from "./diary-schemas";

const BUCKET = "diario";
const SESSION_HOURS = 12;
const MAX_FAILS = 5;
const LOCK_MINUTES = 2;
const encoder = new TextEncoder();

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function randomHex(length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

async function hashSecret(secret: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: encoder.encode(salt), iterations: 100_000 },
    key,
    256,
  );
  return toHex(new Uint8Array(bits));
}

async function sha256(value: string): Promise<string> {
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))));
}

function dbFail(error: unknown): never {
  console.error("[diario]", error);
  throw new Error("No se pudo guardar. Inténtalo otra vez.");
}

async function settingsRow() {
  const { data, error } = await db.from("diary_settings").select("*").eq("id", true).single();
  if (error || !data) dbFail(error);
  return data;
}
type SettingsRow = Awaited<ReturnType<typeof settingsRow>>;

async function updateSettings(patch: Partial<SettingsRow>) {
  const { error } = await db
    .from("diary_settings")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", true);
  if (error) dbFail(error);
}

function toSettings(row: SettingsRow): SettingsDTO {
  return {
    herName: row.her_name,
    hisName: row.his_name,
    startDate: row.start_date,
    theme: row.theme,
    secretQuestion: row.secret_question,
  };
}

async function createSession(role: Role): Promise<AuthResult> {
  const token = randomHex(32);
  const expires = new Date(Date.now() + SESSION_HOURS * 3_600_000).toISOString();
  const { error } = await db
    .from("diary_sessions")
    .insert({ token_hash: await sha256(token), role, expires_at: expires });
  if (error) dbFail(error);
  await db.from("diary_sessions").delete().lt("expires_at", new Date().toISOString());
  return { ok: true, token, role };
}

export async function requireSession(token: string, role: Role): Promise<void> {
  const { data } = await db
    .from("diary_sessions")
    .select("role, expires_at")
    .eq("token_hash", await sha256(token))
    .maybeSingle();
  if (!data || data.role !== role || new Date(data.expires_at) < new Date()) {
    throw new Error("SESION");
  }
}

async function sessionRole(token: string): Promise<Role> {
  const { data } = await db
    .from("diary_sessions")
    .select("role, expires_at")
    .eq("token_hash", await sha256(token))
    .maybeSingle();
  if (!data || new Date(data.expires_at) < new Date()) throw new Error("SESION");
  return data.role === "el" ? "el" : "ella";
}

function lockMessage(row: SettingsRow): string | null {
  if (row.locked_until && new Date(row.locked_until) > new Date()) {
    return "Demasiados intentos. Espera un par de minutos y vuelve a probar 💗";
  }
  return null;
}

async function registerFail(row: SettingsRow) {
  const fails = row.failed_attempts + 1;
  if (fails >= MAX_FAILS) {
    await updateSettings({
      failed_attempts: 0,
      locked_until: new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString(),
    });
  } else {
    await updateSettings({ failed_attempts: fails });
  }
}

const normalize = (answer: string) => answer.trim().toLowerCase();

// ---------- Entrada ----------

export async function status() {
  const row = await settingsRow();
  return {
    ownerReady: !!row.his_pass_hash,
    herReady: !!row.her_pin_hash,
    herName: row.her_name,
    theme: row.theme,
    secretQuestion: row.secret_question,
  };
}

export async function setupOwner(input: {
  password: string;
  hisName: string;
  herName: string;
  startDate: string | null;
}): Promise<AuthResult> {
  const row = await settingsRow();
  if (row.his_pass_hash) return { ok: false, error: "El diario ya está preparado." };
  const salt = randomHex(16);
  await updateSettings({
    his_pass_hash: await hashSecret(input.password, salt),
    his_pass_salt: salt,
    his_name: input.hisName.trim() || row.his_name,
    her_name: input.herName.trim() || row.her_name,
    start_date: input.startDate,
  });
  return createSession("el");
}

export async function setupHer(input: {
  pin: string;
  question: string;
  answer: string;
}): Promise<AuthResult> {
  const row = await settingsRow();
  if (!row.his_pass_hash) return { ok: false, error: "El diario todavía no está preparado." };
  if (row.her_pin_hash) return { ok: false, error: "Ya tienes una clave. Entra con ella." };
  const pinSalt = randomHex(16);
  const answerSalt = randomHex(16);
  await updateSettings({
    her_pin_hash: await hashSecret(input.pin, pinSalt),
    her_pin_salt: pinSalt,
    secret_question: input.question.trim(),
    secret_answer_hash: await hashSecret(normalize(input.answer), answerSalt),
    secret_answer_salt: answerSalt,
  });
  return createSession("ella");
}

export async function login(input: { role: Role; secret: string }): Promise<AuthResult> {
  const row = await settingsRow();
  const locked = lockMessage(row);
  if (locked) return { ok: false, error: locked };
  const hash = input.role === "ella" ? row.her_pin_hash : row.his_pass_hash;
  const salt = input.role === "ella" ? row.her_pin_salt : row.his_pass_salt;
  if (!hash || !salt) return { ok: false, error: "Todavía no hay una clave guardada." };
  if ((await hashSecret(input.secret, salt)) !== hash) {
    await registerFail(row);
    return { ok: false, error: "Esa no es la clave. Prueba otra vez 💗" };
  }
  if (row.failed_attempts > 0) await updateSettings({ failed_attempts: 0 });
  return createSession(input.role);
}

export async function recoverPin(input: { answer: string; newPin: string }): Promise<AuthResult> {
  const row = await settingsRow();
  const locked = lockMessage(row);
  if (locked) return { ok: false, error: locked };
  if (!row.secret_answer_hash || !row.secret_answer_salt) {
    return { ok: false, error: "No hay una pregunta secreta guardada." };
  }
  if ((await hashSecret(normalize(input.answer), row.secret_answer_salt)) !== row.secret_answer_hash) {
    await registerFail(row);
    return { ok: false, error: "Esa no es la respuesta. Prueba otra vez 💗" };
  }
  const salt = randomHex(16);
  await updateSettings({
    her_pin_hash: await hashSecret(input.newPin, salt),
    her_pin_salt: salt,
    failed_attempts: 0,
  });
  return createSession("ella");
}

// ---------- Diario de ella ----------

function toItem(row: {
  id: string;
  kind: string;
  text: string;
  done: boolean;
  item_date: string | null;
  data: Json;
  created_at: string;
}): ItemDTO {
  const data = itemDataSchema.safeParse({ ...EMPTY_ITEM_DATA, ...(row.data as object) });
  return {
    id: row.id,
    kind: row.kind as ItemKind,
    text: row.text,
    done: row.done,
    itemDate: row.item_date,
    data: data.success ? data.data : EMPTY_ITEM_DATA,
    createdAt: row.created_at,
  };
}

function toLetter(
  row: {
    id: string;
    kind: string;
    title: string;
    body: string;
    unlock_date: string | null;
    audio_path: string | null;
    opened_at: string | null;
    created_at: string;
  },
  today: string | null,
): LetterDTO {
  const locked =
    today !== null && !isLetterUnlocked({ kind: row.kind, unlockDate: row.unlock_date }, today);
  return {
    id: row.id,
    kind: row.kind as LetterKind,
    title: row.title,
    body: locked ? "" : row.body,
    unlockDate: row.unlock_date,
    audioPath: locked ? null : row.audio_path,
    openedAt: row.opened_at,
    locked,
    createdAt: row.created_at,
  };
}

const serverToday = () => new Date().toISOString().slice(0, 10);

export async function getDiary(token: string, clientToday: string): Promise<DiaryDTO> {
  await requireSession(token, "ella");
  const today = effectiveToday(clientToday, serverToday());
  const [row, entries, items, letters] = await Promise.all([
    settingsRow(),
    db.from("diary_entries").select("*").order("entry_date"),
    db.from("diary_items").select("*").order("created_at"),
    db.from("diary_letters").select("*").order("created_at", { ascending: false }),
  ]);
  if (entries.error || items.error || letters.error) {
    dbFail(entries.error ?? items.error ?? letters.error);
  }
  const entryList: EntryDTO[] = (entries.data ?? []).map((e) => {
    const stickers = z.array(stickerSchema).safeParse(e.stickers);
    const photos = z.array(photoSchema).safeParse(e.photos);
    return {
      date: e.entry_date,
      content: e.content,
      mood: e.mood,
      paper: e.paper,
      font: e.font,
      stickers: stickers.success ? stickers.data : [],
      photos: photos.success ? photos.data : [],
    };
  });
  return {
    settings: toSettings(row),
    today,
    entries: entryList,
    items: (items.data ?? []).map(toItem),
    letters: (letters.data ?? []).map((l) => toLetter(l, today)),
  };
}

export async function saveEntry(token: string, entry: EntryInput) {
  await requireSession(token, "ella");
  const { error } = await db.from("diary_entries").upsert({
    entry_date: entry.date,
    content: entry.content,
    mood: entry.mood,
    paper: entry.paper,
    font: entry.font,
    stickers: entry.stickers as unknown as NonNullable<Json>,
    photos: entry.photos as unknown as NonNullable<Json>,
    updated_at: new Date().toISOString(),
  });
  if (error) dbFail(error);
  return { ok: true };
}

/** She owns every list except the love phrases, which are his. */
function canTouch(role: Role, kind: string): boolean {
  return role === "el" ? kind === "frase" : kind !== "frase";
}

export async function saveItem(token: string, item: ItemInput) {
  const role = await sessionRole(token);
  if (!canTouch(role, item.kind)) throw new Error("SESION");
  const values = {
    kind: item.kind,
    text: item.text,
    done: item.done,
    item_date: item.itemDate,
    data: item.data as unknown as NonNullable<Json>,
  };
  if (item.id) {
    const { error } = await db
      .from("diary_items")
      .update(values)
      .eq("id", item.id)
      .eq("kind", item.kind);
    if (error) dbFail(error);
    return { id: item.id };
  }
  const { data, error } = await db.from("diary_items").insert(values).select("id").single();
  if (error || !data) dbFail(error);
  return { id: data.id };
}

export async function deleteItem(token: string, id: string) {
  const role = await sessionRole(token);
  const { data } = await db.from("diary_items").select("kind, data").eq("id", id).maybeSingle();
  if (!data) return { ok: true };
  if (!canTouch(role, data.kind)) throw new Error("SESION");
  const parsed = itemDataSchema.safeParse({ ...EMPTY_ITEM_DATA, ...(data.data as object) });
  if (parsed.success && parsed.data.path) {
    await db.storage.from(BUCKET).remove([parsed.data.path]);
  }
  const { error } = await db.from("diary_items").delete().eq("id", id);
  if (error) dbFail(error);
  return { ok: true };
}

export async function saveSettings(
  token: string,
  input: { herName: string; hisName: string; startDate: string | null; theme: string },
) {
  await sessionRole(token);
  await updateSettings({
    her_name: input.herName.trim() || "mi princesa",
    his_name: input.hisName.trim() || "tu amor",
    start_date: input.startDate,
    theme: input.theme,
  });
  return { ok: true };
}

export async function changePin(
  token: string,
  input: { currentPin: string; newPin: string; question: string; answer: string },
): Promise<{ ok: boolean; error: string | null }> {
  await requireSession(token, "ella");
  const row = await settingsRow();
  if (
    !row.her_pin_hash ||
    !row.her_pin_salt ||
    (await hashSecret(input.currentPin, row.her_pin_salt)) !== row.her_pin_hash
  ) {
    return { ok: false, error: "Tu clave actual no coincide." };
  }
  const pinSalt = randomHex(16);
  const patch: Partial<SettingsRow> = {
    her_pin_hash: await hashSecret(input.newPin, pinSalt),
    her_pin_salt: pinSalt,
  };
  if (input.question.trim() && input.answer.trim()) {
    const answerSalt = randomHex(16);
    patch.secret_question = input.question.trim();
    patch.secret_answer_hash = await hashSecret(normalize(input.answer), answerSalt);
    patch.secret_answer_salt = answerSalt;
  }
  await updateSettings(patch);
  return { ok: true, error: null };
}

export async function openLetter(token: string, id: string, clientToday: string) {
  await requireSession(token, "ella");
  const today = effectiveToday(clientToday, serverToday());
  const { data } = await db
    .from("diary_letters")
    .select("kind, unlock_date, opened_at")
    .eq("id", id)
    .maybeSingle();
  if (!data || !isLetterUnlocked({ kind: data.kind, unlockDate: data.unlock_date }, today)) {
    throw new Error("Esta carta todavía no se puede abrir.");
  }
  if (!data.opened_at) {
    const { error } = await db
      .from("diary_letters")
      .update({ opened_at: new Date().toISOString() })
      .eq("id", id);
    if (error) dbFail(error);
  }
  return { ok: true };
}

// ---------- Fotos y voz ----------

export async function createUpload(token: string, ext: string) {
  const role = await sessionRole(token);
  const folder = role === "ella" ? "fotos" : "voz";
  const path = `${folder}/${randomHex(16)}.${ext}`;
  const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) dbFail(error);
  return { path, uploadToken: data.token };
}

export async function signUrls(token: string, paths: string[]): Promise<Record<string, string>> {
  const role = await sessionRole(token);
  const allowed = paths.filter((p) => (role === "el" ? p.startsWith("voz/") : true));
  if (allowed.length === 0) return {};
  const { data, error } = await db.storage.from(BUCKET).createSignedUrls(allowed, 3600);
  if (error || !data) dbFail(error);
  const result: Record<string, string> = {};
  for (const item of data) {
    if (item.path && item.signedUrl) result[item.path] = item.signedUrl;
  }
  return result;
}

// ---------- Buzón de quien regala ----------

export async function getCartero(token: string): Promise<CarteroDTO> {
  await requireSession(token, "el");
  const [row, letters, frases] = await Promise.all([
    settingsRow(),
    db.from("diary_letters").select("*").order("created_at", { ascending: false }),
    db.from("diary_items").select("*").eq("kind", "frase").order("created_at"),
  ]);
  if (letters.error || frases.error) dbFail(letters.error ?? frases.error);
  return {
    settings: toSettings(row),
    herReady: !!row.her_pin_hash,
    letters: (letters.data ?? []).map((l) => toLetter(l, null)),
    frases: (frases.data ?? []).map(toItem),
  };
}

export async function saveLetter(token: string, letter: LetterInput) {
  await requireSession(token, "el");
  const values = {
    kind: letter.kind,
    title: letter.title.trim(),
    body: letter.body,
    unlock_date: letter.kind === "fecha" ? letter.unlockDate : null,
    audio_path: letter.audioPath,
  };
  const { error } = letter.id
    ? await db.from("diary_letters").update(values).eq("id", letter.id)
    : await db.from("diary_letters").insert(values);
  if (error) dbFail(error);
  return { ok: true };
}

export async function deleteLetter(token: string, id: string) {
  await requireSession(token, "el");
  const { data } = await db.from("diary_letters").select("audio_path").eq("id", id).maybeSingle();
  if (data?.audio_path) await db.storage.from(BUCKET).remove([data.audio_path]);
  const { error } = await db.from("diary_letters").delete().eq("id", id);
  if (error) dbFail(error);
  return { ok: true };
}

export async function resetHerPin(token: string) {
  await requireSession(token, "el");
  await updateSettings({
    her_pin_hash: null,
    her_pin_salt: null,
    secret_question: null,
    secret_answer_hash: null,
    secret_answer_salt: null,
    failed_attempts: 0,
    locked_until: null,
  });
  await db.from("diary_sessions").delete().eq("role", "ella");
  return { ok: true };
}
