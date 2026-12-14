import * as assert from 'assert';
import { registro } from './vscode-falso';
import { SITE_FIMSE, abrirSite } from '../../src/commands/site';

describe('site do FimSe', () => {
  it('o comando abre o site no navegador', async () => {
    registro.enderecosAbertos.length = 0;
    assert.strictEqual(await abrirSite(), true);
    assert.deepStrictEqual(registro.enderecosAbertos, ['https://maumneto.github.io/fimse/']);
  });

  it('o endereço é o mesmo do campo homepage do package.json', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pacote = require('../../../package.json');
    assert.strictEqual(pacote.homepage, SITE_FIMSE);
    assert.ok(pacote.contributes.commands.some((c: { command: string }) => c.command === 'pseudocodigo.abrirSite'));
  });
});
