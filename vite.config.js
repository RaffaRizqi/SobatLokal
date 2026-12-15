import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.jsx'],
            refresh: true,
        }),
        react(),
        tailwindcss(),
    ],
    build: {
        rollupOptions: {
            output: {
                manualChunks(id) {
                    if (
                        /[\\/]node_modules[\\/](react|react-dom|scheduler|@inertiajs[\\/]react)[\\/]/.test(
                            id,
                        )
                    ) {
                        return 'react';
                    }
                    if (/[\\/]node_modules[\\/]lucide-react[\\/]/.test(id)) {
                        return 'icons';
                    }
                },
            },
        },
    },
    server: {
        watch: {
            ignored: ['**/storage/framework/views/**'],
        },
    },
});
