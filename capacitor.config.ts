import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.lovable.diario",
  appName: "Mi diario secreto",
  webDir: "public",
  server: {
    url: "https://nuestro-diario-de-amor.lovable.app",
    cleartext: false,
  },
  android: {
    backgroundColor: "#ffe1ec",
  },
};

export default config;
