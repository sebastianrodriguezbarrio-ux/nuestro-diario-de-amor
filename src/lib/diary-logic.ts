// Client-safe types, constants and rules for the diary.

export type Role = "ella" | "el";
export type StickerKind = "emoji" | "washi";
export interface Sticker {
  id: string;
  kind: StickerKind;
  value: string;
  x: number;
  y: number;
  rot: number;
  size: number;
}
export interface Photo {
  path: string;
  caption: string;
  frame: string;
}
export interface EntryDTO {
  date: string;
  content: string;
  mood: string | null;
  paper: string;
  font: string;
  stickers: Sticker[];
  photos: Photo[];
}
export type ItemKind = "sueno" | "deseo" | "gratitud" | "meta" | "recuerdo" | "frase";
export interface ItemData {
  cosas: string[];
  estrellas: string[];
  path: string | null;
}
export interface ItemDTO {
  id: string;
  kind: ItemKind;
  text: string;
  done: boolean;
  itemDate: string | null;
  data: ItemData;
  createdAt: string;
}
export type LetterKind = "fecha" | "cuando" | "ahora";
export interface LetterDTO {
  id: string;
  kind: LetterKind;
  title: string;
  body: string;
  unlockDate: string | null;
  audioPath: string | null;
  openedAt: string | null;
  locked: boolean;
  createdAt: string;
}
export interface SettingsDTO {
  herName: string;
  hisName: string;
  startDate: string | null;
  theme: string;
  secretQuestion: string | null;
}
export interface DiaryDTO {
  settings: SettingsDTO;
  today: string;
  entries: EntryDTO[];
  items: ItemDTO[];
  letters: LetterDTO[];
}
export interface CarteroDTO {
  settings: SettingsDTO;
  herReady: boolean;
  letters: LetterDTO[];
  frases: ItemDTO[];
}
export type AuthResult = { ok: true; token: string; role: Role } | { ok: false; error: string };

export const CUENTOS_URL = "https://cuentos-rosa-encantados.lovable.app";

export const MOODS = [
  { id: "feliz", emoji: "😊", label: "Feliz" },
  { id: "enamorada", emoji: "🥰", label: "Enamorada" },
  { id: "tranquila", emoji: "😌", label: "Tranquila" },
  { id: "cansada", emoji: "😴", label: "Cansada" },
  { id: "triste", emoji: "😢", label: "Triste" },
  { id: "enojada", emoji: "😠", label: "Enojada" },
] as const;

export const THEMES = [
  { id: "rosa", label: "Rosado pastel" },
  { id: "lila", label: "Lila" },
  { id: "fresa", label: "Fresa con crema" },
  { id: "princesa", label: "Princesa con dorado" },
] as const;

export const PAPERS = [
  { id: "rosa", label: "Rosado" },
  { id: "corazones", label: "Corazones" },
  { id: "estrellas", label: "Estrellas" },
  { id: "flores", label: "Flores" },
] as const;

export const FONTS = [
  { id: "caveat", label: "Manuscrita", className: "font-hand text-2xl" },
  { id: "dancing", label: "Elegante", className: "font-script text-2xl" },
  { id: "pacifico", label: "Coqueta", className: "font-display text-lg" },
  { id: "nunito", label: "Clarita", className: "font-sans text-base" },
] as const;

export const FRAMES = ["polaroid", "rosa", "dorado"] as const;

export const STICKERS = [
  "💗", "💖", "💕", "🐱", "😺", "🌸", "🌷", "👑", "⭐", "🌟", "☁️", "🐰",
  "🎀", "🦋", "🍓", "✨", "🧸", "🌈", "💌", "🍰", "🌙", "🍒", "🐾", "💐",
] as const;

export const WASHI = ["rayas", "lunares", "dorado"] as const;

export const OPEN_WHEN = ["estés triste", "me extrañes", "no puedas dormir", "necesites un abrazo"] as const;
export const SPECIAL_DATES = ["Para tu cumpleaños", "Para nuestro aniversario", "Para San Valentín"] as const;

const GREETINGS = [
  "Hola, {n} 💗",
  "Bienvenida, {n} 🌸",
  "Qué lindo verte, {n} ✨",
  "Te estaba esperando, {n} 💕",
  "Aquí está tu rinconcito, {n} 🎀",
  "Hoy brillas más que ayer, {n} 👑",
];

const PHRASES = [
  "Eres lo más bonito que me ha pasado.",
  "Contigo, hasta los lunes se sienten domingo.",
  "Mi lugar favorito es a tu lado.",
  "Gracias por existir y por elegirme.",
  "Tu sonrisa me arregla cualquier día.",
  "Te quiero más que ayer y menos que mañana.",
  "Eres mi persona favorita en todo el mundo.",
  "Pienso en ti más veces de las que te imaginas.",
  "Contigo aprendí que el amor también es calma.",
  "Si pudiera elegir otra vez, te elegiría a ti.",
  "Tu risa es mi canción preferida.",
  "Me haces querer ser mejor cada día.",
  "Eres mi casualidad más bonita.",
  "Todo es más lindo cuando lo comparto contigo.",
  "Tus abrazos son mi hogar.",
  "Estoy orgulloso de ti, siempre.",
  "No hay distancia que le gane a lo que siento por ti.",
  "Eres mi sueño cumplido.",
  "Me encantas tal y como eres.",
  "Gracias por cuidarme con tanto cariño.",
  "Tu voz es lo primero que quiero escuchar cada día.",
  "Eres arte, y yo tengo la suerte de mirarte.",
  "Contigo quiero todos los después.",
  "Me gusta quien soy cuando estoy contigo.",
  "Hoy también te elijo.",
  "Eres mi princesa y mi mejor amiga.",
  "No necesito un motivo para quererte, pero tengo mil.",
  "Que nunca se te olvide lo mucho que vales.",
  "Tu felicidad es mi plan favorito.",
  "Eres el mejor capítulo de mi historia.",
  "Te amo, hoy y siempre.",
];

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

export function dayNumber(iso: string): number {
  return Math.round(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);
}

export function addDays(iso: string, days: number): string {
  return new Date((dayNumber(iso) + days) * 86_400_000).toISOString().slice(0, 10);
}

/** Today on the visitor's own calendar. Browser only. */
export function localToday(): string {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

/** The visitor's date is trusted only within one day of the server's, so letters cannot be opened early. */
export function effectiveToday(clientToday: string, serverToday: string): string {
  if (!isIsoDate(clientToday)) return serverToday;
  return Math.abs(dayNumber(clientToday) - dayNumber(serverToday)) <= 1 ? clientToday : serverToday;
}

/** Date letters stay sealed until their day; the other kinds can always be opened. */
export function isLetterUnlocked(
  letter: { kind: string; unlockDate: string | null },
  today: string,
): boolean {
  if (letter.kind !== "fecha" || !letter.unlockDate) return true;
  return dayNumber(today) >= dayNumber(letter.unlockDate);
}

/** Days together, counting the first day as day 1. Null until a start date is set. */
export function daysTogether(startDate: string | null, today: string): number | null {
  if (!startDate || !isIsoDate(startDate)) return null;
  const diff = dayNumber(today) - dayNumber(startDate);
  return diff < 0 ? 0 : diff + 1;
}

export function phraseOfDay(today: string, extra: string[] = []): string {
  const all = [...extra.filter((p) => p.trim() !== ""), ...PHRASES];
  return all[dayNumber(today) % all.length] ?? PHRASES[0] ?? "";
}

export function greetingFor(name: string, seed: number): string {
  const template = GREETINGS[Math.floor(seed * GREETINGS.length) % GREETINGS.length] ?? "Hola, {n} 💗";
  return template.replace("{n}", name.trim() || "mi princesa");
}

export function formatFecha(iso: string, style: "larga" | "corta" = "larga"): string {
  const date = new Date(`${iso}T00:00:00Z`);
  return new Intl.DateTimeFormat("es", {
    timeZone: "UTC",
    day: "numeric",
    month: style === "larga" ? "long" : "short",
    year: "numeric",
    ...(style === "larga" ? { weekday: "long" as const } : {}),
  }).format(date);
}

export function blankEntry(date: string): EntryDTO {
  return { date, content: "", mood: null, paper: "rosa", font: "caveat", stickers: [], photos: [] };
}

export const EMPTY_ITEM_DATA: ItemData = { cosas: [], estrellas: [], path: null };
