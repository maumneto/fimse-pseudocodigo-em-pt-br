/**
 * Árvore do programa (AST) usada pela execução (Parte II).
 *
 * As posições são base 0 (linha/coluna). O analisador semântico preenche
 * os campos marcados como "anotado": tipo de cada expressão e endereço
 * (slot) de cada variável, para o interpretador não precisar procurar nomes.
 */

export interface Pos {
  linha: number;
  coluna: number;
}

export type TipoBasico = 'inteiro' | 'real' | 'caractere' | 'logico';

export interface Faixa {
  ini: number;
  fim: number;
}

export type Tipo =
  | { k: TipoBasico }
  | { k: 'vetor'; dims: Faixa[]; elem: Tipo }
  | { k: 'registro'; nome: string; campos: Map<string, { nome: string; tipo: Tipo }> };

/** Tipo ainda não resolvido (como aparece no código). */
export type TipoSintatico =
  | { k: TipoBasico; pos: Pos }
  | { k: 'vetor'; dims: { ini: Expr; fim: Expr }[]; elem: TipoSintatico; pos: Pos }
  | { k: 'nomeado'; nome: string; norm: string; pos: Pos };

/** Endereço de uma variável: global ou local da rotina em execução. */
export interface Slot {
  global: boolean;
  i: number;
  /** parâmetro por referência: a posição guarda um endereço (Ref) em vez do valor */
  ref?: boolean;
}

export type Acesso = { k: 'indice'; exprs: Expr[]; pos: Pos } | { k: 'campo'; nome: string; norm: string; pos: Pos };

export interface Alvo {
  k: 'alvo';
  nome: string;
  norm: string;
  acessos: Acesso[];
  pos: Pos;
  /** anotado */
  slot?: Slot;
  /** anotado: tipo final (depois dos acessos) */
  tipo?: Tipo;
  /** anotado: valor de constante (alvo sem acessos que é uma const) */
  constante?: { valor: number | string | boolean; tipo: TipoBasico };
}

export type OpBinario =
  | '+' | '-' | '*' | '/' | '\\' | 'div' | 'mod' | '%' | '^'
  | '=' | '<>' | '<' | '>' | '<=' | '>='
  | 'e' | 'ou' | 'xou';

export type Expr = (
  | { k: 'num'; valor: number; inteiro: boolean }
  | { k: 'texto'; valor: string }
  | { k: 'logico'; valor: boolean }
  | Omit<Alvo, 'pos' | 'tipo'>
  | { k: 'chamada'; nome: string; norm: string; args: Expr[]; nativa?: boolean; rotina?: Rotina }
  | { k: 'un'; op: '-' | '+' | 'nao'; e: Expr }
  | { k: 'bin'; op: OpBinario; a: Expr; b: Expr; posOp: Pos }
) & {
  pos: Pos;
  /** anotado: tipo do resultado */
  tipo?: Tipo;
  /** anotado: a expressão não chama funções do usuário (pode ser avaliada sem gerador) */
  puro?: boolean;
};

export interface ArgEscreva {
  e: Expr;
  largura?: Expr;
  decimais?: Expr;
}

export interface ValorCaso {
  de: Expr;
  ate?: Expr;
}

export type Cmd = (
  | { k: 'atrib'; alvo: Alvo; e: Expr }
  | { k: 'se'; cond: Expr; entao: Cmd[]; senao?: Cmd[] }
  | { k: 'enquanto'; cond: Expr; corpo: Cmd[] }
  | { k: 'para'; v: Alvo; de: Expr; ate: Expr; passo?: Expr; corpo: Cmd[] }
  | { k: 'repita'; corpo: Cmd[]; cond: Expr; posAte: Pos }
  | { k: 'escolha'; e: Expr; casos: { valores: ValorCaso[]; corpo: Cmd[]; pos: Pos }[]; outro?: Cmd[] }
  | { k: 'chamada'; nome: string; norm: string; args: Expr[]; nativa?: boolean; rotina?: Rotina }
  | { k: 'escreva'; novaLinha: boolean; args: ArgEscreva[] }
  | { k: 'leia'; alvos: Alvo[] }
  | { k: 'retorne'; e?: Expr }
  | { k: 'interrompa' }
  | { k: 'limpatela' }
  | { k: 'pausa' }
  | { k: 'naoSuportado'; comando: string }
) & { pos: Pos };

export interface Declaracao {
  nome: string;
  norm: string;
  tipoSint: TipoSintatico;
  pos: Pos;
  /** anotado */
  tipo?: Tipo;
}

export interface Parametro extends Declaracao {
  ref: boolean;
}

export interface Rotina {
  categoria: 'funcao' | 'procedimento';
  nome: string;
  norm: string;
  params: Parametro[];
  retornoSint?: TipoSintatico;
  locais: Declaracao[];
  corpo: Cmd[];
  pos: Pos;
  posFim?: Pos;
  /** anotado */
  retorno?: Tipo;
  /** anotado: quantidade de slots locais (parâmetros + variáveis locais) */
  totalSlots?: number;
}

export interface Constante {
  nome: string;
  norm: string;
  e: Expr;
  pos: Pos;
  /** anotado */
  valor?: number | string | boolean;
  tipo?: TipoBasico;
}

export interface DefRegistro {
  nome: string;
  norm: string;
  campos: Declaracao[];
  pos: Pos;
}

export interface Programa {
  nome: string;
  constantes: Constante[];
  registros: DefRegistro[];
  globais: Declaracao[];
  rotinas: Rotina[];
  corpo: Cmd[];
  pos: Pos;
}

export function tipoTexto(t: Tipo | undefined): string {
  if (!t) return '?';
  switch (t.k) {
    case 'vetor':
      return `vetor[${t.dims.map((d) => `${d.ini}..${d.fim}`).join(', ')}] de ${tipoTexto(t.elem)}`;
    case 'registro':
      return t.nome;
    default:
      return t.k;
  }
}

export const T_INTEIRO: Tipo = { k: 'inteiro' };
export const T_REAL: Tipo = { k: 'real' };
export const T_TEXTO: Tipo = { k: 'caractere' };
export const T_LOGICO: Tipo = { k: 'logico' };

export function ehNumerico(t: Tipo | undefined): boolean {
  return !!t && (t.k === 'inteiro' || t.k === 'real');
}

export function ehBasico(t: Tipo | undefined): t is { k: TipoBasico } {
  return !!t && (t.k === 'inteiro' || t.k === 'real' || t.k === 'caractere' || t.k === 'logico');
}
