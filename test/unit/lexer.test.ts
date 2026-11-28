import * as assert from 'assert';
import { tokenizar } from '../../src/language/lexer';

const palavras = (texto: string) => tokenizar(texto).filter((t) => t.tipo === 'palavra');

describe('lexer', () => {
  it('reconhece palavras-chave em minúsculas, MAIÚSCULAS e caixa mista', () => {
    for (const v of ['fimse', 'FIMSE', 'FimSe', 'fImSe']) {
      const [t] = palavras(v);
      assert.strictEqual(t.norm, 'fimse');
      assert.strictEqual(t.classe, 'controle');
    }
  });

  it('é tolerante a acentos, inclusive em maiúsculas', () => {
    const pares: [string, string][] = [
      ['então', 'entao'],
      ['ENTÃO', 'entao'],
      ['INÍCIO', 'inicio'],
      ['FAÇA', 'faca'],
      ['ATÉ', 'ate'],
      ['NÃO', 'nao'],
      ['LÓGICO', 'logico'],
      ['FUNÇÃO', 'funcao'],
      ['SENÃO', 'senao'],
    ];
    for (const [entrada, canonica] of pares) assert.strictEqual(palavras(entrada)[0].norm, canonica, entrada);
  });

  it('acentos decompostos (NFD) também viram a forma canônica', () => {
    const nfd = 'então'; // "então" com til combinante
    assert.strictEqual(palavras(nfd)[0].norm, 'entao');
  });

  it('fimse é um único token, não fim + se', () => {
    const ts = palavras('fimse');
    assert.strictEqual(ts.length, 1);
  });

  it('identificadores que contêm palavras-chave continuam identificadores', () => {
    for (const nome of ['sequencia', 'ENTRADA', 'parametro', 'eleitor', 'fimDoJogo', 'se2', 'x_se']) {
      const ts = palavras(nome);
      assert.strictEqual(ts.length, 1, nome);
      assert.strictEqual(ts[0].classe, 'ident', nome);
    }
  });

  it('classifica tipos, operadores lógicos, booleanos e funções nativas em qualquer caixa', () => {
    const c = (s: string) => palavras(s)[0].classe;
    assert.strictEqual(c('INTEIRO'), 'tipo');
    assert.strictEqual(c('Lógico'), 'tipo');
    assert.strictEqual(c('OU'), 'logico');
    assert.strictEqual(c('XOU'), 'logico');
    assert.strictEqual(c('MOD'), 'aritmetico');
    assert.strictEqual(c('VERDADEIRO'), 'booleano');
    assert.strictEqual(c('ESCREVAL'), 'nativa');
    assert.strictEqual(c('RaizQ'), 'nativa');
  });

  it('não reconhece palavras-chave dentro de textos e comentários', () => {
    const ts = tokenizar('escreval("se entao fimse") // se entao\n{ fimse }\n/* para */');
    assert.deepStrictEqual(
      ts.map((t) => t.tipo),
      ['palavra', 'pontuacao', 'texto', 'pontuacao', 'comentario', 'comentario', 'comentario'],
    );
  });

  it('texto com // e { dentro não vira comentário', () => {
    const ts = tokenizar('x <- "http://a.b {c}"');
    assert.strictEqual(ts[2].tipo, 'texto');
    assert.strictEqual(ts.length, 3);
  });

  it('operadores de atribuição <-, ← e := e comparação <>', () => {
    const ops = tokenizar('a <- b ← c := d <> e <= f >= g != h').filter((t) => t.tipo === 'operador');
    assert.deepStrictEqual(ops.map((o) => o.texto), ['<-', '←', ':=', '<>', '<=', '>=', '!=']);
  });

  it('intervalo 1..10 vira número, .., número', () => {
    const ts = tokenizar('[1..10]');
    assert.deepStrictEqual(ts.map((t) => t.texto), ['[', '1', '..', '10', ']']);
  });

  it('decimal com vírgula só quando configurado', () => {
    assert.strictEqual(tokenizar('3,14').length, 3);
    assert.strictEqual(tokenizar('3,14', { decimal: 'virgula' }).length, 1);
    assert.strictEqual(tokenizar('3.14')[0].texto, '3.14');
  });

  it('marca texto e comentário não fechados', () => {
    assert.ok(tokenizar('"abc')[0].naoFechado);
    assert.ok(tokenizar('{ abc\n def')[0].naoFechado);
    assert.ok(tokenizar('{ abc\n def')[0].multilinha);
  });

  it('calcula linhas e colunas com CRLF', () => {
    const ts = tokenizar('se x entao\r\n   y <- 1\r\nfimse');
    const y = ts.find((t) => t.texto === 'y')!;
    assert.deepStrictEqual(y.inicio, { linha: 1, coluna: 3 });
    const fim = ts[ts.length - 1];
    assert.deepStrictEqual(fim.inicio, { linha: 2, coluna: 0 });
  });

  it('dialeto portugol aceita escrever/ler; visualg não', () => {
    assert.strictEqual(tokenizar('escrever', { dialeto: 'portugol' })[0].classe, 'nativa');
    assert.strictEqual(tokenizar('escrever', { dialeto: 'visualg' })[0].classe, 'ident');
  });
});
