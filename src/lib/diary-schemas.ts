import { z } from "zod";

export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const tokenSchema = z.string().min(20).max(200);
export const secretSchema = z.string().min(4).max(100);

export const stickerSchema = z.object({
  id: z.string().min(1).max(60),
  kind: z.enum(["emoji", "washi"]),
  value: z.string().min(1).max(20),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  rot: z.number().min(-360).max(360),
  size: z.number().min(16).max(160),
});

export const photoSchema = z.object({
  path: z.string().regex(/^fotos\/[\w.-]+$/),
  caption: z.string().max(120),
  frame: z.string().max(20),
});

export const entrySchema = z.object({
  date: dateSchema,
  content: z.string().max(20000),
  mood: z.string().max(20).nullable(),
  paper: z.string().max(20),
  font: z.string().max(20),
  stickers: z.array(stickerSchema).max(80),
  photos: z.array(photoSchema).max(12),
});

export const itemKindSchema = z.enum(["sueno", "deseo", "gratitud", "meta", "recuerdo", "frase"]);

export const itemDataSchema = z.object({
  cosas: z.array(z.string().max(300)).max(3),
  estrellas: z.array(dateSchema).max(4000),
  path: z.string().regex(/^fotos\/[\w.-]+$/).nullable(),
});

export const itemSchema = z.object({
  id: z.string().uuid().nullable(),
  kind: itemKindSchema,
  text: z.string().max(500),
  done: z.boolean(),
  itemDate: dateSchema.nullable(),
  data: itemDataSchema,
});

export const letterSchema = z.object({
  id: z.string().uuid().nullable(),
  kind: z.enum(["fecha", "cuando", "ahora"]),
  title: z.string().min(1).max(120),
  body: z.string().max(10000),
  unlockDate: dateSchema.nullable(),
  audioPath: z.string().regex(/^voz\/[\w.-]+$/).nullable(),
});

export type EntryInput = z.infer<typeof entrySchema>;
export type ItemInput = z.infer<typeof itemSchema>;
export type LetterInput = z.infer<typeof letterSchema>;
