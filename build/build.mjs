// node build.mjs <srcDir> <outFile> [version]
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
const [src, out, version = 'dev'] = process.argv.slice(2);
const lic = readFileSync(new URL('./node_modules/three/LICENSE', import.meta.url), 'utf8');
await build({
  entryPoints: [`${src}/index.ts`], bundle: true, nodePaths: [new URL('./node_modules', import.meta.url).pathname], format: 'iife', globalName: 'CinematicEngine', minify: true,
  target: 'es2020', outfile: out, legalComments: 'none', define: { __ENGINE_VERSION__: JSON.stringify(version) },
  banner: { js: `/* Cinematic presentation engine ${version}. Bundles three.js r187 (MIT):\n${lic}*/` }, logLevel: 'warning',
});
console.log('built', out);
