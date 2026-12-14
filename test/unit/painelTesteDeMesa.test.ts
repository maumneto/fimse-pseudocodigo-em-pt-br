/* eslint-disable @typescript-eslint/no-explicit-any */
import * as assert from 'assert';
import { configuracao, documento, registro } from './vscode-falso';
import * as vscode from 'vscode';
import { limparCache } from '../../src/config';
import { ControladorTesteDeMesa } from '../../src/depuracao/painelTesteDeMesa';
import { lerArquivo } from './auxiliar';

function abrirEditor(texto: string) {
  const doc = documento(texto);
  (vscode.window as any).activeTextEditor = { document: doc, setDecorations() {} };
  (vscode.window as any).visibleTextEditors = [{ document: doc, viewColumn: 1, setDecorations() {} }];
  (vscode.workspace as any).textDocuments = [doc];
  return doc;
}

describe('teste de mesa — comando e painel (API simulada)', () => {
  beforeEach(() => {
    registro.mensagensErro.length = 0;
    registro.mensagensAviso.length = 0;
    registro.mensagensInfo.length = 0;
    registro.respostasInputBox.length = 0;
    registro.inputBoxes.length = 0;
    registro.paineis.length = 0;
    registro.documentosMostrados.length = 0;
    registro.areaDeTransferencia = '';
    for (const k of Object.keys(configuracao)) delete configuracao[k];
    limparCache();
  });

  it('pede as entradas, mostra a tabela e repete as entradas na vez seguinte', async () => {
    abrirEditor(lerArquivo('exemplos/01-media.alg'));
    const c = new ControladorTesteDeMesa();
    registro.respostasInputBox.push('7.5', '9');
    await c.gerar();

    assert.deepStrictEqual(
      registro.inputBoxes.map((b) => [b.title, b.prompt, b.value]),
      [
        ['Teste de mesa — entrada 1', 'Valor para leia(nota1) na linha 7 (real). Esc cancela o teste.', ''],
        ['Teste de mesa — entrada 2', 'Valor para leia(nota2) na linha 9 (real). Esc cancela o teste.', ''],
      ],
    );
    assert.strictEqual(registro.inputBoxes[0].validateInput!('abc'), "'abc' não é um número.");
    assert.strictEqual(registro.inputBoxes[0].validateInput!('8'), undefined);
    assert.strictEqual(registro.paineis.length, 1);
    const painel = registro.paineis[0];
    assert.strictEqual(painel.titulo, 'Teste de mesa: Media');
    assert.match(painel.webview.html, /Fim do algoritmo em 8 passo\(s\)/);
    assert.match(painel.webview.html, /script-src 'nonce-[A-Za-z0-9]{32}'/);

    // Refazer: as entradas anteriores vêm preenchidas e o mesmo painel é reaproveitado.
    registro.inputBoxes.length = 0;
    registro.respostasInputBox.push('5', '6');
    await painel.webview.enviar({ tipo: 'refazer' });
    assert.deepStrictEqual(registro.inputBoxes.map((b) => b.value), ['7.5', '9']);
    assert.strictEqual(registro.paineis.length, 1);
    assert.match(painel.webview.html, /media &gt;= 7 → <span class="f">falso<\/span>/);
    c.dispose();
  });

  it('copia em Markdown e CSV e leva à linha clicada', async () => {
    const doc = abrirEditor(lerArquivo('exemplos/09-temperatura.alg'));
    const c = new ControladorTesteDeMesa();
    registro.respostasInputBox.push('100');
    await c.gerar();
    const painel = registro.paineis[0];

    await painel.webview.enviar({ tipo: 'markdown', repetir: false });
    assert.match(registro.areaDeTransferencia, /^### Teste de mesa — /);
    await painel.webview.enviar({ tipo: 'csv', repetir: true });
    assert.match(registro.areaDeTransferencia, /^Passo;Linha;Instrução;/);
    assert.deepStrictEqual(registro.mensagensInfo, ['Tabela copiada em Markdown.', 'Tabela copiada em CSV (separada por ponto e vírgula).']);

    await painel.webview.enviar({ tipo: 'linha', linha: 6 });
    const mostrado = registro.documentosMostrados[0];
    assert.strictEqual(mostrado.uri, doc.uri);
    assert.strictEqual(mostrado.selection!.start.line, 6);
    c.dispose();
  });

  it('Esc numa entrada cancela sem abrir o painel', async () => {
    abrirEditor(lerArquivo('exemplos/01-media.alg'));
    const c = new ControladorTesteDeMesa();
    registro.respostasInputBox.push('7', undefined);
    await c.gerar();
    assert.strictEqual(registro.paineis.length, 0);
    assert.deepStrictEqual(registro.mensagensInfo, ['Teste de mesa cancelado.']);
  });

  it('explica quando o algoritmo usa funções ou vetores', async () => {
    abrirEditor(lerArquivo('exemplos/02-fatorial.alg'));
    await new ControladorTesteDeMesa().gerar();
    assert.strictEqual(registro.paineis.length, 0);
    assert.strictEqual(registro.inputBoxes.length, 0);
    assert.match(registro.mensagensAviso[0], /Por enquanto o teste de mesa funciona com estruturas sequenciais.*a função 'fatorial'/);
  });

  it('não roda com erros no código e avisa como no Executar', async () => {
    abrirEditor('algoritmo "x"\nvar a: inteiro\ninicio\nse a > 0 entao\nfimalgoritmo');
    await new ControladorTesteDeMesa().gerar();
    assert.strictEqual(registro.paineis.length, 0);
    assert.match(registro.mensagensErro[0], /^O algoritmo tem \d+ erro\(s\)\. Corrija antes de executar\./);
  });

  it('respeita o limite de linhas configurado', async () => {
    abrirEditor('algoritmo "x"\nvar a: inteiro\ninicio\nenquanto verdadeiro faca\na <- a + 1\nfimenquanto\nfimalgoritmo');
    configuracao['pseudocodigo.testeDeMesa.limiteLinhas'] = 7;
    await new ControladorTesteDeMesa().gerar();
    assert.match(registro.paineis[0].webview.html, /A tabela parou em 7 passos/);
  });
});
