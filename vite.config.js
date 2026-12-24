import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Without these the site builds but nobody can sign in, so stop the build and
// keep the current version live. VITE_BACKEND_URL has a default, and
// VITE_SENTRY_DSN only turns on error reports.
const REQUIRED = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_KEY']

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    const env = loadEnv(mode, import.meta.dirname)
    const missing = REQUIRED.filter(name => !env[name])
    if (missing.length) throw new Error(`Missing build settings: ${missing.join(', ')}`)
  }
  return {
    plugins: [react({ jsxRuntime: 'automatic' })],
    build: {
      rollupOptions: {
        output: {
          entryFileNames: `assets/[name].[hash].js`,
          chunkFileNames: `assets/[name].[hash].js`,
          assetFileNames: `assets/[name].[hash][extname]`
        }
      }
    }
  }
})
