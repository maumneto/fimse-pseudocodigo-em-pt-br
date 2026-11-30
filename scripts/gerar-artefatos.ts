/**
 * Gera, a partir das listas de src/language/keywords.ts e src/templates/estruturas.ts:
 *   - syntaxes/pseudocodigo.tmLanguage.json  (RF02)
 *   - snippets/pseudocodigo.json             (RF04)
 *
 * Execute com:  npm run gerar
 */
import * as fs from 'fs';
import * as path from 'path';
import {
  BOOLEANOS,
  FORMAS_ACENTUADAS,
  NATIVAS_PORTUGOL_EXTRAS,
  NATIVAS_VISUALG,
  OPERADORES_ARITMETICOS_PALAVRA,
  OPERADORES_LOGICOS,
  PALAVRAS_CONTROLE,
  PALAVRAS_ESTRUTURA,
  PALAVRAS_SUBROTINA,
  TIPOS,
} from '../src/language/keywords';
import { gerarArquivoDeSnippets } from '../src/templates/estruturas';

const RAIZ = path.resolve(__dirname, '..');

/** Fronteiras de palavra que entendem letras acentuadas (\b falharia em "então"). */
const ANTES = '(?<![\\p{L}\\p{N}_])';
const DEPOIS = '(?![\\p{L}\\p{N}_])';

/** "entao" + "então" → "ent[aã]o" */
function variantes(palavra: string): string {
  const acentuada = FORMAS_ACENTUADAS[palavra];
  if (!acentuada || acentuada.length !== palavra.length) return palavra;
  let r = '';
  for (let i = 0; i < palavra.length; i++) {
    r += palavra[i] === acentuada[i] ? palavra[i] : `[${palavra[i]}${acentuada[i]}]`;
  }
  return r;
}

function alternativas(palavras: readonly string[]): string {
  return [...new Set(palavras)]
    .sort((a, b) => b.length - a.length)
    .map(variantes)
    .join('|');
}

function regraPalavras(palavras: readonly string[], escopo: string) {
  return { match: `(?i)${ANTES}(?:${alternativas(palavras)})${DEPOIS}`, name: `${escopo}.pseudocodigo` };
}

const IDENT = '[\\p{L}_][\\p{L}\\p{N}_]*';

const gramatica = {
  $schema: 'https://raw.githubusercontent.com/martinring/tmlanguage/master/tmlanguage.json',
  name: 'Pseudocódigo',
  scopeName: 'source.pseudocodigo',
  patterns: [
    { include: '#comentarios' },
    { include: '#textos' },
    { include: '#comandos-contexto' },
    { include: '#cabecalho-algoritmo' },
    { include: '#declaracao-rotina' },
    { include: '#palavras' },
    { include: '#numeros' },
    { include: '#operadores' },
    { include: '#chamadas' },
    { include: '#identificadores' },
  ],
  repository: {
    comentarios: {
      patterns: [
        {
          name: 'comment.line.double-slash.pseudocodigo',
          match: '(//).*$',
          captures: { 1: { name: 'punctuation.definition.comment.pseudocodigo' } },
        },
        {
          name: 'comment.block.pseudocodigo',
          begin: '\\{',
          end: '\\}',
          beginCaptures: { 0: { name: 'punctuation.definition.comment.begin.pseudocodigo' } },
          endCaptures: { 0: { name: 'punctuation.definition.comment.end.pseudocodigo' } },
        },
        {
          name: 'comment.block.pseudocodigo',
          begin: '/\\*',
          end: '\\*/',
          beginCaptures: { 0: { name: 'punctuation.definition.comment.begin.pseudocodigo' } },
          endCaptures: { 0: { name: 'punctuation.definition.comment.end.pseudocodigo' } },
        },
      ],
    },
    textos: {
      patterns: [
        {
          name: 'string.quoted.double.pseudocodigo',
          begin: '["“”]',
          end: '(["“”])|$',
          beginCaptures: { 0: { name: 'punctuation.definition.string.begin.pseudocodigo' } },
          endCaptures: { 1: { name: 'punctuation.definition.string.end.pseudocodigo' } },
        },
        {
          name: 'string.quoted.single.pseudocodigo',
          begin: "'",
          end: "(')|$",
          beginCaptures: { 0: { name: 'punctuation.definition.string.begin.pseudocodigo' } },
          endCaptures: { 1: { name: 'punctuation.definition.string.end.pseudocodigo' } },
        },
      ],
    },
    // RF26: palavras de contexto — só nestas posições; em outros lugares são identificadores.
    'comandos-contexto': {
      patterns: [
        {
          match: '(?i)^\\s*(pausa)\\s*(?=$|//|\\{)',
          captures: { 1: { name: 'keyword.control.pseudocodigo' } },
        },
        {
          match: `(?i)${ANTES}(aleatorio)\\s+(on|off)${DEPOIS}`,
          captures: {
            1: { name: 'support.function.builtin.pseudocodigo' },
            2: { name: 'constant.language.pseudocodigo' },
          },
        },
        {
          match: `(?i)^\\s*(timer)\\s+(?:(on|off)${DEPOIS}|(?=\\d))`,
          captures: {
            1: { name: 'keyword.control.pseudocodigo' },
            2: { name: 'constant.language.pseudocodigo' },
          },
        },
      ],
    },
    'cabecalho-algoritmo': {
      match: `(?i)${ANTES}(algoritmo)\\s+((["“”])[^"“”]*(["“”])?)`,
      captures: {
        1: { name: 'keyword.other.structure.pseudocodigo' },
        2: { name: 'string.quoted.double.pseudocodigo entity.name.type.program.pseudocodigo' },
      },
    },
    'declaracao-rotina': {
      match: `(?i)${ANTES}(${alternativas(['funcao', 'procedimento'])})\\s+(${IDENT})`,
      captures: {
        1: { name: 'storage.type.function.pseudocodigo' },
        2: { name: 'entity.name.function.pseudocodigo' },
      },
    },
    palavras: {
      patterns: [
        regraPalavras(PALAVRAS_SUBROTINA, 'storage.type.function'),
        regraPalavras(PALAVRAS_ESTRUTURA, 'keyword.other.structure'),
        regraPalavras(PALAVRAS_CONTROLE, 'keyword.control'),
        regraPalavras(TIPOS, 'storage.type'),
        regraPalavras(OPERADORES_LOGICOS, 'keyword.operator.logical'),
        regraPalavras(OPERADORES_ARITMETICOS_PALAVRA, 'keyword.operator.arithmetic'),
        regraPalavras(BOOLEANOS, 'constant.language.boolean'),
        regraPalavras([...NATIVAS_VISUALG, ...NATIVAS_PORTUGOL_EXTRAS], 'support.function.builtin'),
      ],
    },
    numeros: {
      name: 'constant.numeric.pseudocodigo',
      match: `${ANTES}\\d+(?:\\.\\d+)?${DEPOIS}`,
    },
    operadores: {
      patterns: [
        { name: 'keyword.operator.assignment.pseudocodigo', match: '<-|←|:=' },
        { name: 'keyword.operator.comparison.pseudocodigo', match: '<>|!=|<=|>=|=|<|>' },
        { name: 'keyword.operator.range.pseudocodigo', match: '\\.\\.' },
        { name: 'keyword.operator.arithmetic.pseudocodigo', match: '[-+*/\\\\^%]' },
        { name: 'punctuation.separator.pseudocodigo', match: '[,;:]' },
      ],
    },
    chamadas: {
      match: `(${IDENT})(?=\\s*\\()`,
      captures: { 1: { name: 'entity.name.function.call.pseudocodigo' } },
    },
    identificadores: {
      name: 'variable.other.pseudocodigo',
      match: IDENT,
    },
  },
};

function gravar(relativo: string, conteudo: unknown) {
  const destino = path.join(RAIZ, relativo);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, JSON.stringify(conteudo, null, 2) + '\n', 'utf8');
  console.log(`gerado: ${relativo}`);
}

gravar('syntaxes/pseudocodigo.tmLanguage.json', gramatica);
gravar('snippets/pseudocodigo.json', gerarArquivoDeSnippets());
