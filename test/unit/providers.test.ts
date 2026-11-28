/* eslint-disable @typescript-eslint/no-explicit-any */
import * as assert from 'assert';
import { Position, configuracao, documento } from './vscode-falso';
import { lerArquivo } from './auxiliar';
import { limparCache } from '../../src/config';
import { calcularDobras } from '../../src/providers/folding';
import { ProvedorDestaque } from '../../src/providers/highlight';
import { ProvedorSimbolos } from '../../src/providers/symbols';
import { ProvedorHover } from '../../src/providers/hover';
import { ProvedorAutocompletar } from '../../src/providers/completion';
import { ProvedorCorrecoes } from '../../src/providers/codeActions';
import { ProvedorFormatacao } from '../../src/providers/formatter';
import { paraDiagnostico } from '../../src/providers/diagnostics';
import { analisar } from '../../src/language/parser';
import { montarEnvoltorio } from '../../src/commands/comandos';
import { escreverPalavra } from '../../src/language/keywords';

const completo = lerArquivo('test/fixtures/completo.alg');
const P = (l: number, c: number): any => new Position(l, c);
const rotulo = (i: any) => (typeof i.label === 'string' ? i.label : i.label.label);

function definirConfig(valores: Record<string, unknown>) {
  for (const k of Object.keys(configuracao)) delete configuracao[k];
  Object.assign(configuracao, valores);
  limparCache();
}

describe('providers (API simulada)', () => {
  afterEach(() => definirConfig({}));

  it('dobra: blocos, se/senao separados e #regiao', () => {
    const texto = completo + '\n// #regiao extras\nx <- 1\n// #fimregiao';
    const r = calcularDobras(analisar(texto)).map((d: any) => `${d.start}-${d.end}`);
    assert.ok(r.includes('0-32'), 'algoritmo inteiro'); // algoritmo (linha 1) até antes do fimalgoritmo (linha 34)
    assert.ok(r.includes('8-10'), 'função');
    assert.ok(r.includes('17-20'), 'para');
    assert.ok(r.includes('27-28') && r.includes('29-30'), 'se e senao');
    assert.ok(r.includes('35-37'), 'região');
  });

  it('destaque: cursor no fimse destaca se/entao/senao/fimse', () => {
    const doc = documento(completo);
    const h = new ProvedorDestaque().provideDocumentHighlights(doc, P(31, 7))!;
    assert.deepStrictEqual(
      h.map((x: any) => x.range.start.line),
      [27, 27, 29, 31],
    );
  });

  it('destaque: variável marca declaração e usos (escrita/leitura)', () => {
    const doc = documento(completo);
    const h = new ProvedorDestaque().provideDocumentHighlights(doc, P(5, 10))!; // "media"
    assert.strictEqual(h.length, 4);
    assert.strictEqual(h.filter((x: any) => x.kind === 2).length, 2); // declaração + atribuição
  });

  it('outline: algoritmo com variáveis e função', () => {
    const [raiz] = new ProvedorSimbolos().provideDocumentSymbols(documento(completo)) as any[];
    assert.strictEqual(raiz.name, 'MediaDaTurma');
    const nomes = raiz.children.map((c: any) => c.name);
    assert.deepStrictEqual(nomes, ['notas', 'n', 'i', 'soma', 'media', 'aprovado', 'calcularMedia']);
    const f = raiz.children[6];
    assert.strictEqual(f.detail, '(total: real; qtd: inteiro): real');
    assert.deepStrictEqual(f.children.map((c: any) => c.name), ['total', 'qtd']);
  });

  it('hover: palavra-chave (também em MAIÚSCULAS) e variável', () => {
    const doc = documento('SE x > 1 ENTÃO\nFIMSE');
    const h1 = new ProvedorHover().provideHover(doc, P(0, 1))! as any;
    assert.match(h1.contents.value, /Estrutura condicional/);
    const h2 = new ProvedorHover().provideHover(doc, P(0, 11))! as any;
    assert.match(h2.contents.value, /então/);
    const h3 = new ProvedorHover().provideHover(documento(completo), P(23, 5))! as any;
    assert.match(h3.contents.value, /media: real/);
    assert.match(h3.contents.value, /Variável global/);
  });

  it('autocompletar: sugere o fechamento do bloco aberto primeiro', () => {
    const doc = documento('se x > 1 entao\n   y <- 1\n   ');
    const itens = new ProvedorAutocompletar().provideCompletionItems(doc, P(2, 3))!;
    const primeiro = itens.filter((i: any) => i.preselect).map(rotulo);
    assert.ok(primeiro.includes('fimse') && primeiro.includes('senao'));
  });

  it('autocompletar: completa o cabeçalho (entao, faca, de/ate)', () => {
    const p = new ProvedorAutocompletar();
    const pre = (t: string) => p.provideCompletionItems(documento(t), P(0, t.length))!.filter((i: any) => i.preselect).map(rotulo);
    assert.deepStrictEqual(pre('se x > 1 '), ['entao']);
    assert.deepStrictEqual(pre('enquanto x < 3 '), ['faca']);
    assert.deepStrictEqual(pre('para i '), ['de']);
    assert.deepStrictEqual(pre('para i de 1 '), ['ate']);
    assert.deepStrictEqual(pre('para i de 1 ate 3 '), ['faca', 'passo']);
  });

  it('autocompletar: caso/outrocaso dentro de escolha', () => {
    const doc = documento('escolha x\n   caso 1\n      y <- 1\n   ');
    const itens = new ProvedorAutocompletar().provideCompletionItems(doc, P(3, 3))!;
    const pre = itens.filter((i: any) => i.preselect).map(rotulo);
    assert.ok(pre.includes('caso') && pre.includes('outrocaso') && pre.includes('fimescolha'));
  });

  it('autocompletar: variáveis do escopo e funções nativas', () => {
    const doc = documento(completo.replace('   soma <- 0', '   so'));
    const itens = new ProvedorAutocompletar().provideCompletionItems(doc, P(16, 5))!;
    const nomes = itens.map(rotulo);
    assert.ok(nomes.includes('soma') && nomes.includes('calcularMedia') && nomes.includes('escreval'));
    assert.ok(!nomes.includes('total'), 'parâmetro da função não aparece fora dela');
  });

  it('autocompletar: nada dentro de texto ou comentário', () => {
    const p = new ProvedorAutocompletar();
    assert.strictEqual(p.provideCompletionItems(documento('escreval("se'), P(0, 12)), undefined);
    assert.strictEqual(p.provideCompletionItems(documento('// se'), P(0, 5)), undefined);
  });

  it('autocompletar em MAIÚSCULAS: palavras e estruturas no estilo configurado', () => {
    definirConfig({ 'pseudocodigo.estilo.caixaPalavrasChave': 'maiusculas', 'pseudocodigo.estilo.acentos': true });
    const doc = documento('SE X ENTÃO\n   ');
    const itens = new ProvedorAutocompletar().provideCompletionItems(doc, P(1, 3))!;
    const nomes = itens.map(rotulo);
    assert.ok(nomes.includes('FIMSE') && nomes.includes('SENÃO') && nomes.includes('ESCREVAL'));
    const snippetSe = itens.find((i: any) => rotulo(i) === 'SE' && i.kind === 14) as any;
    assert.ok(snippetSe, 'estrutura SE em maiúsculas');
    assert.strictEqual(snippetSe.insertText.value, 'SE ${1:condicao} ENTÃO\n\t$0\nFIMSE');
  });

  it('autocompletar em modo "preservar": segue a caixa digitada', () => {
    definirConfig({ 'pseudocodigo.estilo.caixaPalavrasChave': 'preservar' });
    const doc = documento('se x entao\nFIM');
    const itens = new ProvedorAutocompletar().provideCompletionItems(doc, P(1, 3))!;
    assert.ok(itens.map(rotulo).includes('FIMSE'));
  });

  it('correções: PSC001 insere o fechamento, PSC005 declara a variável, PSC008 troca o =', () => {
    const texto = ['algoritmo "a"', 'var', '   x: inteiro', 'inicio', '   se x > 0 entao', '      y = 1', 'fimalgoritmo'].join('\n');
    const doc = documento(texto);
    const a = analisar(texto);
    const diags = a.problemas.map(paraDiagnostico);
    assert.deepStrictEqual(diags.map((d: any) => d.code), ['PSC001', 'PSC005', 'PSC008']);
    const acoes = new ProvedorCorrecoes().provideCodeActions(doc, diags[0].range as any, { diagnostics: diags } as any) as any[];

    const fimse = acoes.find((x) => x.title === "Adicionar 'fimse'");
    assert.deepStrictEqual(fimse.edit.edicoes[0].texto, '   fimse\n');
    assert.strictEqual(fimse.edit.edicoes[0].alvo.line, 6);

    const declarar = acoes.filter((x) => x.title.startsWith('Declarar'));
    assert.deepStrictEqual(declarar.map((x) => x.title), ["Declarar 'y: inteiro'", "Declarar 'y: real'", "Declarar 'y: caractere'", "Declarar 'y: logico'"]);
    assert.strictEqual(declarar[0].edit.edicoes[0].texto, '   y: inteiro\n');
    assert.strictEqual(declarar[0].edit.edicoes[0].alvo.line, 3);

    const troca = acoes.find((x) => x.title === "Trocar '=' por '<-'");
    assert.strictEqual(troca.edit.edicoes[0].texto, '<-');
  });

  it('correção PSC005 cria a seção var quando não existe', () => {
    const texto = ['algoritmo "a"', 'inicio', '   leia(x)', 'fimalgoritmo'].join('\n');
    const diags = analisar(texto).problemas.map(paraDiagnostico);
    const acoes = new ProvedorCorrecoes().provideCodeActions(documento(texto), diags[0].range as any, { diagnostics: diags } as any) as any[];
    assert.strictEqual(acoes[0].edit.edicoes[0].texto, 'var\n    x: inteiro\n');
    assert.strictEqual(acoes[0].edit.edicoes[0].alvo.line, 1);
  });

  it('formatação: documento inteiro e só um trecho', () => {
    const doc = documento('se x entao\ny<-1\nz<-2\nfimse');
    const p = new ProvedorFormatacao();
    const todas = p.provideDocumentFormattingEdits(doc, { tabSize: 2, insertSpaces: true }) as any[];
    assert.deepStrictEqual(todas.map((e) => e.newText), ['  y <- 1', '  z <- 2']);
    const trecho = p.provideDocumentRangeFormattingEdits(doc, { start: { line: 1 }, end: { line: 1 } } as any, { tabSize: 2, insertSpaces: true }) as any[];
    assert.deepStrictEqual(trecho.map((e) => e.newText), ['  y <- 1']);
  });

  it('formatação em MAIÚSCULAS via configuração', () => {
    definirConfig({ 'pseudocodigo.estilo.caixaPalavrasChave': 'maiusculas' });
    const doc = documento('se x entao\nfimse');
    const ed = new ProvedorFormatacao().provideDocumentFormattingEdits(doc, { tabSize: 3, insertSpaces: true }) as any[];
    assert.deepStrictEqual(ed.map((e) => e.newText), ['SE x ENTAO', 'FIMSE']);
  });

  it('envolver seleção com se/para/repita preserva o recuo relativo', () => {
    const k = (p: string) => escreverPalavra(p, { caixa: 'minusculas', acentos: false, atribuicao: '<-' });
    const linhas = ['   a <- 1', '', '      b <- 2'];
    assert.strictEqual(
      montarEnvoltorio('se', linhas, '   ', k).value,
      '   se ${1:condicao} entao\n      a <- 1\n\n         b <- 2\n   fimse',
    );
    assert.strictEqual(
      montarEnvoltorio('repita', ['x <- 1'], '\t', k).value,
      'repita\n\tx <- 1\nate ${1:condicao}',
    );
    const K = (p: string) => escreverPalavra(p, { caixa: 'maiusculas', acentos: true, atribuicao: '<-' });
    assert.strictEqual(
      montarEnvoltorio('para', ['x <- 1'], '  ', K).value,
      'PARA ${1:i} DE ${2:1} ATÉ ${3:n} FAÇA\n  x <- 1\nFIMPARA',
    );
  });
});
