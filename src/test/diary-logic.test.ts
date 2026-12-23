import { describe, expect, it } from "vitest";
import { daysTogether, effectiveToday, isLetterUnlocked } from "@/lib/diary-logic";

describe("cartas con fecha", () => {
  const carta = { kind: "fecha", unlockDate: "2027-02-14" };
  it("sigue cerrada antes de su día", () => {
    expect(isLetterUnlocked(carta, "2027-02-13")).toBe(false);
  });
  it("se abre en su día y después", () => {
    expect(isLetterUnlocked(carta, "2027-02-14")).toBe(true);
    expect(isLetterUnlocked(carta, "2027-03-01")).toBe(true);
  });
  it("las cartas 'ábrelo cuando' siempre se pueden abrir", () => {
    expect(isLetterUnlocked({ kind: "cuando", unlockDate: null }, "2026-01-01")).toBe(true);
  });
});

describe("fecha de hoy", () => {
  it("acepta la fecha del teléfono si difiere un día como mucho", () => {
    expect(effectiveToday("2026-12-24", "2026-12-23")).toBe("2026-12-24");
  });
  it("ignora una fecha adelantada para abrir cartas antes", () => {
    expect(effectiveToday("2027-02-14", "2026-12-23")).toBe("2026-12-23");
  });
});

describe("contador de días juntos", () => {
  it("no cuenta hasta tener fecha", () => {
    expect(daysTogether(null, "2026-12-23")).toBeNull();
  });
  it("el primer día es el día 1", () => {
    expect(daysTogether("2026-12-23", "2026-12-23")).toBe(1);
    expect(daysTogether("2026-01-01", "2026-12-23")).toBe(357);
  });
});
