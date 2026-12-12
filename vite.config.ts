import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    proxy: { "/api": "http://127.0.0.1:4317", "/join.txt": "http://127.0.0.1:4317" },
  },
  build: { target: "es2022", assetsInlineLimit: 0 },
});
