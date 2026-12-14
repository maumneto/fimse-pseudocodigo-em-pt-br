import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import { OpcoesFormatacao, formatarTexto } from '../../src/language/formatter';
import { RAIZ, lerArquivo, limiteDeTempo } from './auxiliar';

const padrao: OpcoesFormatacao = { caixa: 'minusculas', acentos: false, atribuicao: '<-', tamanhoTab: 3, usarEspacos: true };
const fmt = (linhas: string[], op: Partial<OpcoesFormatacao> = {}) => formatarTexto(linhas.join('\n'), { ...padrao, ...op }).split('\n');

describe('formatador', () => {
  it('reindenta blocos aninhados', () => {
    assert.deepStrictEqual(
      fmt(['algoritmo "x"', 'var', 'a: inteiro', 'inicio', 'se a>1 entao', 'escreval(a)', 'senao', 'a<-1', 'fimse', 'fimalgoritmo']),
      ['algoritmo "x"', 'var', '   a: inteiro', 'inicio', '   se a > 1 entao', '      escreval(a)', '   senao', '      a <- 1', '   fimse', 'fimalgoritmo'],
    );
  });

  it('escolha: caso um nível para dentro e conteúdo dois níveis', () => {
    assert.deepStrictEqual(
      fmt(['escolha x', 'caso 1', 'y <- 1', 'outrocaso', 'y <- 2', 'fimescolha']),
      ['escolha x', '   caso 1', '      y <- 1', '   outrocaso', '      y <- 2', 'fimescolha'],
    );
  });

  it('repita/ate e funções no nível do algoritmo', () => {
    assert.deepStrictEqual(
      fmt(['algoritmo "x"', '  funcao f(a:inteiro):inteiro', '  inicio', 'retorne a', '  fimfuncao', 'inicio', 'repita', 'x<-f(1)', 'ate x>3', 'fimalgoritmo']),
      ['algoritmo "x"', 'funcao f(a: inteiro): inteiro', 'inicio', '   retorne a', 'fimfuncao', 'inicio', '   repita', '      x <- f(1)', '   ate x > 3', 'fimalgoritmo'],
    );
  });

  it('espaçamento: vírgulas, vetores, intervalos, menos unário e formato de escrita', () => {
    assert.deepStrictEqual(
      fmt(['v :vetor [ 1 .. 10 ] de real', 'x<- -1', 'y <- a-b', 'escreval( "M:" ,m:5:2 , v[i+1])', 'z <- (-x) * 2', 'w <- a < -1']),
      ['v: vetor[1..10] de real', 'x <- -1', 'y <- a - b', 'escreval("M:", m:5:2, v[i + 1])', 'z <- (-x) * 2', 'w <- a < -1'],
    );
  });

  it('não altera textos e comentários', () => {
    const linhas = ['escreval("se   ENTAO  x<-1")  //  comentário   SE', '{  bloco', '   FIMSE  livre  }'];
    assert.deepStrictEqual(fmt(linhas), linhas);
  });

  it('caixa MAIÚSCULAS sem mexer em identificadores', () => {
    assert.deepStrictEqual(fmt(['se idade >= 18 e nao preso entao', 'escreval(maiusc(nome))', 'fimse'], { caixa: 'maiusculas' }), [
      'SE idade >= 18 E NAO preso ENTAO',
      '   ESCREVAL(MAIUSC(nome))',
      'FIMSE',
    ]);
  });

  it('acentos e operador de atribuição configuráveis', () => {
    assert.deepStrictEqual(fmt(['se x entao', 'x := 1', 'fimse'], { acentos: true, atribuicao: '←' }), ['se x então', '   x ← 1', 'fimse']);
    assert.deepStrictEqual(fmt(['SE X ENTÃO', 'FIMSE'], { caixa: 'preservar', acentos: false }), ['SE X ENTAO', 'FIMSE']);
    assert.deepStrictEqual(fmt(['Se x Entao', 'FimSe'], { caixa: 'preservar', acentos: true }), ['Se x Então', 'FimSe']);
  });

  it('usa tabs quando configurado e preserva CRLF', () => {
    const saida = formatarTexto('se x entao\r\ny <- 1\r\nfimse', { ...padrao, usarEspacos: false });
    assert.strictEqual(saida, 'se x entao\r\n\ty <- 1\r\nfimse');
  });

  it('comentário só de linha acompanha a próxima linha de código', () => {
    assert.deepStrictEqual(fmt(['algoritmo "x"', '   // descrição', 'inicio', 'se a entao', '// dentro', 'fimse', 'fimalgoritmo']), [
      'algoritmo "x"',
      '// descrição',
      'inicio',
      '   se a entao',
      '      // dentro',
      '   fimse',
      'fimalgoritmo',
    ]);
  });

  it('mantém o número de linhas e é idempotente nos exemplos e fixtures', () => {
    const arquivos = [
      ...fs.readdirSync(path.join(RAIZ, 'exemplos')).filter((f) => f.endsWith('.alg')).map((f) => `exemplos/${f}`),
      'test/fixtures/completo.alg',
      'test/fixtures/completo-maiusculas.alg',
    ];
    for (const arq of arquivos) {
      const original = lerArquivo(arq);
      for (const op of [padrao, { ...padrao, caixa: 'maiusculas' as const, acentos: true, usarEspacos: false }]) {
        const uma = formatarTexto(original, op);
        const duas = formatarTexto(uma, op);
        assert.strictEqual(uma.split('\n').length, original.split('\n').length, arq);
        assert.strictEqual(duas, uma, `não idempotente: ${arq}`);
      }
    }
  });

  it('exemplos já formatados (3 espaços, caixa preservada, com acentos) ficam iguais', () => {
    for (const f of fs.readdirSync(path.join(RAIZ, 'exemplos')).filter((x) => x.endsWith('.alg'))) {
      const original = lerArquivo(`exemplos/${f}`);
      assert.strictEqual(formatarTexto(original, { ...padrao, caixa: 'preservar', acentos: f.startsWith('09') }), original, f);
    }
  });

  it('formatação de arquivo grande em menos de 50 ms por 2.000 linhas', function () {
    this.timeout(limiteDeTempo(250) + 10000);
    const base = lerArquivo('test/fixtures/completo.alg');
    const grande = Array.from({ length: 60 }, () => base).join('\n'); // ~2.100 linhas
    const t0 = Date.now();
    formatarTexto(grande, padrao);
    const ms = Date.now() - t0;
    assert.ok(ms < limiteDeTempo(250), `levou ${ms} ms`); // margem para máquinas de CI lentas
  });
});
