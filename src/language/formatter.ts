/**
 * Formatador (RF10). Função pura: recebe o texto e devolve o texto formatado.
 *
 * Garantias:
 *  - não altera o número de linhas (permite formatar só um trecho);
 *  - nunca altera o conteúdo de textos e comentários;
 *  - é idempotente: formatar duas vezes dá o mesmo resultado.
 */
import { Estilo, ehPalavraDaLinguagem, escreverPalavra } from './keywords';
import { ATRIBUICOES, Token } from './lexer';
import { Analise, OpcoesAnalise, analisar } from './parser';

export interface OpcoesFormatacao extends Estilo {
  tamanhoTab: number;
  usarEspacos: boolean;
}

const BINARIOS = new Set(['<-', '←', ':=', '=', '<>', '!=', '<', '>', '<=', '>=', '+', '-', '*', '/', '\\', '^', '%']);

/** Pode a palavra/token anterior ser o fim de um valor? (decide se `-` é unário) */
function terminaValor(t: Token): boolean {
  if (t.tipo === 'numero' || t.tipo === 'texto' || t.tipo === 'caractere') return true;
  if (t.texto === ')' || t.texto === ']') return true;
  if (t.tipo === 'palavra') {
    return t.classe === 'ident' || t.classe === 'nativa' || t.classe === 'booleano';
  }
  return false;
}

function espacoEntre(a: Token, b: Token, unario: boolean, lacunaOriginal: number): string {
  if (b.tipo === 'comentario') return ' '.repeat(Math.max(1, lacunaOriginal));
  if (a.texto === '(' || a.texto === '[' || a.texto === '.') return '';
  if (b.texto === ')' || b.texto === ']' || b.texto === ',' || b.texto === ';' || b.texto === '.') return '';
  if (b.texto === ':') return '';
  if (a.texto === ',' || a.texto === ';') return ' ';
  if (a.texto === ':') return b.tipo === 'numero' ? '' : ' ';
  if (a.texto === '..' || b.texto === '..') return '';
  if (b.texto === '(') {
    return a.tipo === 'palavra' && (a.classe === 'ident' || a.classe === 'nativa') ? '' : ' ';
  }
  if (b.texto === '[') {
    return a.tipo === 'palavra' || a.texto === ']' || a.texto === ')' ? '' : ' ';
  }
  if (a.tipo === 'operador' && unario) return '';
  if (BINARIOS.has(a.texto) && a.tipo === 'operador') return ' ';
  if (BINARIOS.has(b.texto) && b.tipo === 'operador') return ' ';
  if (a.tipo === 'desconhecido' || b.tipo === 'desconhecido') return lacunaOriginal > 0 ? ' ' : '';
  return ' ';
}

function transformar(t: Token, op: OpcoesFormatacao): string {
  if (t.tipo === 'palavra' && t.classe && ehPalavraDaLinguagem(t.classe)) {
    return escreverPalavra(t.norm, op, t.texto);
  }
  if (t.tipo === 'operador' && ATRIBUICOES.has(t.texto)) return op.atribuicao;
  return t.texto;
}

/** Formata uma linha a partir de seus tokens (sem o recuo). */
function formatarLinha(toks: Token[], op: OpcoesFormatacao): string {
  let s = '';
  let anterior: Token | undefined;
  let antesDoAnterior: Token | undefined;
  for (const t of toks) {
    if (anterior) {
      // `-` / `+` unário: depois de operador, abertura, separador ou início de expressão
      const anteriorEhUnario =
        anterior.tipo === 'operador' &&
        (anterior.texto === '-' || anterior.texto === '+') &&
        (!antesDoAnterior || !terminaValor(antesDoAnterior));
      const lacuna = t.offset - anterior.offsetFim;
      s += espacoEntre(anterior, t, anteriorEhUnario, lacuna);
    }
    s += transformar(t, op);
    antesDoAnterior = anterior;
    anterior = t;
  }
  return s;
}

export function formatarAnalise(a: Analise, op: OpcoesFormatacao): string[] {
  const unidade = op.usarEspacos ? ' '.repeat(op.tamanhoTab) : '\t';
  const saida: string[] = [];

  for (let L = 0; L < a.linhas.length; L++) {
    const original = a.linhas[L];
    const nivel = a.nivel[L];
    const toks = a.tokensPorLinha[L];

    if (nivel === null) {
      saida.push(original); // dentro de comentário de bloco
      continue;
    }
    if (toks.length === 0) {
      saida.push('');
      continue;
    }
    const recuo = unidade.repeat(Math.max(0, nivel));
    const ultimo = toks[toks.length - 1];
    if (ultimo.multilinha) {
      // Linha que abre um comentário de bloco: só reindenta e preserva o resto.
      const antes = toks.slice(0, -1);
      const prefixo = antes.length ? formatarLinha(antes, op) + ' ' : '';
      saida.push(recuo + prefixo + original.slice(ultimo.inicio.coluna));
      continue;
    }
    saida.push((recuo + formatarLinha(toks, op)).replace(/[ \t]+$/, ''));
  }
  return saida;
}

export function formatarTexto(texto: string, op: OpcoesFormatacao, analise: OpcoesAnalise = {}): string {
  const a = analisar(texto, analise);
  const eol = texto.includes('\r\n') ? '\r\n' : '\n';
  return formatarAnalise(a, op).join(eol);
}
