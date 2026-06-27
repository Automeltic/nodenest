const esbuild = require('esbuild');
const path = require('path');

esbuild.build({
  entryPoints: [path.resolve(__dirname, '../src/index.ts')],
  bundle: true,
  minify: true,
  sourcemap: true,
  target: ['es2020', 'chrome80', 'firefox80', 'safari14'],
  outfile: path.resolve(__dirname, '../dist/nodenest-runtime.min.js'),
  format: 'iife',
  globalName: 'NodeNestRuntime',
}).catch(() => process.exit(1));
