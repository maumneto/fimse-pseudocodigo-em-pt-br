/**
 * Tabela de blocos (§2.8) — FONTE ÚNICA usada por indentação, dobra,
 * destaque de pares, diagnósticos e formatação.
 */

export type IdBloco =
  | 'algoritmo'
  | 'se'
  | 'escolha'
  | 'enquanto'
  | 'para'
  | 'repita'
  | 'funcao'
  | 'procedimento'
  | 'registro';

export interface DefinicaoBloco {
  id: IdBloco;
  /** Palavra que abre o bloco. */
  abre: string;
  /** Palavras intermediárias que pertencem ao bloco. */
  intermediarias: readonly string[];
  /** Palavra que fecha o bloco. */
  fecha: string;
  /**
   * Palavra obrigatória na linha de abertura (`se ... entao`, `enquanto ... faca`).
   * Enquanto ela não aparece, o bloco está com o "cabeçalho aberto".
   */
  exigeNoCabecalho?: string;
  /** Intermediárias que só valem dentro do cabeçalho (ex.: `de`, `ate`, `passo` do `para`). */
  intermediariasDoCabecalho?: readonly string[];
  /** Intermediárias que começam uma linha no mesmo nível da abertura (`senao`, `var`, `inicio`). */
  intermediariasNoNivelBase?: readonly string[];
  /** Intermediárias que começam linha um nível acima da abertura (`caso`, `outrocaso`). */
  intermediariasNoNivelInterno?: readonly string[];
}

export const BLOCOS: readonly DefinicaoBloco[] = [
  {
    id: 'algoritmo',
    abre: 'algoritmo',
    intermediarias: ['var', 'inicio', 'tipo', 'const'],
    intermediariasNoNivelBase: ['var', 'inicio', 'tipo', 'const'],
    fecha: 'fimalgoritmo',
  },
  {
    id: 'se',
    abre: 'se',
    intermediarias: ['entao', 'senao'],
    exigeNoCabecalho: 'entao',
    intermediariasNoNivelBase: ['senao'],
    fecha: 'fimse',
  },
  {
    id: 'escolha',
    abre: 'escolha',
    intermediarias: ['caso', 'outrocaso'],
    intermediariasNoNivelInterno: ['caso', 'outrocaso'],
    fecha: 'fimescolha',
  },
  {
    id: 'enquanto',
    abre: 'enquanto',
    intermediarias: ['faca'],
    exigeNoCabecalho: 'faca',
    fecha: 'fimenquanto',
  },
  {
    id: 'para',
    abre: 'para',
    intermediarias: ['de', 'ate', 'passo', 'faca'],
    intermediariasDoCabecalho: ['de', 'ate', 'passo'],
    exigeNoCabecalho: 'faca',
    fecha: 'fimpara',
  },
  {
    id: 'repita',
    abre: 'repita',
    intermediarias: [],
    fecha: 'ate',
  },
  {
    id: 'funcao',
    abre: 'funcao',
    intermediarias: ['var', 'inicio'],
    intermediariasNoNivelBase: ['var', 'inicio'],
    fecha: 'fimfuncao',
  },
  {
    id: 'procedimento',
    abre: 'procedimento',
    intermediarias: ['var', 'inicio'],
    intermediariasNoNivelBase: ['var', 'inicio'],
    fecha: 'fimprocedimento',
  },
  {
    id: 'registro',
    abre: 'registro',
    intermediarias: [],
    fecha: 'fimregistro',
  },
];

export const BLOCO_POR_ABERTURA = new Map<string, DefinicaoBloco>(BLOCOS.map((b) => [b.abre, b]));

/** Fechamentos "exclusivos" (fim*). O `ate` do `repita` é tratado à parte, pois também é intermediária do `para`. */
export const BLOCO_POR_FECHAMENTO = new Map<string, DefinicaoBloco>(
  BLOCOS.filter((b) => b.fecha !== 'ate').map((b) => [b.fecha, b]),
);

export const BLOCO_REPITA = BLOCO_POR_ABERTURA.get('repita')!;

export function definicao(id: IdBloco): DefinicaoBloco {
  return BLOCOS.find((b) => b.id === id)!;
}
