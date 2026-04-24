import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        react({
            // Removed the buggy 'babel' section.
            // Optimization is now handled by 'esbuild' below.
        }),
    ],
    assetsInclude: ['**/*.geojson'],
    server: {
        proxy: {
            '/api': {
                target: 'http://localhost:80', // Ensure this matches your Backend URL
                changeOrigin: true,
                secure: false,
                followRedirects: true,
            },
            '/grafana': {
                target: 'http://localhost:80',
                changeOrigin: true,
                secure: false,
                followRedirects: true,
            },
        },
    },
    build: {
        target: 'es2015',
        cssCodeSplit: true,
        assetsInlineLimit: 4096,
        chunkSizeWarningLimit: 500,
        reportCompressedSize: true,
        sourcemap: false,
        rollupOptions: {
            output: {
                entryFileNames: 'assets/[name].[hash].js',
                chunkFileNames: 'assets/[name].[hash].js',
                assetFileNames: 'assets/[name].[hash].[ext]',
                manualChunks: {
                    'vendor-react': ['react', 'react-dom', 'react-router-dom'],
                    'vendor-mui': ['@mui/material', '@mui/icons-material'],
                    'vendor-mui-datepickers': ['@mui/x-date-pickers'],
                    'vendor-recharts': ['recharts'],
                    'vendor-leaflet': ['leaflet', 'react-leaflet'],
                    'vendor-dayjs': ['dayjs'],
                    // "vendor-lucide": ["lucide-react"], // Uncomment only if you are using the full library
                },
            },
        },
    },
    optimizeDeps: {
        include: [
            'react',
            'react-dom',
            'react-router-dom',
            '@mui/material',
            '@mui/icons-material',
            'recharts',
            'dayjs',
            'lucide-react',
        ],
        esbuildOptions: {
            target: 'esnext',
        },
    },
    esbuild: {
        // This efficiently drops console logs in production
        drop:
            process.env.NODE_ENV === 'production'
                ? ['console', 'debugger']
                : [],
    },
});
