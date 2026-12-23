import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import * as S from "./diary.server";
import {
  dateSchema,
  entrySchema,
  itemSchema,
  letterSchema,
  secretSchema,
  tokenSchema,
} from "./diary-schemas";

const authed = z.object({ token: tokenSchema });

export const getStatus = createServerFn({ method: "GET" }).handler(async () => S.status());

export const setupOwner = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        password: z.string().min(6).max(100),
        hisName: z.string().max(60),
        herName: z.string().max(60),
        startDate: dateSchema.nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => S.setupOwner(data));

export const setupHer = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        pin: secretSchema,
        question: z.string().min(3).max(200),
        answer: z.string().min(1).max(200),
      })
      .parse(d),
  )
  .handler(async ({ data }) => S.setupHer(data));

export const login = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ role: z.enum(["ella", "el"]), secret: z.string().min(1).max(100) }).parse(d),
  )
  .handler(async ({ data }) => S.login(data));

export const recoverPin = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ answer: z.string().min(1).max(200), newPin: secretSchema }).parse(d),
  )
  .handler(async ({ data }) => S.recoverPin(data));

export const getDiary = createServerFn({ method: "POST" })
  .inputValidator((d) => authed.extend({ today: dateSchema }).parse(d))
  .handler(async ({ data }) => S.getDiary(data.token, data.today));

export const saveEntry = createServerFn({ method: "POST" })
  .inputValidator((d) => authed.extend({ entry: entrySchema }).parse(d))
  .handler(async ({ data }) => S.saveEntry(data.token, data.entry));

export const saveItem = createServerFn({ method: "POST" })
  .inputValidator((d) => authed.extend({ item: itemSchema }).parse(d))
  .handler(async ({ data }) => S.saveItem(data.token, data.item));

export const deleteItem = createServerFn({ method: "POST" })
  .inputValidator((d) => authed.extend({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => S.deleteItem(data.token, data.id));

export const saveSettings = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    authed
      .extend({
        herName: z.string().max(60),
        hisName: z.string().max(60),
        startDate: dateSchema.nullable(),
        theme: z.enum(["rosa", "lila", "fresa", "princesa"]),
      })
      .parse(d),
  )
  .handler(async ({ data }) => S.saveSettings(data.token, data));

export const changePin = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    authed
      .extend({
        currentPin: z.string().min(1).max(100),
        newPin: secretSchema,
        question: z.string().max(200),
        answer: z.string().max(200),
      })
      .parse(d),
  )
  .handler(async ({ data }) => S.changePin(data.token, data));

export const openLetter = createServerFn({ method: "POST" })
  .inputValidator((d) => authed.extend({ id: z.string().uuid(), today: dateSchema }).parse(d))
  .handler(async ({ data }) => S.openLetter(data.token, data.id, data.today));

export const createUpload = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    authed.extend({ ext: z.enum(["jpg", "png", "webp", "webm", "mp4", "ogg", "mp3", "m4a", "wav"]) }).parse(d),
  )
  .handler(async ({ data }) => S.createUpload(data.token, data.ext));

export const signUrls = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    authed
      .extend({ paths: z.array(z.string().regex(/^(fotos|voz)\/[\w.-]+$/)).max(200) })
      .parse(d),
  )
  .handler(async ({ data }) => S.signUrls(data.token, data.paths));

export const getCartero = createServerFn({ method: "POST" })
  .inputValidator((d) => authed.parse(d))
  .handler(async ({ data }) => S.getCartero(data.token));

export const saveLetter = createServerFn({ method: "POST" })
  .inputValidator((d) => authed.extend({ letter: letterSchema }).parse(d))
  .handler(async ({ data }) => S.saveLetter(data.token, data.letter));

export const deleteLetter = createServerFn({ method: "POST" })
  .inputValidator((d) => authed.extend({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => S.deleteLetter(data.token, data.id));

export const resetHerPin = createServerFn({ method: "POST" })
  .inputValidator((d) => authed.parse(d))
  .handler(async ({ data }) => S.resetHerPin(data.token));
