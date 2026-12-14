import * as assert from 'assert';
import { htmlTesteDeMesa } from '../../src/depuracao/htmlTesteDeMesa';
import {
  ResultadoTeste,
  TesteCancelado,
  condicaoDaLinha,
  gerarTesteDeMesa,
  mensagemSemSuporte,
  paraCsv,
  paraMarkdown,
  validarEntrada,
  verificarSuporte,
} from '../../src/depuracao/testeDeMesa';
import { compilar } from '../../src/runtime/executor';
import { lerArquivo } from './auxiliar';

function programa(fonte: string) {
  const c = compilar(fonte);
  assert.deepStrictEqual(c.impedimentos.map((p) => p.mensagem), []);
  return c.programa;
}

async function teste(fonte: string, entradas: string[] = [], limiteLinhas?: number): Promise<ResultadoTeste> {
  const fila = entradas.slice();
  return gerarTesteDeMesa(programa(fonte), fonte, { limiteLinhas, obterEntrada: () => fila.shift() });
}

/** Linha da tabela no formato "linha: instrução | mudanças | condição | tela". */
function resumo(r: ResultadoTeste): string[] {
  return r.linhas.map((l) => {
    const mud = [...l.mudancas].map(([i, v]) => `${r.variaveis[i].nome}=${v}`).join(' ');
    return [`${l.linha + 1}: ${l.instrucao}`, mud, l.condicao ?? '', l.tela].join(' | ');
  });
}

const alg = (decl: string, corpo: string) => `algoritmo "t"\nvar\n${decl}\ninicio\n${corpo}\nfimalgoritmo`;

describe('teste de mesa — estruturas básicas', () => {
  it('sequencial e decisão: 01-media.alg com 7.5 e 9', async () => {
    const r = await teste(lerArquivo('exemplos/01-media.alg'), ['7.5', '9']);
    assert.deepStrictEqual(
      r.variaveis.map((v) => `${v.nome}:${v.tipo}`),
      ['nota1:real', 'nota2:real', 'media:real'],
    );
    assert.deepStrictEqual(r.iniciais, ['0', '0', '0']);
    assert.deepStrictEqual(resumo(r), [
      '6: escreva("Primeira nota: ") |  |  | Primeira nota: ',
      '7: leia(nota1) | nota1=7.5 |  | ',
      '8: escreva("Segunda nota: ") |  |  | Segunda nota: ',
      '9: leia(nota2) | nota2=9 |  | ',
      '10: media <- (nota1 + nota2) / 2 | media=8.25 |  | ',
      '11: escreval("Média: ", media:5:2) |  |  | Média:  8.25\n',
      '12: se media >= 7 entao |  | media >= 7 → verdadeiro | ',
      '13: escreval("Aprovado") |  |  | Aprovado\n',
    ]);
    assert.deepStrictEqual(r.entradas, ['7.5', '9']);
    assert.deepStrictEqual(r.linhas[1].entradas, ['7.5']);
    assert.deepStrictEqual(r.fim, { tipo: 'fim' });
  });

  it('senão: o ramo falso aparece com a condição falsa', async () => {
    const r = await teste(lerArquivo('exemplos/01-media.alg'), ['3', '4']);
    const s = resumo(r);
    assert.strictEqual(s[6], '12: se media >= 7 entao |  | media >= 7 → falso | ');
    assert.strictEqual(s[7], '15: escreval("Reprovado") |  |  | Reprovado\n');
  });

  it('para: o contador muda na linha do para, com o teste de continuação', async () => {
    const r = await teste(alg('   i, s: inteiro', '   para i de 1 ate 2 faca\n      s <- s + i\n   fimpara'));
    assert.deepStrictEqual(resumo(r), [
      '5: para i de 1 ate 2 faca | i=1 | i <= 2: 1 <= 2 → verdadeiro | ',
      '6: s <- s + i | s=1 |  | ',
      '5: para i de 1 ate 2 faca | i=2 | i <= 2: 2 <= 2 → verdadeiro | ',
      '6: s <- s + i | s=3 |  | ',
      '5: para i de 1 ate 2 faca | i=3 | i <= 2: 3 <= 2 → falso | ',
    ]);
  });

  it('para com passo negativo usa >=', async () => {
    const r = await teste(alg('   i: inteiro', '   para i de 2 ate 1 passo -1 faca\n   fimpara'));
    assert.deepStrictEqual(
      r.linhas.map((l) => l.condicao),
      ['i >= 1: 2 >= 1 → verdadeiro', 'i >= 1: 1 >= 1 → verdadeiro', 'i >= 1: 0 >= 1 → falso'],
    );
  });

  it('enquanto: a condição é registrada a cada volta', async () => {
    const r = await teste(alg('   x: inteiro', '   enquanto x < 2 faca\n      x <- x + 1\n   fimenquanto\n   escreval(x)'));
    assert.deepStrictEqual(resumo(r), [
      '5: enquanto x < 2 faca |  | x < 2 → verdadeiro | ',
      '6: x <- x + 1 | x=1 |  | ',
      '5: enquanto x < 2 faca |  | x < 2 → verdadeiro | ',
      '6: x <- x + 1 | x=2 |  | ',
      '5: enquanto x < 2 faca |  | x < 2 → falso | ',
      '8: escreval(x) |  |  | 2\n',
    ]);
  });

  it('repita…ate: a condição fica na linha do ate', async () => {
    const r = await teste(alg('   x: inteiro', '   repita\n      x <- x + 2\n   ate x >= 3'));
    assert.deepStrictEqual(resumo(r), [
      '5: repita |  |  | ',
      '6: x <- x + 2 | x=2 |  | ',
      '7: ate x >= 3 |  | x >= 3 → falso | ',
      '6: x <- x + 2 | x=4 |  | ',
      '7: ate x >= 3 |  | x >= 3 → verdadeiro | ',
    ]);
  });

  it('escolha: mostra o caso escolhido ou outrocaso', async () => {
    const fonte = alg(
      '   op: inteiro\n   nome: caractere',
      '   leia(op)\n   escolha op\n   caso 1\n      nome <- "um"\n   caso 2, 3\n      nome <- "dois ou três"\n   outrocaso\n      nome <- "outro"\n   fimescolha',
    );
    const r1 = await teste(fonte, ['3']);
    assert.strictEqual(r1.linhas[1].condicao, 'caso 3');
    assert.strictEqual(r1.linhas[2].mudancas.get(1), '"dois ou três"');
    const r2 = await teste(fonte, ['9']);
    assert.strictEqual(r2.linhas[1].condicao, 'outrocaso');
  });

  it('valores lógicos e textos aparecem por extenso e entre aspas', async () => {
    const r = await teste(alg('   ok: logico\n   t: caractere', '   ok <- 2 > 1\n   t <- "oi"'));
    assert.deepStrictEqual(r.iniciais, ['falso', '""']);
    assert.deepStrictEqual(resumo(r), ['6: ok <- 2 > 1 | ok=verdadeiro |  | ', '7: t <- "oi" | t="oi" |  | ']);
  });

  it('código em MAIÚSCULAS gera a mesma tabela (só a instrução muda de caixa)', async () => {
    const min = await teste(lerArquivo('exemplos/03-fibonacci.alg'), ['5']);
    const mai = await teste(lerArquivo('exemplos/03-fibonacci.alg').toUpperCase(), ['5']);
    const semInstrucao = (r: ResultadoTeste) =>
      r.linhas.map((l) => [l.linha, [...l.mudancas], l.condicao?.toLowerCase(), l.tela.toLowerCase()]);
    assert.deepStrictEqual(semInstrucao(mai), semInstrucao(min));
    // 4 comandos iniciais + 6 testes do para + 5 voltas × 4 comandos + escreval
    assert.strictEqual(min.linhas.length, 31);
  });

  it('para no limite de linhas e avisa (laço infinito)', async () => {
    const r = await teste(alg('   x: inteiro', '   enquanto verdadeiro faca\n      x <- x + 1\n   fimenquanto'), [], 10);
    assert.strictEqual(r.linhas.length, 10);
    assert.deepStrictEqual(r.fim, { tipo: 'limite', limite: 10 });
    assert.strictEqual(r.linhas[9].mudancas.get(0), '5');
  });

  it('erro de execução encerra a tabela com a linha e a mensagem', async () => {
    const r = await teste(alg('   a, b: inteiro', '   a <- 10\n   escreval(a \\ b)'));
    assert.strictEqual(r.linhas.length, 2);
    assert.strictEqual(r.fim.tipo, 'erro');
    if (r.fim.tipo === 'erro') {
      assert.strictEqual(r.fim.codigo, 'EXE01');
      assert.strictEqual(r.fim.linha + 1, 6);
      assert.match(r.fim.mensagem, /Divisão por zero/);
    }
  });

  it('cancelar uma entrada lança TesteCancelado', async () => {
    await assert.rejects(teste(lerArquivo('exemplos/01-media.alg'), ['7']), TesteCancelado);
  });

  it('entrada inválida pedida de novo pelo interpretador entra na tela', async () => {
    const r = await teste(alg('   n: inteiro', '   leia(n)'), ['abc', '4']);
    assert.strictEqual(r.linhas.length, 1);
    assert.strictEqual(r.linhas[0].mudancas.get(0), '4');
    assert.match(r.linhas[0].tela, /'abc' não é um número inteiro/);
  });
});

describe('teste de mesa — suporte e auxiliares', () => {
  it('aceita os exemplos só com estruturas básicas e recusa funções e vetores', () => {
    const suporte = (f: string) => verificarSuporte(programa(lerArquivo(`exemplos/${f}`)));
    for (const f of ['01-media.alg', '03-fibonacci.alg', '04-maior-de-tres.alg', '08-menu-escolha.alg', '09-temperatura.alg', '10-contar-vogais.alg']) {
      assert.deepStrictEqual(suporte(f), [], f);
    }
    assert.deepStrictEqual(suporte('02-fatorial.alg'), ["a função 'fatorial' (linha 6)"]);
    assert.match(suporte('06-busca-linear.alg')[0], /^o vetor 'v/);
    const msg = mensagemSemSuporte(suporte('02-fatorial.alg'));
    assert.match(msg, /sequenciais, de decisão .* e de repetição/);
    assert.match(msg, /a função 'fatorial' \(linha 6\)\.$/);
  });

  it('validarEntrada usa as mesmas regras do leia', () => {
    assert.strictEqual(validarEntrada('7', 'inteiro'), undefined);
    assert.match(validarEntrada('7.5', 'inteiro')!, /não é um número inteiro/);
    assert.strictEqual(validarEntrada('3,5', 'real', 'virgula'), undefined);
    assert.strictEqual(validarEntrada('sim', 'logico'), undefined);
  });

  it('condicaoDaLinha tira se/entao, enquanto/faca e ate (com acentos e comentários)', () => {
    assert.strictEqual(condicaoDaLinha('   SE x > 0 ENTÃO // positivo'), 'x > 0');
    assert.strictEqual(condicaoDaLinha('enquanto (a e b) faça'), '(a e b)');
    assert.strictEqual(condicaoDaLinha('ATÉ fim'), 'fim');
  });

  it('exporta em Markdown e CSV, com ou sem repetir os valores', async () => {
    const r = await teste(alg('   a, b: inteiro', '   a <- 1\n   b <- a\n   escreval("x;y")'));
    const md = paraMarkdown(r);
    assert.match(md, /^### Teste de mesa — t$/m);
    assert.match(md, /^\| Passo \| Linha \| Instrução \| a \| b \| Condição \| Tela \|$/m);
    assert.match(md, /^\| 0 \| \| \*valores iniciais\* \| 0 \| 0 \| \| \|$/m);
    assert.match(md, /^\| 2 \| 6 \| `b <- a` \|  \| 1 \|  \|  \|$/m);
    assert.match(paraMarkdown(r, true), /^\| 2 \| 6 \| `b <- a` \| 1 \| 1 \|  \|  \|$/m);
    assert.match(md, /^Fim do algoritmo em 3 passo\(s\)\.$/m);
    const csv = paraCsv(r).split('\r\n');
    assert.strictEqual(csv[0], 'Passo;Linha;Instrução;a;b;Condição;Tela');
    assert.strictEqual(csv[4], '3;7;"escreval(""x;y"")";;;;"x;y"');
  });

  it('o HTML escapa o código e traz política de segurança com nonce', async () => {
    const r = await teste(alg('   t: caractere', '   t <- "<b>&"'));
    const html = htmlTesteDeMesa(r, 'N0NCE', 'vscode-resource:');
    assert.ok(!html.includes('<b>&'), 'o texto do aluno precisa ser escapado');
    assert.ok(html.includes('&lt;b&gt;&amp;'));
    assert.match(html, /script-src 'nonce-N0NCE'/);
    assert.match(html, /<tr data-linha="4" tabindex="0"/);
  });
});

describe('teste de mesa — atribuições', () => {
  it('uma atribuição aparece mesmo quando o valor não muda', async () => {
    const r = await teste(alg('   a, b: inteiro', '   a <- 0\n   b <- 2\n   b <- 2'));
    assert.deepStrictEqual(resumo(r), ['5: a <- 0 | a=0 |  | ', '6: b <- 2 | b=2 |  | ', '7: b <- 2 | b=2 |  | ']);
  });

  it('o leia aparece mesmo quando o valor digitado é igual ao atual', async () => {
    const r = await teste(alg('   a: inteiro', '   leia(a)'), ['0']);
    assert.deepStrictEqual(resumo(r), ['5: leia(a) | a=0 |  | ']);
  });

  it('a atribuição que parou num erro não é marcada', async () => {
    const r = await teste(alg('   a, b: inteiro', '   a <- a \\ b'));
    assert.strictEqual(r.linhas[0].mudancas.size, 0);
    assert.strictEqual(r.fim.tipo, 'erro');
  });
});
