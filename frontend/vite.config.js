import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
    plugins: [
        react(),
        tailwindcss(),
        VitePWA({
            registerType: 'autoUpdate',
            manifest: {
                name: 'QuickGas - LPG Delivery',
                short_name: 'QuickGas',
                description: 'Fast LPG Gas Cylinder Delivery at Your Doorstep',
                theme_color: '#ea580c',
                background_color: '#ffffff',
                display: 'standalone',
                icons: [
                    {
                        src: '/vite.svg',
                        sizes: '192x192',
                        type: 'image/svg+xml',
                    },
                ],
            },
        }),
    ],
});