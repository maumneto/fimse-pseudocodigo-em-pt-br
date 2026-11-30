/* eslint-disable @typescript-eslint/no-explicit-any */
import * as assert from 'assert';
import { configuracao, documento, registro } from './vscode-falso';
import * as vscode from 'vscode';
import { limparCache } from '../../src/config';
import { ControladorExecucao } from '../../src/execucao/controlador';
import { lerArquivo } from './auxiliar';

/** Tira as cores ANSI e normaliza quebras para conferir o texto do terminal. */
const limpo = (s: string) => s.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '').replace(/\r\n/g, '\n');
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

function abrirEditor(texto: string) {
  const doc = documento(texto);
  (vscode.window as any).activeTextEditor = { document: doc, setDecorations() {} };
  (vscode.workspace as any).textDocuments = [doc];
  return doc;
}

async function iniciar(texto: string) {
  abrirEditor(texto);
  const c = new ControladorExecucao();
  await c.executar();
  const term = registro.terminais[registro.terminais.length - 1];
  let saida = '';
  term?.pty.onDidWrite((s: string) => (saida += s));
  term?.pty.open();
  return { c, term, texto: () => limpo(saida) };
}

describe('controlador de execução (API simulada)', () => {
  beforeEach(() => {
    registro.terminais.length = 0;
    registro.mensagensErro.length = 0;
    registro.comandos.length = 0;
    registro.diagnosticos.clear();
    for (const k of Object.keys(configuracao)) delete configuracao[k];
    limparCache();
  });

  it('executa com leia pelo terminal, ecoando o que foi digitado', async () => {
    const { c, term, texto } = await iniciar(lerArquivo('exemplos/01-media.alg'));
    assert.strictEqual(term.name, 'FimSe: Media');
    assert.ok(c.executando);
    assert.match(texto(), /▶ Executando "Media"…\nPrimeira nota: $/);
    term.pty.handleInput('7.5');
    term.pty.handleInput('\r');
    term.pty.handleInput('9\r');
    assert.match(texto(), /Primeira nota: 7\.5\nSegunda nota: 9\nMédia:  8\.25\nAprovado\n■ Fim da execução — \d+,\d\d s\n$/);
    assert.ok(!c.executando);
    assert.deepStrictEqual(registro.comandos.filter((x) => x[0] === 'setContext').map((x) => x[2]), [true, false]);
    c.dispose();
  });

  it('erro de execução: mensagem em vermelho com a linha e diagnóstico no editor', async () => {
    const { c, texto } = await iniciar('algoritmo "e"\nvar\n   q: inteiro\ninicio\n   escreval(1 / q)\nfimalgoritmo');
    assert.match(texto(), /Erro na linha 5: Divisão por zero: o valor de `q` é 0\.\n■ Execução interrompida por erro\n$/);
    const diags = [...registro.diagnosticos.values()][0] as any[];
    assert.strictEqual(diags[0].code, 'EXE01');
    assert.strictEqual(diags[0].source, 'execução');
    assert.strictEqual(diags[0].range.start.line, 4);
    c.dispose();
  });

  it('com erros no código, não executa e avisa', async () => {
    const { c, term } = await iniciar('algoritmo "x"\ninicio\n   se 1 > 0 entao\n      escreval("a")\nfimalgoritmo');
    assert.strictEqual(term, undefined);
    assert.match(registro.mensagensErro[0], /O algoritmo tem 1 erro\(s\)\. Corrija antes de executar\. Linha 3:/);
    c.dispose();
  });

  it('variável não declarada impede a execução mesmo no dialeto livre', async () => {
    configuracao['pseudocodigo.dialeto'] = 'livre';
    const { c, term } = await iniciar('algoritmo "x"\ninicio\n   x <- 1\nfimalgoritmo');
    assert.strictEqual(term, undefined);
    assert.match(registro.mensagensErro[0], /declare-a em 'var'/);
    c.dispose();
  });

  it('laço infinito: o editor continua livre e Parar interrompe', async () => {
    const { c, texto } = await iniciar('algoritmo "i"\nvar\n   x: inteiro\ninicio\n   enquanto verdadeiro faca\n      x <- x + 1\n   fimenquanto\nfimalgoritmo');
    // Se o controlador não devolvesse o controle, este await nunca terminaria.
    await esperar(40);
    assert.ok(c.executando);
    const t0 = Date.now();
    c.parar();
    assert.ok(Date.now() - t0 < 1000);
    assert.match(texto(), /■ Execução interrompida pelo usuário\n$/);
    await esperar(30);
    assert.ok(!c.executando);
    c.dispose();
  });

  it('Ctrl+C no terminal para a execução durante um leia', async () => {
    const { c, term, texto } = await iniciar('algoritmo "l"\nvar\n   n: inteiro\ninicio\n   leia(n)\nfimalgoritmo');
    assert.ok(term.pty.lendo);
    term.pty.handleInput('\x03');
    assert.match(texto(), /interrompida pelo usuário/);
    assert.ok(!c.executando);
    c.dispose();
  });

  it('limpatela, aviso de comando não suportado e pausa', async () => {
    const { c, term, texto } = await iniciar('algoritmo "p"\ninicio\n   escreval("antes")\n   limpatela\n   escreval("depois")\n   timer on\n   pausa\n   escreval("fim")\nfimalgoritmo');
    assert.ok(!texto().includes('antes'));
    assert.match(texto(), /depois\n⚠ Linha 6: O comando 'timer'.*\n⏸ Pausado — pressione Enter para continuar$/);
    term.pty.handleInput('\r');
    assert.match(texto(), /fim\n■ Fim da execução/);
    c.dispose();
  });

  it('nova execução reaproveita o terminal do mesmo algoritmo', async () => {
    abrirEditor('algoritmo "a"\ninicio\n   escreval(1)\nfimalgoritmo');
    const c = new ControladorExecucao();
    await c.executar();
    await c.executar();
    assert.strictEqual(registro.terminais.length, 1);
    c.dispose();
  });
});
