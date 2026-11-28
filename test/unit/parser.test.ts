import * as assert from 'assert';
import { analisar, blocoAbertoNaLinha, simbolosVisiveis, tokenNaPosicao } from '../../src/language/parser';
import { analisarLinhas, codigos, lerArquivo } from './auxiliar';

describe('parser — blocos', () => {
  it('casa abertura, intermediárias e fechamento do se', () => {
    const a = analisarLinhas(['se x > 0 entao', '   y <- 1', 'senao', '   y <- 2', 'fimse'], { verificarNaoDeclaradas: false });
    assert.strictEqual(a.blocos.length, 1);
    assert.deepStrictEqual(a.blocos[0].partes.map((p) => p.norm), ['se', 'entao', 'senao', 'fimse']);
  });

  it('aninhamento: o fimse externo pertence ao se externo', () => {
    const a = analisarLinhas(
      ['se a entao', '   se b entao', '      x <- 1', '   fimse', 'fimse'],
      { verificarNaoDeclaradas: false },
    );
    const externo = a.blocos[0];
    assert.strictEqual(externo.fechamento!.inicio.linha, 4);
    assert.strictEqual(externo.filhos[0].fechamento!.inicio.linha, 3);
  });

  it('aguenta 6 níveis de aninhamento', () => {
    const l = [
      'algoritmo "x"',
      'inicio',
      '   para i de 1 ate 2 faca',
      '      enquanto a faca',
      '         repita',
      '            se b entao',
      '               escolha c',
      '                  caso 1',
      '                     x <- 1',
      '               fimescolha',
      '            fimse',
      '         ate d',
      '      fimenquanto',
      '   fimpara',
      'fimalgoritmo',
    ];
    const a = analisarLinhas(l, { verificarNaoDeclaradas: false });
    assert.deepStrictEqual(a.problemas, []);
    assert.strictEqual(a.todosBlocos.length, 6);
    assert.ok(a.todosBlocos.every((b) => b.fechamento));
  });

  it('distingue o ate do para do ate do repita', () => {
    const a = analisarLinhas(
      ['repita', '   para i de 1 ate 10 faca', '      x <- i', '   fimpara', 'ate x > 5'],
      { verificarNaoDeclaradas: false },
    );
    assert.deepStrictEqual(a.problemas, []);
    const repita = a.blocos[0];
    assert.strictEqual(repita.fechamento!.inicio.linha, 4);
    assert.deepStrictEqual(repita.filhos[0].partes.map((p) => p.norm), ['para', 'de', 'ate', 'faca', 'fimpara']);
  });

  it('aceita caixas misturadas no mesmo bloco', () => {
    const a = analisarLinhas(['SE x > 0 entao', '   y <- 1', 'FimSe'], { verificarNaoDeclaradas: false });
    assert.deepStrictEqual(a.problemas, []);
  });

  it('aceita formas acentuadas em MAIÚSCULAS', () => {
    const a = analisarLinhas(
      ['ALGORITMO "A"', 'VAR', '   X: INTEIRO', 'INÍCIO', '   ENQUANTO X < 3 FAÇA', '      X <- X + 1', '   FIMENQUANTO', '   SE NÃO (X = 3) ENTÃO', '   SENÃO', '   FIMSE', 'FIMALGORITMO'],
    );
    assert.deepStrictEqual(codigos(a), []);
  });
});

describe('parser — diagnósticos', () => {
  const sv = { verificarNaoDeclaradas: false };

  it('PSC001: bloco sem fechamento, com correção antes da próxima linha de mesmo recuo', () => {
    const a = analisarLinhas(['se x entao', '   y <- 1', 'z <- 2'], sv);
    assert.deepStrictEqual(codigos(a), ['PSC001@1']);
    const c = a.problemas[0].correcao!;
    assert.deepStrictEqual(c, { tipo: 'inserirLinha', linha: 2, texto: 'fimse', titulo: "Adicionar 'fimse'" });
    assert.match(a.problemas[0].mensagem, /aberto na linha 1 não foi fechado. Adicione 'fimse'/);
  });

  it('PSC001: bloco interno sem fechamento quando o externo fecha', () => {
    const a = analisarLinhas(['enquanto a faca', '   se b entao', '      x <- 1', 'fimenquanto'], sv);
    assert.deepStrictEqual(codigos(a), ['PSC001@2']);
    const c = a.problemas[0].correcao!;
    assert.strictEqual(c.tipo, 'inserirLinha');
    assert.strictEqual((c as { linha: number }).linha, 3);
    assert.strictEqual((c as { texto: string }).texto, '   fimse');
  });

  it('PSC001 em MAIÚSCULAS sugere fechamento em MAIÚSCULAS', () => {
    const a = analisarLinhas(['SE X ENTAO', '   Y <- 1'], sv);
    assert.strictEqual((a.problemas[0].correcao as { texto: string }).texto, 'FIMSE');
  });

  it('PSC002: fechamento sem abertura', () => {
    const a = analisarLinhas(['x <- 1', 'fimpara'], sv);
    assert.deepStrictEqual(codigos(a), ['PSC002@2']);
  });

  it('PSC002: senao fora de se e ate sem repita', () => {
    assert.deepStrictEqual(codigos(analisarLinhas(['senao'], sv)), ['PSC002@1']);
    assert.deepStrictEqual(codigos(analisarLinhas(['ate x'], sv)), ['PSC002@1']);
  });

  it('PSC003: fechamento trocado, com correção', () => {
    const a = analisarLinhas(['se x entao', '   y <- 1', 'fimenquanto'], sv);
    assert.deepStrictEqual(codigos(a), ['PSC003@3']);
    assert.deepStrictEqual(a.problemas[0].correcao, { tipo: 'substituir', texto: 'fimse', titulo: "Trocar por 'fimse'" });
  });

  it('PSC004: se sem entao, enquanto/para sem faca', () => {
    assert.deepStrictEqual(codigos(analisarLinhas(['se x > 1', 'fimse'], sv)), ['PSC004@1']);
    assert.deepStrictEqual(codigos(analisarLinhas(['enquanto x', 'fimenquanto'], sv)), ['PSC004@1']);
    assert.deepStrictEqual(codigos(analisarLinhas(['para i de 1 ate 3', 'fimpara'], sv)), ['PSC004@1']);
    const c = analisarLinhas(['SE X', 'FIMSE'], sv).problemas[0].correcao;
    assert.deepStrictEqual(c, { tipo: 'anexar', linha: 0, texto: ' ENTAO', titulo: "Adicionar 'ENTAO' no fim da linha" });
  });

  it('PSC005: variável não declarada, com correção de declaração', () => {
    const a = analisarLinhas(['algoritmo "a"', 'var', '   x: inteiro', 'inicio', '   x <- y', 'fimalgoritmo']);
    assert.deepStrictEqual(codigos(a), ['PSC005@5']);
    const c = a.problemas[0].correcao!;
    assert.strictEqual(c.tipo, 'declarar');
    if (c.tipo === 'declarar') {
      assert.strictEqual(c.nome, 'y');
      assert.strictEqual(c.escopo.secaoVar!.ultimaDeclaracao, 2);
      assert.strictEqual(c.escopo.secaoVar!.recuoDeclaracao, '   ');
    }
  });

  it('PSC005 respeita escopo: local de uma função não vale em outra', () => {
    const a = analisarLinhas([
      'algoritmo "a"',
      'procedimento p()',
      'var',
      '   local: inteiro',
      'inicio',
      '   local <- 1',
      'fimprocedimento',
      'inicio',
      '   local <- 2',
      '   p()',
      'fimalgoritmo',
    ]);
    assert.deepStrictEqual(codigos(a), ['PSC005@9']);
  });

  it('PSC005 pode ser desligado e não aparece no dialeto livre', () => {
    const linhas = ['inicio', '   x <- 1', 'fimalgoritmo'];
    assert.ok(!codigos(analisarLinhas(linhas, { verificarNaoDeclaradas: false })).some((c) => c.startsWith('PSC005')));
    assert.ok(!codigos(analisarLinhas(linhas, { dialeto: 'livre' })).some((c) => c.startsWith('PSC005')));
  });

  it('PSC006: variável declarada e nunca usada', () => {
    const a = analisarLinhas(['algoritmo "a"', 'var', '   x, sobra: inteiro', 'inicio', '   leia(x)', 'fimalgoritmo']);
    assert.deepStrictEqual(codigos(a), ['PSC006@3']);
    assert.match(a.problemas[0].mensagem, /'sobra'/);
  });

  it('PSC007: função sem retorne', () => {
    const a = analisarLinhas(['funcao f(): inteiro', 'inicio', 'fimfuncao']);
    assert.deepStrictEqual(codigos(a), ['PSC007@1']);
  });

  it('PSC008: atribuição com =, inclusive em vetor e campo', () => {
    const a = analisarLinhas(['x = 1', 'v[i + 1] = 2', 'p.x = 3', 'se x = 1 entao', 'fimse'], sv);
    assert.deepStrictEqual(codigos(a), ['PSC008@1', 'PSC008@2', 'PSC008@3']);
  });

  it('PSC008 não dispara em const', () => {
    const a = analisarLinhas(['const', '   MAX = 10'], sv);
    assert.deepStrictEqual(codigos(a), []);
  });

  it('PSC009 e PSC010: texto e comentário não fechados', () => {
    assert.deepStrictEqual(codigos(analisarLinhas(['escreval("oi)'], sv)), ['PSC009@1']);
    assert.deepStrictEqual(codigos(analisarLinhas(['{ comentário', 'sem fim'], sv)), ['PSC010@1']);
  });

  it('código incompleto (digitando) não quebra o analisador', () => {
    for (const parcial of ['se', 'para i de', 'funcao', 'funcao f(', 'escolha', 'caso', 'algoritmo', 'var x:', '"', '{', 'x <-', ')']) {
      assert.doesNotThrow(() => analisar(parcial), parcial);
    }
  });
});

describe('parser — símbolos', () => {
  const a = analisar(lerArquivo('test/fixtures/completo.alg'));

  it('arquivo completo do documento: só o aviso de "aprovado" não usado', () => {
    assert.deepStrictEqual(codigos(a), ['PSC006@7']);
  });

  it('nome do algoritmo, globais e rotinas', () => {
    assert.strictEqual(a.algoritmo!.nome, 'MediaDaTurma');
    assert.deepStrictEqual(a.globais.map((g) => g.nome), ['notas', 'n', 'i', 'soma', 'media', 'aprovado']);
    assert.strictEqual(a.globais[0].tipo, 'vetor[1..50] de real');
    const f = a.rotinas[0];
    assert.strictEqual(f.nome, 'calcularMedia');
    assert.deepStrictEqual(f.params!.map((p) => `${p.nome}:${p.tipo}`), ['total:real', 'qtd:inteiro']);
    assert.strictEqual(f.retorno, 'real');
  });

  it('referências: usos apontam para a declaração', () => {
    const media = a.globais.find((g) => g.nome === 'media')!;
    assert.strictEqual(media.usos.length, 3);
    const t = tokenNaPosicao(a, 23, 4)!; // "media" em "media <- calcularMedia(...)"
    assert.strictEqual(a.referencias.get(t), media);
  });

  it('símbolos visíveis dentro da função incluem parâmetros', () => {
    const nomes = simbolosVisiveis(a, 10).map((s) => s.nome);
    assert.ok(nomes.includes('total') && nomes.includes('qtd') && nomes.includes('soma'));
    assert.ok(!simbolosVisiveis(a, 20).some((s) => s.nome === 'total'));
  });

  it('a versão em MAIÚSCULAS produz os mesmos diagnósticos e símbolos', () => {
    const m = analisar(lerArquivo('test/fixtures/completo-maiusculas.alg'));
    assert.deepStrictEqual(codigos(m), codigos(a));
    assert.deepStrictEqual(m.globais.map((g) => g.norm), a.globais.map((g) => g.norm));
    assert.deepStrictEqual(m.nivel, a.nivel);
    assert.strictEqual(m.todosBlocos.length, a.todosBlocos.length);
  });

  it('tipo registro, campos e const', () => {
    const r = analisarLinhas([
      'algoritmo "r"',
      'const',
      '   MAX = 3',
      'tipo',
      '   Aluno = registro',
      '      nome: caractere',
      '      nota: real',
      '   fimregistro',
      'var',
      '   turma: vetor[1..MAX] de Aluno',
      'inicio',
      '   turma[1].nome <- "Ana"',
      '   escreval(turma[1].nota)',
      'fimalgoritmo',
    ]);
    assert.deepStrictEqual(codigos(r), []);
    const tipo = r.globais.find((g) => g.categoria === 'tipo')!;
    assert.deepStrictEqual(tipo.filhos.map((c) => c.nome), ['nome', 'nota']);
    assert.strictEqual(r.globais.find((g) => g.categoria === 'constante')!.valor, '3');
  });

  it('bloco aberto na linha (para o autocompletar)', () => {
    const r = analisarLinhas(['escolha x', '   caso 1', '      '], { verificarNaoDeclaradas: false });
    assert.strictEqual(blocoAbertoNaLinha(r, 2)!.def.id, 'escolha');
  });
});
