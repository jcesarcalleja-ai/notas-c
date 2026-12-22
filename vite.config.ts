/// <reference types="vitest/config" />
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
].join('; ');

/** Adds the CSP (the dev server needs inline code) and writes the versioned service worker. */
function publicacion(): Plugin {
  let salida = 'dist';
  return {
    name: 'notas-c-publicacion',
    apply: 'build',
    configResolved(c) {
      salida = join(c.root, c.build.outDir);
    },
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
    closeBundle() {
      const ficheros = readdirSync(salida, { recursive: true, withFileTypes: true })
        .filter((e) => e.isFile() && e.name !== 'sw.js' && !e.name.endsWith('.txt'))
        .map((e) => relative(salida, join(e.parentPath, e.name)).replaceAll('\\', '/'))
        .sort();
      const plantilla = readFileSync('src/sw.js', 'utf8');
      const huella = createHash('sha256').update(plantilla);
      for (const f of ficheros) huella.update(f).update(readFileSync(join(salida, f)));
      const lista = ficheros.map((f) => (f === 'index.html' ? './' : f));
      writeFileSync(
        join(salida, 'sw.js'),
        plantilla.replace('__VERSION__', huella.digest('hex').slice(0, 12)).replace('__FICHEROS__', JSON.stringify(lista)),
      );
    },
  };
}

export default defineConfig({
  base: '/notas-c/',
  plugins: [react(), publicacion()],
  build: { target: ['es2022', 'safari16.4'], modulePreload: { polyfill: false }, assetsInlineLimit: 0 },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 30_000 },
});
