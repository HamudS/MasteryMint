import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import { resolve } from "node:path"

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
    },
  },
  build: {
    // Optimize build output
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // Remove console.log in production
        drop_debugger: true
      }
    },
    rollupOptions: {
      output: {
        manualChunks: {
          // Split vendor code into separate chunks
          'react-vendor': ['react', 'react-dom'],
          'supabase-vendor': ['@supabase/supabase-js'],
          'ui-vendor': ['@subframe/core', 'lucide-react'],
          'mermaid-vendor': ['mermaid']
        }
      }
    },
    // Improve chunk loading
    chunkSizeWarningLimit: 1000,
    // Generate source maps for debugging
    sourcemap: true
  },
  // Optimize dev server
  server: {
    hmr: {
      overlay: true
    },
    // Optimize memory usage
    fs: {
      strict: true
    }
  },
  // Optimize dependency pre-bundling
  optimizeDeps: {
    include: [
      'react', 
      'react-dom', 
      '@supabase/supabase-js', 
      '@subframe/core', 
      'lucide-react', 
      'mermaid'
    ]
  }
})