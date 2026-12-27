import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
const single = !!process.env.SINGLE;
export default defineConfig({ base: './', plugins: single ? [viteSingleFile()] : [], build: { target: 'es2022', assetsInlineLimit: single ? 1e8 : 4096, chunkSizeWarningLimit: 4000 } });
