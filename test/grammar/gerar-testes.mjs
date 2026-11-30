// Gera os testes de gramática (vscode-tmgrammar-test) em minúsculas e em MAIÚSCULAS.
// Uso: node test/grammar/gerar-testes.mjs
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const S = (s) => `${s}.pseudocodigo`;

// [linha, [[trecho, escopo, ocorrência?], ...]]
const casos = [
  ['algoritmo "Teste"', [['algoritmo', S('keyword.other.structure')], ['"Teste"', S('entity.name.type.program')]]],
  ['var', [['var', S('keyword.other.structure')]]],
  ['   x, total: inteiro', [['x', S('variable.other')], ['inteiro', S('storage.type')]]],
  ['   ok: logico', [['logico', S('storage.type')]]],
  ['   nome: caractere', [['caractere', S('storage.type')]]],
  ['   v: vetor[1..10] de real', [['vetor', S('storage.type')], ['1', S('constant.numeric')], ['..', S('keyword.operator.range')], ['de', S('keyword.control')], ['real', S('storage.type')]]],
  ['   sequencia, entrada, parametro, eleitor: inteiro', [['sequencia', S('variable.other') + ' - ' + S('keyword.control')], ['entrada', S('variable.other') + ' - ' + S('keyword.operator.logical')], ['parametro', S('variable.other') + ' - ' + S('keyword.control')], ['eleitor', S('variable.other')]]],
  ['funcao dobro(n: inteiro): inteiro', [['funcao', S('storage.type.function')], ['dobro', S('entity.name.function')]]],
  ['inicio', [['inicio', S('keyword.other.structure')]]],
  ['   retorne n * 2', [['retorne', S('keyword.control')], ['*', S('keyword.operator.arithmetic')]]],
  ['fimfuncao', [['fimfuncao', S('storage.type.function')]]],
  ['inicio', [['inicio', S('keyword.other.structure')]]],
  ['   x <- 10', [['<-', S('keyword.operator.assignment')], ['10', S('constant.numeric')]]],
  ['   se (x > 5) e nao ok entao', [['se', S('keyword.control')], ['>', S('keyword.operator.comparison')], ['e', S('keyword.operator.logical')], ['nao', S('keyword.operator.logical')], ['entao', S('keyword.control')]]],
  ['      escreval("se entao fimse")', [['escreval', S('support.function.builtin')], ['se', S('string.quoted.double') + ' - ' + S('keyword.control')], ['fimse', S('string.quoted.double') + ' - ' + S('keyword.control')]]],
  ['   senao', [['senao', S('keyword.control')]]],
  ['      ok <- verdadeiro', [['verdadeiro', S('constant.language.boolean')]]],
  ['   fimse', [['fimse', S('keyword.control')]]],
  ['   se não ok então', [['se', S('keyword.control')], ['não', S('keyword.operator.logical')], ['então', S('keyword.control')]]],
  ['      x ← 1', [['←', S('keyword.operator.assignment')]]],
  ['   senão', [['senão', S('keyword.control')]]],
  ['   fimse', [['fimse', S('keyword.control')]]],
  ['   para x de 1 ate 10 passo 2 faca', [['para', S('keyword.control')], ['de', S('keyword.control')], ['ate', S('keyword.control')], ['passo', S('keyword.control')], ['faca', S('keyword.control')]]],
  ['   fimpara', [['fimpara', S('keyword.control')]]],
  ['   enquanto x mod 2 = 0 faça', [['enquanto', S('keyword.control')], ['mod', S('keyword.operator.arithmetic')], ['=', S('keyword.operator.comparison')], ['faça', S('keyword.control')]]],
  ['      x <- dobro(x)  // comentário com se e entao', [['dobro', S('entity.name.function.call')], ['// comentário com se e entao', S('comment.line.double-slash')]]],
  ['   fimenquanto', [['fimenquanto', S('keyword.control')]]],
  ['   repita', [['repita', S('keyword.control')]]],
  ['      x := x - 1', [[':=', S('keyword.operator.assignment')], ['-', S('keyword.operator.arithmetic')]]],
  ['   até x <= 0', [['até', S('keyword.control')], ['<=', S('keyword.operator.comparison')]]],
  ['   { comentário de bloco com fimse }', [['{ comentário de bloco com fimse }', S('comment.block')]]],
  ['   escolha x', [['escolha', S('keyword.control')]]],
  ['      caso 1', [['caso', S('keyword.control')]]],
  ['      outrocaso', [['outrocaso', S('keyword.control')]]],
  ['   fimescolha', [['fimescolha', S('keyword.control')]]],
  ['   se x <> 1 entao fimse', [['<>', S('keyword.operator.comparison')], ['fimse', S('keyword.control')]]],
  ['   escreval(compr(nome), raizq(16), x div 2)', [['compr', S('support.function.builtin')], ['raizq', S('support.function.builtin')], ['div', S('keyword.operator.arithmetic')]]],
  ['   pausa', [['pausa', S('keyword.control')]]],
  ['   pausa <- 1', [['pausa', S('variable.other') + ' - ' + S('keyword.control')]]],
  ['   timer on', [['timer', S('keyword.control')], ['on', S('constant.language')]]],
  ['   aleatorio off', [['aleatorio', S('support.function.builtin')], ['off', S('constant.language')]]],
  ['   on <- off + 1', [['on', S('variable.other')], ['off', S('variable.other')]]],
  ['   x <- randi(6) + rand', [['randi', S('support.function.builtin')], ['rand', S('support.function.builtin')]]],
  ['fimalgoritmo', [['fimalgoritmo', S('keyword.other.structure')]]],
];

function gerar(maiusculas) {
  const titulo = maiusculas ? 'realce com palavras-chave em MAIÚSCULAS' : 'realce com palavras-chave em minúsculas';
  const saida = [`// SYNTAX TEST "source.pseudocodigo" "${titulo}"`];
  for (const [linhaOriginal, assercoes] of casos) {
    const linha = maiusculas ? linhaOriginal.toUpperCase() : linhaOriginal;
    saida.push(linha);
    for (const [trechoOriginal, escopo, ocorrencia = 0] of assercoes) {
      if (!escopo) continue;
      const trecho = maiusculas ? trechoOriginal.toUpperCase() : trechoOriginal;
      // Procura a ocorrência como palavra inteira (para não achar "se" dentro de "senao").
      let col = -1;
      let vistos = 0;
      const ehLetra = (c) => !!c && /[\p{L}\p{N}_]/u.test(c);
      for (let i = linha.indexOf(trecho); i >= 0; i = linha.indexOf(trecho, i + 1)) {
        const palavra = /^[\p{L}]/u.test(trecho);
        if (palavra && (ehLetra(linha[i - 1]) || ehLetra(linha[i + trecho.length]))) continue;
        if (vistos++ === ocorrencia) { col = i; break; }
      }
      if (col < 0) throw new Error(`trecho não encontrado: ${trecho} em ${linha}`);
      if (col < 2) saida.push(`// <${'-'.repeat(trecho.length)} ${escopo}`);
      else saida.push(`//${' '.repeat(col - 2)}${'^'.repeat(trecho.length)} ${escopo}`);
    }
  }
  return saida.join('\n') + '\n';
}

fs.writeFileSync(path.join(aqui, 'realce.alg'), gerar(false));
fs.writeFileSync(path.join(aqui, 'realce-maiusculas.alg'), gerar(true));
console.log('testes de gramática gerados');
