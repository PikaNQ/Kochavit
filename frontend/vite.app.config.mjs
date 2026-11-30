import { defineConfig } from 'vite';
export default defineConfig({
  publicDir: false,
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    outDir: '../public',
    emptyOutDir: false,
    lib: { entry: 'src/screens.tsx', name: 'KochavitUI', formats: ['iife'], fileName: () => 'screens.js' }
  }
});
