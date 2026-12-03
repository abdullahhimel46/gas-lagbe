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
                name: 'গ্যাস লাগবে',
                short_name: 'গ্যাস লাগবে',
                description: 'আপনার দোরগোড়ায় দ্রুত এলপিজি গ্যাস সিলিন্ডার ডেলিভারি',
                theme_color: '#ea580c',
                background_color: '#ffffff',
                display: 'standalone',
                icons: [
                    {
                        src: '/logo_whiteBG.jpg',
                        sizes: '512x512',
                        type: 'image/jpeg',
                        purpose: 'any maskable',
                    },
                    {
                        src: '/icon.svg',
                        sizes: 'any',
                        type: 'image/svg+xml',
                    },
                ],
            },
        }),
    ],
});
