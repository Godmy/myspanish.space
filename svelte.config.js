import adapter from "@sveltejs/adapter-cloudflare";
import adapterNode from "@sveltejs/adapter-node";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import { dirname } from "node:path";
import { createRequire } from "node:module";

const stylistLib = dirname(
  createRequire(import.meta.url).resolve("stylist-svelte"),
);
const cloudflareAdapter = adapter({
  config:
    process.env.SCHOOL_TARGET === "cloudflare-preview"
      ? "wrangler.build-preview.jsonc"
      : undefined,
  routes: { include: ["/*"], exclude: ["<all>"] },
});
// Local school storage runs on Node. Avoid starting an unrelated workerd proxy
// (and locking the Cloudflare build directory) during Vite dev / browser tests.
cloudflareAdapter.emulate = () => ({});

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    typescript: {
      config(tsconfig) {
        const svelteDir = dirname(
          createRequire(import.meta.url).resolve("svelte/package.json"),
        );
        tsconfig.compilerOptions.paths = {
          ...tsconfig.compilerOptions.paths,
          svelte: [svelteDir],
          "svelte/*": [svelteDir + "/*"],
        };
      },
    },
    outDir: process.env.SCHOOL_KIT_DIR || ".svelte-kit-school",
    adapter:
      process.env.SCHOOL_TARGET === "node"
        ? adapterNode({ out: "build-node" })
        : cloudflareAdapter,
    alias: {
      $stylist: stylistLib,
    },
  },
};

export default config;
