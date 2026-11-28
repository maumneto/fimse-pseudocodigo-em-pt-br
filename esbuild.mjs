// Empacota a extensão para o VS Code desktop (Node) e para a web (vscode.dev).
import * as esbuild from 'esbuild';

const producao = process.argv.includes('--production');
const observar = process.argv.includes('--watch');

const comum = {
  entryPoints: ['src/extension.ts'],
  bundle: true,
  format: 'cjs',
  minify: producao,
  sourcemap: !producao,
  sourcesContent: false,
  external: ['vscode'],
  logLevel: 'warning',
};

const configuracoes = [
  { ...comum, platform: 'node', target: 'node18', outfile: 'dist/extension.js' },
  { ...comum, platform: 'browser', target: 'es2022', outfile: 'dist/web/extension.js' },
];

if (observar) {
  for (const c of configuracoes) (await esbuild.context(c)).watch();
  console.log('[watch] observando alterações…');
} else {
  await Promise.all(configuracoes.map((c) => esbuild.build(c)));
  console.log(`build ${producao ? 'de produção ' : ''}concluído: dist/extension.js e dist/web/extension.js`);
}
