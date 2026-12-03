// PROTOTYPE (throwaway): standalone page, no Convex, no backend. Does not touch the app's own configs.
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ root: resolve(__dirname), plugins: [react()], server: { port: 5199, strictPort: true } });
