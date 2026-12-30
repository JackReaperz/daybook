import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-data': ['dexie', 'valibot', 'fuse.js', 'papaparse', 'libphonenumber-js'],
          'vendor-charts': ['chart.js'],
          'vendor-ui': ['lucide', 'motion', 'canvas-confetti'],
        },
      },
    },
  },
});
