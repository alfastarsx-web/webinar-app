import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

// ai.myteacher.uz admin bilan bir xil: @ -> src. Backend /api va /socket.io proxy.
export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, 'src'),
        },
    },
    server: {
        proxy: {
            '/api': {target: 'http://localhost:4100', changeOrigin: true},
            '/socket.io': {target: 'http://localhost:4100', ws: true, changeOrigin: true},
        },
    },
})
