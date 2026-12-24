import { useSyncExternalStore } from "react";

// Chrome and Android offer the install dialog through this event; iPhone never fires it.
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type InstallState = "disponible" | "manual" | "instalado";
export type Phone = "iphone" | "android" | "otro";

let prompt: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    prompt = event as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    prompt = null;
    installed = true;
    notify();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function snapshot(): InstallState {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (installed || standalone) return "instalado";
  return prompt ? "disponible" : "manual";
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(subscribe, snapshot, () => "manual");
}

/** Shows the phone's own install dialog; false when she said no or it is not offered. */
export async function askToInstall(): Promise<boolean> {
  const event = prompt;
  if (!event) return false;
  await event.prompt();
  const choice = await event.userChoice;
  prompt = null;
  notify();
  return choice.outcome === "accepted";
}

export function detectPhone(userAgent: string): Phone {
  if (/iphone|ipad|ipod/i.test(userAgent)) return "iphone";
  if (/android/i.test(userAgent)) return "android";
  return "otro";
}
