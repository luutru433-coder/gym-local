import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath } from "node:url";

const fromRoot = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig(({ mode }) => ({
  root: "apps/web",
  publicDir: "../../public",
  base: mode === "production" ? "./" : "/",
  resolve: {
    alias: {
      "@gym/contracts": fromRoot("./packages/contracts/src/index.ts"),
      "@gym/catalog/custom": fromRoot("./packages/catalog/src/custom-exercise.ts"),
      "@gym/catalog/technique": fromRoot("./packages/catalog/src/technique/index.ts"),
      "@gym/catalog": fromRoot("./packages/catalog/src/index.ts"),
      "@gym/workouts/autoregulation-plan": fromRoot("./packages/workouts/src/autoregulation-plan.ts"),
      "@gym/workouts/autoregulation-week": fromRoot("./packages/workouts/src/autoregulation-week.ts"),
      "@gym/workouts/autoregulation": fromRoot("./packages/workouts/src/autoregulation.ts"),
      "@gym/workouts/plan": fromRoot("./packages/workouts/src/adaptive-plan.ts"),
      "@gym/workouts/superset": fromRoot("./packages/workouts/src/superset.ts"),
      "@gym/workouts/set-timer": fromRoot("./packages/workouts/src/set-timer.ts"),
      "@gym/workouts": fromRoot("./packages/workouts/src/index.ts"),
      "@gym/nutrition/trends": fromRoot("./packages/nutrition/src/trends.ts"),
      "@gym/nutrition/food-search": fromRoot("./packages/nutrition/src/food-search.ts"),
      "@gym/nutrition": fromRoot("./packages/nutrition/src/index.ts"),
      "@gym/progress": fromRoot("./packages/progress/src/index.ts"),
      "@gym/storage/device": fromRoot("./packages/storage/src/device-preferences.ts"),
      "@gym/storage/routine-import": fromRoot("./packages/storage/src/routine-import.ts"),
      "@gym/storage/custom-exercises": fromRoot("./packages/storage/src/custom-exercises.ts"),
      "@gym/storage/exercise-images": fromRoot("./packages/storage/src/exercise-images.ts"),
      "@gym/storage/history": fromRoot("./packages/storage/src/history-edit.ts"),
      "@gym/storage": fromRoot("./packages/storage/src/index.ts"),
      "@gym/backup": fromRoot("./packages/backup/src/index.ts"),
      "@gym/media/online-gifs": fromRoot("./packages/media/src/providers/exercisedb-free.ts"),
      "@gym/media/exercise-pack": fromRoot("./packages/media/src/exercise-pack.ts"),
      "@gym/media": fromRoot("./packages/media/src/index.ts"),
      "@gym/ui": fromRoot("./packages/ui/src/index.tsx")
    }
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      injectRegister: "script-defer",
      manifest: {
        id: "./",
        name: "Gym Local",
        short_name: "Gym Local",
        lang: "vi",
        description: "Theo dõi tập luyện và dinh dưỡng, dữ liệu nằm trên thiết bị của bạn.",
        theme_color: "#0b0b0c",
        background_color: "#0b0b0c",
        display: "standalone",
        orientation: "portrait-primary",
        start_url: "./",
        scope: "./",
        icons: [
          { src: "favicon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
          { src: "icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
        ],
        screenshots: [
          { src: "og-gym-local.png", sizes: "1200x675", type: "image/png", form_factor: "wide", label: "Gym Local" }
        ]
      },
      workbox: {
        navigateFallback: "index.html",
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}", "barcodes-vietnam.json"],
        globIgnores: ["og-gym-local.png", "**/*.map"],
        maximumFileSizeToCacheInBytes: 2 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/world\.openfoodfacts\.org\//,
            handler: "NetworkFirst",
            options: {
              cacheName: "food-lookups",
              expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 * 30 },
              networkTimeoutSeconds: 4
            }
          },
          {
            // GIFs the owner downloaded on this device (ADR 0021). The cache name matches EXERCISEDB_GIF_CACHE.
            // The worker only reads this cache: the app saves a GIF itself after checking it, so picker
            // previews and error answers are never kept.
            urlPattern: /^https:\/\/static\.exercisedb\.dev\/media\//,
            handler: "CacheFirst",
            options: { cacheName: "exercisedb-gifs", plugins: [{ cacheWillUpdate: async () => null }] }
          }
        ]
      },
      devOptions: { enabled: true }
    })
  ],
  build: {
    outDir: "../../dist",
    emptyOutDir: true,
    manifest: true,
    sourcemap: false,
    // ZXing is a separately loaded, self-contained camera dependency. Keep the
    // warning ceiling aligned with the enforced report budget below rather than
    // hiding accidental growth in application or route chunks.
    chunkSizeWarningLimit: 500,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "vendor-react", test: /node_modules[\\/](?:react|react-dom|react-router|react-router-dom|scheduler)[\\/]/, priority: 100 },
            { name: "vendor-charts", test: /node_modules[\\/](?:recharts|d3-[^\\/]+|victory-vendor)[\\/]/, priority: 90 },
            { name: "vendor-barcode", test: /node_modules[\\/]@zxing[\\/]/, priority: 80 },
            { name: "vendor-state", test: /node_modules[\\/](?:dexie|zustand)[\\/]/, priority: 70 },
            { name: "vendor-backup", test: /node_modules[\\/](?:jszip|@noble[\\/]hashes)[\\/]/, priority: 60 },
            { name: "vendor-icons", test: /node_modules[\\/]lucide-react[\\/]/, priority: 50 },
            { name: "exercise-guide-metadata", test: /exercise-(?:video-guides|animations)\.json$/, priority: 55 },
            { name: "exercise-reference-metadata", test: /exercise-reference-photos\.json$/, priority: 55 },
            { name: "vendor-validation", test: /node_modules[\\/]zod[\\/]/, priority: 40 }
          ]
        }
      }
    }
  },
  test: {
    environment: "jsdom",
    setupFiles: [fromRoot("./tests/setup.ts")],
    include: ["src/**/*.test.{ts,tsx}", "../../packages/**/*.test.{ts,tsx}"]
  }
}));
