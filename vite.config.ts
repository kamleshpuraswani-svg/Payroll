import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    server: {
      port: 3000,
      host: true,
    },
    plugins: [react()],
    build: {
      rollupOptions: {
        // insights.html is a separate page (own styles), shown inside the app's Insights screen
        input: {
          main: path.resolve(__dirname, 'index.html'),
          insights: path.resolve(__dirname, 'insights.html'),
        },
      },
    },
    define: {
      'process.env.VITE_GEMINI_API_KEY': JSON.stringify(env.VITE_GEMINI_API_KEY),
      'process.env.GEMINI_API_KEY': JSON.stringify(env.VITE_GEMINI_API_KEY)
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      }
    }
  };
});
