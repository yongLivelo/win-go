import path from "path";
import react from "@vitejs/plugin-react-swc";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // The player page is served under its secret code, so paths are relative.
  base: "./",
  build: {
    // server/server.ts reads it to know which files players may load.
    manifest: true,
    // The security headers do not allow files inlined as data: addresses.
    assetsInlineLimit: 0,
    rollupOptions: {
      input: {
        index: path.resolve(__dirname, "index.html"),
        player: path.resolve(__dirname, "player.html"),
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
