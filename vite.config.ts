import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// The home-screen web app keeps the whole site on the iPad (public/sw.js). After a build,
// write into the built sw.js the list of the site's files, each with the SHA-256 of its
// content: the list changes with any file, which is what tells an installed app to update.
function filesKeptOnTheDevice(): Plugin {
  let out = 'dist';
  const within = (folder: string): string[] =>
    readdirSync(folder, { withFileTypes: true }).flatMap(entry =>
      entry.isDirectory() ? within(join(folder, entry.name)) : [join(folder, entry.name)],
    );
  return {
    name: 'milo-files-kept-on-the-device',
    apply: 'build',
    configResolved(config) {
      out = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const worker = join(out, 'sw.js');
      const files = within(out)
        .filter(file => file !== worker && !file.endsWith('.DS_Store'))
        .map(file => [
          relative(out, file).split(sep).map(encodeURIComponent).join('/'),
          createHash('sha256').update(readFileSync(file)).digest('hex'),
        ])
        .sort(([a], [b]) => (a < b ? -1 : 1));
      const source = readFileSync(worker, 'utf8');
      const blank = '/* files */ []';
      if (!source.includes(blank)) throw new Error('public/sw.js has no place for the list of files');
      writeFileSync(worker, source.replace(blank, JSON.stringify(files)));
    },
  };
}

export default defineConfig({
  plugins: [react(), filesKeptOnTheDevice()],
  base: './',
  optimizeDeps: { entries: ['index.html'] },
  server: { host: '127.0.0.1' },
});
