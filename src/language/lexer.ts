import { ClassePalavra, Dialeto, classificar, nativasDoDialeto, normalizar } from './keywords';

export type TipoToken =
  | 'palavra'
  | 'numero'
  | 'texto'
  | 'caractere'
  | 'operador'
  | 'pontuacao'
  | 'comentario'
  | 'desconhecido';

export interface Posicao {
  linha: number; // base 0
  coluna: number; // base 0
}

export interface Token {
  tipo: TipoToken;
  texto: string;
  /** Para palavras: forma canônica (minúsculas, sem acento). Para os demais: o próprio texto. */
  norm: string;
  classe?: ClassePalavra;
  inicio: Posicao;
  fim: Posicao;
  /** Deslocamentos no texto (fim exclusivo). */
  offset: number;
  offsetFim: number;
  /** String/comentário sem o delimitador de fechamento. */
  naoFechado?: boolean;
  /** Comentário de bloco que ocupa mais de uma linha. */
  multilinha?: boolean;
}

export interface OpcoesLexer {
  dialeto?: Dialeto;
  decimal?: 'ponto' | 'virgula';
}

const INICIO_IDENT = /[\p{L}_]/u;
const CONT_IDENT = /[\p{L}\p{N}_̀-ͯ]/u;
const DIGITO = /[0-9]/;

/** Operadores ordenados do mais longo para o mais curto. */
const OPERADORES = ['<-', ':=', '<=', '>=', '<>', '!=', '..', '←', '+', '-', '*', '/', '\\', '^', '%', '=', '<', '>'];
const PONTUACAO = new Set(['(', ')', '[', ']', ',', ';', ':', '.']);

/**
 * Converte o texto em tokens. Quebras de linha não viram token:
 * cada token carrega sua posição (linha/coluna).
 */
export function tokenizar(texto: string, opcoes: OpcoesLexer = {}): Token[] {
  const nativas = nativasDoDialeto(opcoes.dialeto ?? 'visualg');
  const decimalVirgula = opcoes.decimal === 'virgula';
  const tokens: Token[] = [];

  let i = 0;
  let linha = 0;
  let inicioLinha = 0;
  const n = texto.length;

  const pos = (offset: number): Posicao => ({ linha, coluna: offset - inicioLinha });

  const emitir = (tipo: TipoToken, inicio: number, fim: number, posInicio: Posicao, extra: Partial<Token> = {}) => {
    const t = texto.slice(inicio, fim);
    tokens.push({
      tipo,
      texto: t,
      norm: t,
      inicio: posInicio,
      fim: pos(fim),
      offset: inicio,
      offsetFim: fim,
      ...extra,
    });
  };

  while (i < n) {
    const c = texto[i];

    // Quebra de linha (\n, \r\n ou \r)
    if (c === '\n' || c === '\r') {
      i += c === '\r' && texto[i + 1] === '\n' ? 2 : 1;
      linha++;
      inicioLinha = i;
      continue;
    }

    // Espaços
    if (c === ' ' || c === '\t' || c === '\f' || c === '\v' || c === ' ' || c === '﻿') {
      i++;
      continue;
    }

    const ini = i;
    const posIni = pos(i);

    // Comentário de linha //
    if (c === '/' && texto[i + 1] === '/') {
      while (i < n && texto[i] !== '\n' && texto[i] !== '\r') i++;
      emitir('comentario', ini, i, posIni);
      continue;
    }

    // Comentário de bloco { ... } ou /* ... */
    if (c === '{' || (c === '/' && texto[i + 1] === '*')) {
      const fechamento = c === '{' ? '}' : '*/';
      i += c === '{' ? 1 : 2;
      let fechou = false;
      const linhaIni = linha;
      while (i < n) {
        if (texto.startsWith(fechamento, i)) {
          i += fechamento.length;
          fechou = true;
          break;
        }
        const ch = texto[i];
        if (ch === '\n' || ch === '\r') {
          i += ch === '\r' && texto[i + 1] === '\n' ? 2 : 1;
          linha++;
          inicioLinha = i;
          continue;
        }
        i++;
      }
      emitir('comentario', ini, i, posIni, {
        naoFechado: !fechou,
        multilinha: linha !== linhaIni,
      });
      continue;
    }

    // Texto "..."  (termina na mesma linha)
    if (c === '"' || c === '“' || c === '”') {
      i++;
      let fechou = false;
      while (i < n && texto[i] !== '\n' && texto[i] !== '\r') {
        if (texto[i] === '"' || texto[i] === '”' || texto[i] === '“') {
          i++;
          fechou = true;
          break;
        }
        i++;
      }
      emitir('texto', ini, i, posIni, { naoFechado: !fechou });
      continue;
    }

    // Caractere '...'
    if (c === "'") {
      i++;
      let fechou = false;
      while (i < n && texto[i] !== '\n' && texto[i] !== '\r') {
        if (texto[i] === "'") {
          i++;
          fechou = true;
          break;
        }
        i++;
      }
      emitir('caractere', ini, i, posIni, { naoFechado: !fechou });
      continue;
    }

    // Número
    if (DIGITO.test(c)) {
      while (i < n && DIGITO.test(texto[i])) i++;
      const sep = texto[i];
      if ((sep === '.' || (decimalVirgula && sep === ',')) && DIGITO.test(texto[i + 1] ?? '')) {
        i++;
        while (i < n && DIGITO.test(texto[i])) i++;
      }
      emitir('numero', ini, i, posIni);
      continue;
    }

    // Palavra (identificador ou palavra-chave)
    if (INICIO_IDENT.test(c)) {
      i++;
      while (i < n && CONT_IDENT.test(texto[i])) i++;
      const t = texto.slice(ini, i);
      const norm = normalizar(t);
      tokens.push({
        tipo: 'palavra',
        texto: t,
        norm,
        classe: classificar(norm, nativas),
        inicio: posIni,
        fim: pos(i),
        offset: ini,
        offsetFim: i,
      });
      continue;
    }

    // Operadores
    const op = OPERADORES.find((o) => texto.startsWith(o, i));
    if (op) {
      i += op.length;
      emitir('operador', ini, i, posIni);
      continue;
    }

    if (PONTUACAO.has(c)) {
      i++;
      emitir('pontuacao', ini, i, posIni);
      continue;
    }

    // Qualquer outro caractere (inclusive pares substitutos de emoji)
    const cp = texto.codePointAt(i)!;
    i += cp > 0xffff ? 2 : 1;
    emitir('desconhecido', ini, i, posIni);
  }

  return tokens;
}

/** Operadores de atribuição aceitos. */
export const ATRIBUICOES = new Set(['<-', '←', ':=']);

export function ehAtribuicao(t: Token | undefined): boolean {
  return !!t && t.tipo === 'operador' && ATRIBUICOES.has(t.texto);
}
