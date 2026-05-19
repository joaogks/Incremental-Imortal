import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
    root: path.join(__dirname, 'src/renderer'),
    base: './',
    publicDir: path.join(__dirname, 'src/assets'),
    build: {
        outDir: path.join(__dirname, 'dist'),
        emptyOutDir: true
    },
    server: {
        fs: {
            allow: [path.join(__dirname)]
        }
    }
});
