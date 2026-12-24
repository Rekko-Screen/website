import { defineConfig, loadEnv } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    base: env.VITE_BASE || "/",
    plugins: [solid()],
    build: {
      target: "es2022",
      chunkSizeWarningLimit: 900,
    },
  };
});
