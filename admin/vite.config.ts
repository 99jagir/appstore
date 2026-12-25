import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

const appRoot = fileURLToPath(new URL(".", import.meta.url));
const workspaceRoot = fileURLToPath(new URL("..", import.meta.url));

export default defineConfig({
  root: appRoot,
  plugins: [react(), tailwindcss()],
  resolve: {
    dedupe: ["firebase"],
  },
  server: {
    port: 4174,
    fs: { allow: [workspaceRoot] },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
