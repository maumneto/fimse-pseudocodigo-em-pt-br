import * as assert from 'assert';
import { referencia } from '../../src/docs/referencia';
import {
  BOOLEANOS,
  NATIVAS_PORTUGOL_EXTRAS,
  NATIVAS_VISUALG,
  OPERADORES_ARITMETICOS_PALAVRA,
  OPERADORES_LOGICOS,
  PALAVRAS_CONTROLE,
  PALAVRAS_ESTRUTURA,
  PALAVRAS_SUBROTINA,
  TIPOS,
  aplicarCaixaDe,
  escreverPalavra,
} from '../../src/language/keywords';
import { analisar } from '../../src/language/parser';
import { ESTRUTURAS, estiloEhPadrao, gerarArquivoDeSnippets, renderizarCorpo } from '../../src/templates/estruturas';
import { lerArquivo } from './auxiliar';

/** Troca placeholders de snippet por texto simples para poder analisar o resultado. */
function expandir(corpo: string[]): string {
  return corpo
    .join('\n')
    .replace(/\$\{\d+\|([^,|]+)[^}]*\}/g, '$1')
    .replace(/\$\{\d+:([^}]*)\}/g, '$1')
    .replace(/\$\{(\d+)\}/g, 'x$1')
    .replace(/\$\d+/g, '')
    .replace(/\t/g, '   ');
}

describe('modelos de estruturas', () => {
  it('existem todos os prefixos do RF04', () => {
    const prefixos = ESTRUTURAS.flatMap((e) => e.prefixos);
    for (const p of ['algoritmo', 'alg', 'var', 'se', 'sesenao', 'escolha', 'enquanto', 'para', 'parapasso', 'repita', 'funcao', 'procedimento', 'vetor', 'matriz', 'leia', 'escreva', 'escreval', 'lervetor', 'somavetor']) {
      assert.ok(prefixos.includes(p), p);
    }
  });

  it('cada estrutura de bloco gera código sem erros estruturais em qualquer estilo', () => {
    const estilos = [
      { caixa: 'minusculas', acentos: false, atribuicao: '<-' },
      { caixa: 'maiusculas', acentos: true, atribuicao: '←' },
      { caixa: 'maiusculas', acentos: false, atribuicao: ':=' },
    ] as const;
    for (const estilo of estilos) {
      for (const e of ESTRUTURAS) {
        const codigo = expandir(renderizarCorpo(e.corpo, estilo));
        const a = analisar(codigo, { verificarNaoDeclaradas: false });
        const estruturais = a.problemas.filter((p) => ['PSC001', 'PSC002', 'PSC003', 'PSC004'].includes(p.codigo));
        assert.deepStrictEqual(estruturais, [], `${e.id} (${estilo.caixa})\n${codigo}`);
      }
    }
  });

  it('renderiza maiúsculas com acentos', () => {
    const se = ESTRUTURAS.find((e) => e.id === 'se')!;
    assert.deepStrictEqual(renderizarCorpo(se.corpo, { caixa: 'maiusculas', acentos: true, atribuicao: '<-' }), [
      'SE ${1:condicao} ENTÃO',
      '\t$0',
      'FIMSE',
    ]);
  });

  it('o snippets/pseudocodigo.json publicado está em dia com os modelos', () => {
    const publicado = JSON.parse(lerArquivo('snippets/pseudocodigo.json'));
    assert.deepStrictEqual(publicado, gerarArquivoDeSnippets(), 'rode "npm run gerar"');
  });

  it('estilo padrão detectado corretamente', () => {
    assert.ok(estiloEhPadrao({ caixa: 'minusculas', acentos: false, atribuicao: '<-' }));
    assert.ok(estiloEhPadrao({ caixa: 'preservar', acentos: false, atribuicao: '<-' }));
    assert.ok(!estiloEhPadrao({ caixa: 'maiusculas', acentos: false, atribuicao: '<-' }));
    assert.ok(!estiloEhPadrao({ caixa: 'minusculas', acentos: true, atribuicao: '<-' }));
  });
});

describe('palavras e documentação', () => {
  it('escreverPalavra aplica caixa e acentos', () => {
    assert.strictEqual(escreverPalavra('entao', { caixa: 'maiusculas', acentos: true, atribuicao: '<-' }), 'ENTÃO');
    assert.strictEqual(escreverPalavra('fimfuncao', { caixa: 'minusculas', acentos: true, atribuicao: '<-' }), 'fimfunção');
    assert.strictEqual(escreverPalavra('se', { caixa: 'preservar', acentos: false, atribuicao: '<-' }, 'Se'), 'Se');
  });

  it('aplicarCaixaDe copia o padrão de caixa', () => {
    assert.strictEqual(aplicarCaixaDe('SE', 'fimse'), 'FIMSE');
    assert.strictEqual(aplicarCaixaDe('se', 'fimse'), 'fimse');
    assert.strictEqual(aplicarCaixaDe('Se', 'fimse'), 'Fimse');
    assert.strictEqual(aplicarCaixaDe('FimSe', 'fimse'), 'FimSe');
  });

  it('toda palavra da linguagem tem documentação para o hover', () => {
    const todas = [
      ...PALAVRAS_ESTRUTURA,
      ...PALAVRAS_CONTROLE,
      ...PALAVRAS_SUBROTINA,
      ...TIPOS,
      ...OPERADORES_LOGICOS,
      ...OPERADORES_ARITMETICOS_PALAVRA,
      ...BOOLEANOS,
      ...NATIVAS_VISUALG,
      ...NATIVAS_PORTUGOL_EXTRAS,
    ];
    for (const p of todas) {
      const r = referencia(p);
      assert.ok(r && r.descricao && r.sintaxe && r.exemplo, `sem documentação: ${p}`);
    }
  });
});

describe('exemplos', () => {
  it('os 10 exemplos não têm nenhum diagnóstico', () => {
    const fs = require('fs') as typeof import('fs');
    const path = require('path') as typeof import('path');
    const pasta = path.resolve(__dirname, '../../../exemplos');
    const arquivos = fs.readdirSync(pasta).filter((f) => f.endsWith('.alg'));
    assert.strictEqual(arquivos.length, 10);
    for (const f of arquivos) {
      const a = analisar(lerArquivo(`exemplos/${f}`));
      assert.deepStrictEqual(a.problemas.map((p) => `${p.codigo}: ${p.mensagem}`), [], f);
    }
  });
});
