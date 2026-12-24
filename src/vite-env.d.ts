/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_SITE_URL: string;
  readonly VITE_REPO: string;
  readonly VITE_CHANNEL: "stable" | "beta";
  readonly VITE_HASH?: string;
}
