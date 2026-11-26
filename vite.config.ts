import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { createRequire } from 'node:module';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, searchForWorkspaceRoot } from 'vite';

const projectRoot = dirname(fileURLToPath(import.meta.url));
const builtLibrary = dirname(createRequire(import.meta.url).resolve('stylist-svelte'));

export default defineConfig({
	plugins: [sveltekit()],
	resolve: {
		// Keep a single Svelte runtime across the app and installed components.
		dedupe: ['svelte', '@sveltejs/kit', 'marked', 'maplibre-gl']
	},
	server: {
		port: 5176,
		strictPort: true,
		fs: {
			allow: [searchForWorkspaceRoot(projectRoot), builtLibrary],
			deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.bot-history/**']
		}
	}
});
