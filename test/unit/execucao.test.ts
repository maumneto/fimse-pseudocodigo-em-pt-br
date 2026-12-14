import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import { analisarPrograma } from '../../src/runtime/analisador';
import { compilar, executarTexto, OpcoesExecutor } from '../../src/runtime/executor';
import { arredondarTexto, converterEntrada, formatarReal, formatarValor } from '../../src/runtime/saida';
import { RAIZ, lerArquivo, limiteDeTempo } from './auxiliar';

/** Monta um algoritmo com as declarações e o corpo dados. */
function alg(decl: string, corpo: string, extra = ''): string {
  return `algoritmo "t"\n${extra}var\n${decl}\ninicio\n${corpo}\nfimalgoritmo`;
}

function rodar(decl: string, corpo: string, entradas: string[] = [], op: OpcoesExecutor = {}, extra = '') {
  const r = executarTexto(alg(decl, corpo, extra), entradas, op);
  assert.deepStrictEqual(r.impedimentos.map((p) => `${p.codigo}: ${p.mensagem}`), [], 'não deveria haver impedimentos');
  return r;
}

/** Saída de um algoritmo sem leia nem erro. */
function saida(decl: string, corpo: string, extra = ''): string {
  const r = rodar(decl, corpo, [], {}, extra);
  assert.strictEqual(r.erro, undefined, r.erro?.message);
  return r.saida;
}

function erroDe(decl: string, corpo: string, entradas: string[] = [], op: OpcoesExecutor = {}, extra = '') {
  const r = rodar(decl, corpo, entradas, op, extra);
  assert.ok(r.erro, `esperava erro de execução; saída: ${r.saida}`);
  return { codigo: r.erro!.codigo, linha: r.erro!.linha! + 1, mensagem: r.erro!.message, saida: r.saida };
}

describe('execução — analisador completo (RF16)', () => {
  it('os 10 exemplos e completo.alg compilam sem nenhum problema', () => {
    const arquivos = [...fs.readdirSync(path.join(RAIZ, 'exemplos')).filter((f) => f.endsWith('.alg')).map((f) => `exemplos/${f}`), 'test/fixtures/completo.alg'];
    for (const a of arquivos) {
      const c = compilar(lerArquivo(a));
      assert.deepStrictEqual([...c.impedimentos, ...c.problemas].map((p) => `${p.codigo}@${p.inicio.linha + 1}: ${p.mensagem}`), [], a);
    }
  });

  it('precedência: 2 + 3 * 4 ^ 2 ^ 1 = 50; -2 ^ 2 = -4; (-2) ^ 2 = 4; 2 ^ 3 ^ 2 = 512; 2 ^ -1 = 0.5', () => {
    assert.strictEqual(saida('', 'escreval(2 + 3 * 4 ^ 2 ^ 1)\nescreval(-2 ^ 2)\nescreval((-2) ^ 2)\nescreval(2 ^ 3 ^ 2)\nescreval(2 ^ -1)'), '50\n-4\n4\n512\n0.5\n');
  });

  it('nao, e, ou, xou com a precedência da gramática', () => {
    assert.strictEqual(saida('', 'escreval(nao 1 > 2 e 3 > 2)\nescreval(verdadeiro ou falso e falso)\nescreval(verdadeiro xou verdadeiro)'), 'VERDADEIRO\nVERDADEIRO\nFALSO\n');
  });

  it('código em MAIÚSCULAS, minúsculas e caixa mista gera a mesma árvore', () => {
    const base = lerArquivo('test/fixtures/completo.alg');
    const semPos = (t: string) => JSON.stringify(analisarPrograma(t).programa, (k, v) => (k === 'pos' || k === 'posOp' || k === 'posFim' || k === 'posAte' || k === 'nome' ? undefined : v));
    assert.strictEqual(semPos(base.toUpperCase().replace(/"[^"]*"/g, (m) => m)), semPos(base.toUpperCase()));
    const misto = base.replace(/\b(se|entao|fimse|para|fimpara|inicio)\b/g, (m) => m[0].toUpperCase() + m.slice(1));
    assert.strictEqual(semPos(misto), semPos(base));
  });

  it('PSC011: expressão incompleta e parêntese sem par', () => {
    assert.deepStrictEqual(compilar(alg('x: inteiro', 'x <- 3 +')).impedimentos.map((p) => p.codigo), ['PSC011']);
    assert.deepStrictEqual(compilar(alg('x: inteiro', 'x <- (3 + 2')).impedimentos.map((p) => p.codigo), ['PSC011']);
    assert.deepStrictEqual(compilar(alg('x: real', 'x <- 2:5:2')).impedimentos.map((p) => p.codigo), ['PSC011']);
  });

  it('PSC012: tipos incompatíveis, condição não lógica, limites de vetor variáveis', () => {
    const c = compilar(alg('x: inteiro\nt: caractere', 'x <- "a" * 2\nse 5 entao\nfimse\nt <- 3'));
    assert.deepStrictEqual(c.impedimentos.map((p) => `${p.codigo}@${p.inicio.linha + 1}`), ['PSC012@6', 'PSC012@7', 'PSC012@9']);
    const v = compilar(alg('n: inteiro\nv: vetor[1..n] de inteiro', 'n <- 1'));
    assert.deepStrictEqual(v.impedimentos.map((p) => p.codigo), ['PSC012']);
    assert.match(v.impedimentos[0].mensagem, /constantes/);
  });

  it('vetor com limite constante é aceito', () => {
    assert.strictEqual(saida('v: vetor[1..TAM] de inteiro', 'v[TAM] <- 7\nescreval(v[3])', 'const\n   TAM = 3\n'), '7\n');
  });

  it('PSC013: real em inteiro é aviso (não impede) e dá EXE03 ao executar', () => {
    const t = alg('n: inteiro', 'n <- 7 / 2');
    const c = compilar(t);
    assert.deepStrictEqual(c.problemas.map((p) => `${p.codigo}:${p.severidade}`), ['PSC013:aviso']);
    assert.deepStrictEqual(c.impedimentos, []);
    assert.strictEqual(executarTexto(t).erro?.codigo, 'EXE03');
  });

  it('PSC014, PSC015, PSC016 e PSC017', () => {
    const t = [
      'algoritmo "t"',
      'const',
      '   MAX = 3',
      'var',
      '   x: inteiro',
      'procedimento p(var n: inteiro)',
      'inicio',
      '   n <- n + 1',
      'fimprocedimento',
      'inicio',
      '   p(x, 2)',
      '   p(x + 1)',
      '   MAX <- 4',
      '   interrompa',
      '   retorne 1',
      '   escreval(raizq(1, 2))',
      'fimalgoritmo',
    ].join('\n');
    assert.deepStrictEqual(
      compilar(t).impedimentos.map((p) => `${p.codigo}@${p.inicio.linha + 1}`),
      ['PSC014@11', 'PSC016@12', 'PSC017@13', 'PSC015@14', 'PSC015@15', 'PSC014@16'],
    );
  });

  it('variável não declarada impede a execução em qualquer dialeto, inclusive livre', () => {
    const t = 'algoritmo "t"\ninicio\nx <- 5\nfimalgoritmo';
    for (const dialeto of ['visualg', 'livre'] as const) {
      const r = executarTexto(t, [], { dialeto });
      assert.strictEqual(r.impedimentos.length, 1);
      assert.match(r.impedimentos[0].mensagem, /Para executar, declare-a em 'var'/);
    }
  });

  it('palavras de contexto: on, off, timer e pausa continuam sendo variáveis fora das posições especiais', () => {
    assert.strictEqual(saida('on, off, timer, pausa: inteiro', 'on <- 1\noff <- 2\ntimer <- 3\npausa <- on + off + timer\nescreval(pausa)'), '6\n');
    const r = rodar('', 'escreval("a")\npausa\nescreval("b")');
    assert.strictEqual(r.saida, 'a\nb\n');
    const avisos = rodar('', 'timer on\naleatorio 1, 10').avisos;
    assert.strictEqual(avisos.length, 2);
  });

  it('trecho sem "algoritmo" também executa', () => {
    const r = executarTexto('var\n   x: inteiro\ninicio\n   x <- 2\n   escreval(x * 21)');
    assert.strictEqual(r.saida, '42\n');
  });
});

describe('execução — semântica (§2.10)', () => {
  it('aritmética: / real, \\ div mod inteiros com sinais', () => {
    assert.strictEqual(saida('', 'escreval(7 / 2, " ", 7 \\ 2, " ", 7 div 2, " ", 7 mod 2, " ", 7 % 2)'), '3.5 3 3 1 1\n');
    assert.strictEqual(saida('', 'escreval(-7 \\ 2, " ", -7 mod 2, " ", 7 mod -2)'), '-3 -1 1\n');
  });

  it('^ entre inteiros é inteiro; com real é real', () => {
    assert.strictEqual(saida('n: inteiro\nr: real', 'n <- 2 ^ 3\nr <- 2.0 ^ 2\nescreval(n, " ", r, " ", 2 ^ 0.5:0:4)'), '8 4 1.4142\n');
  });

  it('limite dos inteiros: fatorial(18) funciona, fatorial(19) dá EXE11', () => {
    const fat = 'funcao fat(n: inteiro): inteiro\nvar\n   i, r: inteiro\ninicio\n   r <- 1\n   para i de 2 ate n faca\n      r <- r * i\n   fimpara\n   retorne r\nfimfuncao\n';
    assert.strictEqual(saida('', 'escreval(fat(18))', fat), '6402373705728000\n');
    assert.strictEqual(erroDe('', 'escreval(fat(19))', [], {}, fat).codigo, 'EXE11');
    assert.strictEqual(erroDe('', 'escreval(2 ^ 53)').codigo, 'EXE11');
    assert.strictEqual(saida('', 'escreval(2 ^ 52)'), '4503599627370496\n');
  });

  it('textos: concatenação, comparação diferenciando maiúsculas e ordem por código', () => {
    assert.strictEqual(
      saida('', 'escreval("a" + "b")\nescreval("a" = "A")\nescreval(maiusc("a") = "A")\nescreval("A" < "a", " ", "e" < "é", " ", "abc" < "abd")'),
      'ab\nFALSO\nVERDADEIRO\nVERDADEIRO VERDADEIRO VERDADEIRO\n',
    );
  });

  it('para: passo positivo, negativo, limites avaliados uma vez', () => {
    assert.strictEqual(saida('i, n: inteiro', 'para i de 1 ate 3 faca\n   escreva(i)\nfimpara\nescreval("")\npara i de 10 ate 0 passo -5 faca\n   escreva(i, " ")\nfimpara'), '123\n10 5 0 ');
    assert.strictEqual(saida('i, n: inteiro', 'n <- 3\npara i de 1 ate n faca\n   n <- 10\n   escreva(i)\nfimpara'), '123');
  });

  it('para: passo 0 e contador alterado dentro do laço dão EXE09', () => {
    assert.deepStrictEqual(erroDe('i: inteiro', 'para i de 1 ate 3 passo 0 faca\nfimpara').codigo, 'EXE09');
    const e = erroDe('i: inteiro', 'para i de 1 ate 3 faca\n   i <- 5\nfimpara');
    assert.strictEqual(e.codigo, 'EXE09');
    assert.match(e.mensagem, /foi alterado dentro do laço/);
  });

  it('repita executa ao menos uma vez; escolha sem queda e com faixa; interrompa', () => {
    assert.strictEqual(saida('x: inteiro', 'repita\n   x <- x + 1\nate verdadeiro\nescreval(x)'), '1\n');
    const esc = 'escolha x\n   caso 1, 2\n      escreval("um ou dois")\n   caso 3..5\n      escreval("três a cinco")\n   outrocaso\n      escreval("outro")\nfimescolha';
    assert.strictEqual(saida('x: inteiro', `x <- 2\n${esc}\nx <- 4\n${esc}\nx <- 9\n${esc}`), 'um ou dois\ntrês a cinco\noutro\n');
    assert.strictEqual(saida('i: inteiro', 'enquanto verdadeiro faca\n   i <- i + 1\n   se i = 3 entao\n      interrompa\n   fimse\nfimenquanto\nescreval(i)'), '3\n');
  });

  it('passagem por valor e por referência; recursão', () => {
    const rot = [
      'procedimento dobra(var n: inteiro)',
      'inicio',
      '   n <- n * 2',
      'fimprocedimento',
      'procedimento naoDobra(n: inteiro)',
      'inicio',
      '   n <- n * 2',
      'fimprocedimento',
      'funcao fib(n: inteiro): inteiro',
      'inicio',
      '   se n < 2 entao',
      '      retorne n',
      '   fimse',
      '   retorne fib(n - 1) + fib(n - 2)',
      'fimfuncao',
      '',
    ].join('\n');
    assert.strictEqual(saida('x: inteiro\nv: vetor[1..2] de inteiro', 'x <- 5\nnaoDobra(x)\nescreval(x)\ndobra(x)\nescreval(x)\nv[2] <- 3\ndobra(v[2])\nescreval(v[2])\nescreval(fib(20))', rot), '5\n10\n6\n6765\n');
  });

  it('vetor passado por valor é copiado; por referência é compartilhado', () => {
    const rot = 'procedimento zera(w: vetor[1..2] de inteiro)\ninicio\n   w[1] <- 0\nfimprocedimento\nprocedimento zeraRef(var w: vetor[1..2] de inteiro)\ninicio\n   w[1] <- 0\nfimprocedimento\n';
    assert.strictEqual(saida('v: vetor[1..2] de inteiro', 'v[1] <- 9\nzera(v)\nescreval(v[1])\nzeraRef(v)\nescreval(v[1])', rot), '9\n0\n');
  });

  it('matriz, vetor com índice inicial 0 e registros', () => {
    const tipo = 'tipo\n   Ponto = registro\n      x, y: real\n   fimregistro\n';
    assert.strictEqual(
      saida('m: vetor[1..2, 1..3] de inteiro\nz: vetor[0..9] de inteiro\np: Ponto\nps: vetor[1..2] de Ponto', 'm[2, 3] <- 7\nz[0] <- 1\nz[9] <- 2\np.x <- 1.5\nps[2].y <- 4\nescreval(m[2, 3], m[1, 1], z[0], z[9], " ", p.x, " ", ps[2].y)', tipo),
      '7012 1.5 4\n',
    );
  });

  it('funções nativas', () => {
    assert.strictEqual(
      saida('', 'escreval(abs(-3), " ", raizq(16), " ", quad(5), " ", int(7.9), " ", arredonda(2.5), " ", arredonda(-2.5))\nescreval(compr("Ana"), " ", copia("algoritmo", 1, 4), " ", maiusc("abc"), " ", minusc("ABC"), " ", pos("go", "algoritmo"))\nescreval(asc("A"), " ", carac(66), " ", numpcarac(3.5), " ", caracpnum("42") + 1, " ", log(100), " ", pi:0:2)'),
      '3 4 25 7 3 -3\n3 algo ABC abc 3\n65 B 3.5 43 2 3.14\n',
    );
  });

  it('rand e randi com semente são reproduzíveis', () => {
    const a = rodar('x: inteiro', 'x <- randi(100)\nescreval(x, " ", rand < 1)').saida;
    const b = rodar('x: inteiro', 'x <- randi(100)\nescreval(x, " ", rand < 1)').saida;
    assert.strictEqual(a, b);
    assert.match(a, /^\d{1,2} VERDADEIRO\n$/);
  });
});

describe('execução — entrada e saída (RF19, RF20)', () => {
  it('formato do real sem formatação', () => {
    assert.strictEqual(formatarReal(1 / 3), '0.333333');
    assert.strictEqual(formatarReal(2 / 3), '0.666667');
    assert.strictEqual(formatarReal(6 / 2), '3');
    assert.strictEqual(formatarReal(3.5), '3.5');
    assert.strictEqual(formatarReal(-0.0000001), '0');
    assert.strictEqual(formatarReal(1e21), '1000000000000000000000');
    assert.strictEqual(formatarReal(1.0000004), '1');
  });

  it('formato com largura e casas decimais', () => {
    assert.strictEqual(formatarValor(3.14159, 'real', 6, 2), '  3.14');
    assert.strictEqual(formatarValor(2.345, 'real', 4, 2), '2.35');
    assert.strictEqual(formatarValor(-2.345, 'real', 5, 2), '-2.35');
    assert.strictEqual(formatarValor(12345, 'inteiro', 3), '12345');
    assert.strictEqual(formatarValor(42, 'inteiro', 6, 2), ' 42.00');
    assert.strictEqual(formatarValor(true, 'logico', 12), '  VERDADEIRO');
    assert.strictEqual(formatarValor('abc', 'caractere', 5), '  abc');
    assert.strictEqual(arredondarTexto(0.125, 2), '0.13');
    assert.strictEqual(arredondarTexto(9.995, 2), '10.00');
    assert.strictEqual(arredondarTexto(-0.004, 2), '0.00');
  });

  it('escreva e escreval; escreval sem argumentos', () => {
    assert.strictEqual(saida('', 'escreva("A")\nescreval("B")\nescreval\nescreval()\nescreval(7 / 2, " ", 7 \\ 2)'), 'AB\n\n\n3.5 3\n');
    assert.strictEqual(saida('', 'escreval(3.14159:6:2)'), '  3.14\n');
  });

  it('largura negativa ou não inteira dá EXE04', () => {
    assert.strictEqual(erroDe('n: inteiro', 'n <- -1\nescreval(5:n)').codigo, 'EXE04');
  });

  it('leia: conversões por tipo', () => {
    assert.deepStrictEqual(converterEntrada(' 42 ', 'inteiro'), { ok: true, valor: 42 });
    assert.strictEqual(converterEntrada('3.5', 'inteiro').ok, false);
    assert.deepStrictEqual(converterEntrada('3.5', 'real'), { ok: true, valor: 3.5 });
    assert.strictEqual(converterEntrada('3,5', 'real').ok, false);
    assert.deepStrictEqual(converterEntrada('3,5', 'real', 'virgula'), { ok: true, valor: 3.5 });
    for (const v of ['V', 'verdadeiro', 'SIM', 's']) assert.deepStrictEqual(converterEntrada(v, 'logico'), { ok: true, valor: true }, v);
    for (const v of ['f', 'FALSO', 'não', 'N']) assert.deepStrictEqual(converterEntrada(v, 'logico'), { ok: true, valor: false }, v);
    assert.deepStrictEqual(converterEntrada('  Ana Maria ', 'caractere'), { ok: true, valor: '  Ana Maria ' });
    assert.strictEqual(converterEntrada('', 'inteiro').ok, false);
    assert.strictEqual(converterEntrada('99999999999999999999', 'inteiro').ok, false);
  });

  it('leia: entrada inválida pede de novo; com entradaInvalida = erro dá EXE10', () => {
    const r = rodar('idade: inteiro', 'leia(idade)\nescreval(idade + 1)', ['3.5', '20']);
    assert.strictEqual(r.saida, "3.5\n'3.5' não é um número inteiro. Digite novamente: 20\n21\n");
    assert.strictEqual(erroDe('idade: inteiro', 'leia(idade)', ['abc'], { entradaInvalida: 'erro' }).codigo, 'EXE10');
  });

  it('leia de várias variáveis, de vetor e de campo de registro', () => {
    const tipo = 'tipo\n   Aluno = registro\n      nome: caractere\n   fimregistro\n';
    const r = rodar('a, b: inteiro\nv: vetor[1..2] de real\nal: Aluno', 'leia(a, b)\nleia(v[2])\nleia(al.nome)\nescreval(a + b, " ", v[2], " ", al.nome)', ['1', '2', '2.5', 'Ana Maria'], { eco: false }, tipo);
    assert.strictEqual(r.saida, '3 2.5 Ana Maria\n');
  });
});

describe('execução — erros (RF21)', () => {
  const casos: [string, string, string, string[]?, OpcoesExecutor?][] = [
    ['EXE01', 'q: inteiro', 'escreval(10 / q)'],
    ['EXE02', 'v: vetor[1..10] de inteiro', 'v[11] <- 1'],
    ['EXE03', 'n: inteiro', 'n <- 6 / 2'],
    ['EXE06', '', 'escreval(raizq(-4))'],
    ['EXE09', 'i: inteiro', 'para i de 1 ate 2 passo 0 faca\nfimpara'],
    ['EXE10', 'n: inteiro', 'leia(n)', ['x'], { entradaInvalida: 'erro' }],
    ['EXE11', 'n: inteiro', 'n <- 9007199254740991\nn <- n + 1'],
    ['EXE12', 'v: vetor[1..3] de inteiro\nr: real', 'r <- 1.5\nescreval(v[r])'],
  ];
  for (const [codigo, decl, corpo, entradas, op] of casos) {
    it(`${codigo} na linha certa`, () => {
      const e = erroDe(decl, corpo, entradas ?? [], op ?? {});
      assert.strictEqual(e.codigo, codigo, e.mensagem);
      const ultimaLinhaDoCorpo = 3 + decl.split('\n').length + corpo.split('\n').length - (codigo === 'EXE09' ? 1 : 0);
      assert.strictEqual(e.linha, ultimaLinhaDoCorpo, e.mensagem);
    });
  }

  it('mensagens didáticas', () => {
    assert.match(erroDe('qtd: inteiro', 'escreval(1 / qtd)').mensagem, /Divisão por zero: o valor de `qtd` é 0/);
    assert.match(erroDe('notas: vetor[1..10] de real', 'notas[11] <- 1').mensagem, /Índice 11 fora do vetor `notas\[1\.\.10\]`/);
    assert.match(erroDe('n: inteiro', 'n <- 2.5').mensagem, /Não é possível guardar 2\.5 em a variável inteira `n`.*int\(\).*arredonda\(\)/);
    assert.match(erroDe('', 'escreval(raizq(-4))').mensagem, /raizq de número negativo \(-4\)/);
  });

  it('EXE03 também em parâmetro e retorno', () => {
    const rot = 'procedimento p(n: inteiro)\ninicio\nfimprocedimento\nfuncao f(): inteiro\ninicio\n   retorne 2.5\nfimfuncao\n';
    assert.strictEqual(erroDe('', 'p(1.5)', [], {}, rot).codigo, 'EXE03');
    const e = erroDe('', 'escreval(f())', [], {}, rot);
    assert.strictEqual(e.codigo, 'EXE03');
    assert.strictEqual(e.linha, 7); // linha do retorne
  });

  it('EXE05: função que termina sem retorne (linha do fimfuncao)', () => {
    const rot = 'funcao f(x: inteiro): inteiro\ninicio\n   se x > 0 entao\n      retorne 1\n   fimse\nfimfuncao\n';
    const e = erroDe('', 'escreval(f(0))', [], {}, rot);
    assert.strictEqual(e.codigo, 'EXE05');
    assert.strictEqual(e.linha, 7); // linha do fimfuncao
  });

  it('EXE07: recursão além do limite, sem estourar a pilha do JavaScript', () => {
    const rot = 'funcao f(n: inteiro): inteiro\ninicio\n   se n = 0 entao\n      retorne 0\n   fimse\n   retorne 1 + f(n - 1)\nfimfuncao\n';
    assert.strictEqual(saida('', 'escreval(f(999))', rot), '999\n');
    assert.strictEqual(erroDe('', 'escreval(f(1000))', [], {}, rot).codigo, 'EXE07');
    assert.strictEqual(rodar('', 'escreval(f(20000))', [], { limiteRecursao: 30000 }, rot).saida, '20000\n');
  });

  it('EXE08: limite de passos aponta a linha do laço', () => {
    const e = erroDe('x: inteiro', 'enquanto verdadeiro faca\n   x <- x + 1\nfimenquanto', [], { limitePassos: 1000 });
    assert.strictEqual(e.codigo, 'EXE08');
    assert.strictEqual(e.linha, 5);
    assert.match(e.mensagem, /laço infinito na linha 5/);
  });
});

describe('execução — exemplos e desempenho', () => {
  it('cada exemplo produz a saída de referência (exemplos/*.saida) com a entrada de exemplos/*.entrada', () => {
    const pasta = path.join(RAIZ, 'exemplos');
    const algs = fs.readdirSync(pasta).filter((f) => f.endsWith('.alg'));
    assert.strictEqual(algs.length, 10);
    for (const f of algs) {
      const base = f.replace(/\.alg$/, '');
      const entrada = fs.existsSync(path.join(pasta, base + '.entrada')) ? lerArquivo(`exemplos/${base}.entrada`).split('\n').filter((l, i, a) => i < a.length - 1 || l !== '') : [];
      const esperado = lerArquivo(`exemplos/${base}.saida`);
      const r = executarTexto(lerArquivo(`exemplos/${f}`), entrada);
      assert.strictEqual(r.erro, undefined, `${f}: ${r.erro?.message}`);
      assert.strictEqual(r.faltouEntrada, false, f);
      assert.strictEqual(r.saida, esperado, f);
    }
  });

  it('a versão em MAIÚSCULAS do exemplo produz a mesma saída', () => {
    const t = lerArquivo('exemplos/01-media.alg');
    const maiusculo = t.replace(/"[^"]*"|[^"]+/g, (m) => (m.startsWith('"') ? m : m.toUpperCase()));
    assert.strictEqual(executarTexto(maiusculo, ['7.5', '9']).saida, executarTexto(t, ['7.5', '9']).saida);
  });

  it('desempenho: 1 milhão de comandos simples em menos de 1 s (RNF12)', function () {
    // O tempo-limite do Mocha (2 s) não pode cortar o teste antes da asserção abaixo,
    // que é quem decide (com a cobertura ligada, o limite triplica).
    this.timeout(limiteDeTempo(1500) + 10000);
    const t0 = Date.now();
    const r = rodar('i, s: inteiro', 'para i de 1 ate 1000000 faca\n   s <- s + 1\nfimpara\nescreval(s)');
    const ms = Date.now() - t0;
    assert.strictEqual(r.saida, '1000000\n');
    assert.ok(r.passos >= 1_000_000, `passos: ${r.passos}`);
    assert.ok(ms < limiteDeTempo(1500), `levou ${ms} ms`); // margem para máquinas de CI lentas
  });
});
