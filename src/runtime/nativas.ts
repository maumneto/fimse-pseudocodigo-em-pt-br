/**
 * Funções nativas executáveis (§2.7). Cada uma declara aridade, tipos aceitos
 * e tipo de retorno (usados pela verificação semântica) e a implementação.
 */
import { T_INTEIRO, T_REAL, T_TEXTO, Tipo, ehNumerico } from './ast';
import { erro } from './erros';
import { formatarReal } from './saida';

export type TipoParam = 'num' | 'texto' | 'qualquer';

export interface ContextoNativa {
  aleatorio: () => number;
}

export interface Nativa {
  params: TipoParam[];
  retorno: (args: (Tipo | undefined)[]) => Tipo | undefined;
  fn: (args: unknown[], ctx: ContextoNativa) => unknown;
}

const n = (x: unknown) => x as number;
const t = (x: unknown) => x as string;

const mesmoTipoNumerico = (args: (Tipo | undefined)[]) => (args[0]?.k === 'inteiro' ? T_INTEIRO : T_REAL);

function inteiroSeguro(v: number, nome: string): number {
  if (!Number.isSafeInteger(v)) erro('EXE11', `O resultado de ${nome} é grande demais para o tipo inteiro.`);
  return v;
}

function finito(v: number, nome: string): number {
  if (!Number.isFinite(v)) erro('EXE11', `O resultado de ${nome} é grande demais.`);
  return v;
}

/** Arredonda para o inteiro mais próximo, com a metade para longe do zero. */
export function arredondar(x: number): number {
  const r = Math.sign(x) * Math.round(Math.abs(x));
  return r === 0 ? 0 : r;
}

export const NATIVAS: Readonly<Record<string, Nativa>> = {
  abs: { params: ['num'], retorno: mesmoTipoNumerico, fn: ([x]) => Math.abs(n(x)) },
  raizq: {
    params: ['num'],
    retorno: () => T_REAL,
    fn: ([x]) => (n(x) < 0 ? erro('EXE06', `raizq de número negativo (${formatarReal(n(x))}).`) : Math.sqrt(n(x))),
  },
  quad: {
    params: ['num'],
    retorno: mesmoTipoNumerico,
    fn: ([x]) => (Number.isInteger(n(x)) ? inteiroSeguro(n(x) * n(x), 'quad') : finito(n(x) * n(x), 'quad')),
  },
  exp: {
    params: ['num', 'num'],
    retorno: (a) => (a[0]?.k === 'inteiro' && a[1]?.k === 'inteiro' ? T_INTEIRO : T_REAL),
    fn: ([b, e]) => potencia(n(b), n(e), ehPotenciaInteira(n(b), n(e)), 'exp'),
  },
  potencia: {
    params: ['num', 'num'],
    retorno: (a) => (a[0]?.k === 'inteiro' && a[1]?.k === 'inteiro' ? T_INTEIRO : T_REAL),
    fn: ([b, e]) => potencia(n(b), n(e), ehPotenciaInteira(n(b), n(e)), 'potencia'),
  },
  log: {
    params: ['num'],
    retorno: () => T_REAL,
    fn: ([x]) => (n(x) <= 0 ? erro('EXE06', `log de ${formatarReal(n(x))}: o valor precisa ser maior que zero.`) : Math.log10(n(x))),
  },
  logn: {
    params: ['num'],
    retorno: () => T_REAL,
    fn: ([x]) => (n(x) <= 0 ? erro('EXE06', `logn de ${formatarReal(n(x))}: o valor precisa ser maior que zero.`) : Math.log(n(x))),
  },
  sen: { params: ['num'], retorno: () => T_REAL, fn: ([x]) => Math.sin(n(x)) },
  cos: { params: ['num'], retorno: () => T_REAL, fn: ([x]) => Math.cos(n(x)) },
  tan: { params: ['num'], retorno: () => T_REAL, fn: ([x]) => Math.tan(n(x)) },
  int: { params: ['num'], retorno: () => T_INTEIRO, fn: ([x]) => inteiroSeguro(Math.trunc(n(x)) || 0, 'int') },
  arredonda: { params: ['num'], retorno: () => T_INTEIRO, fn: ([x]) => inteiroSeguro(arredondar(n(x)), 'arredonda') },
  pi: { params: [], retorno: () => T_REAL, fn: () => Math.PI },
  rand: { params: [], retorno: () => T_REAL, fn: (_, ctx) => ctx.aleatorio() },
  randi: {
    params: ['num'],
    retorno: () => T_INTEIRO,
    fn: ([x], ctx) => {
      const lim = Math.trunc(n(x));
      if (lim <= 0) erro('EXE06', `randi precisa de um limite maior que zero, mas recebeu ${formatarReal(n(x))}.`);
      return Math.floor(ctx.aleatorio() * lim);
    },
  },
  compr: { params: ['texto'], retorno: () => T_INTEIRO, fn: ([s]) => [...t(s)].length },
  tamanho: { params: ['texto'], retorno: () => T_INTEIRO, fn: ([s]) => [...t(s)].length },
  copia: {
    params: ['texto', 'num', 'num'],
    retorno: () => T_TEXTO,
    fn: ([s, p, q]) => {
      const chars = [...t(s)];
      const ini = n(p);
      const qtd = n(q);
      if (!Number.isInteger(ini) || !Number.isInteger(qtd) || ini < 1 || qtd < 0) {
        erro('EXE06', `copia(texto, ${formatarReal(ini)}, ${formatarReal(qtd)}): a posição começa em 1 e a quantidade não pode ser negativa.`);
      }
      if (ini > chars.length + 1) {
        erro('EXE06', `copia: a posição ${ini} passa do fim do texto, que tem ${chars.length} caractere(s).`);
      }
      return chars.slice(ini - 1, ini - 1 + qtd).join('');
    },
  },
  maiusc: { params: ['texto'], retorno: () => T_TEXTO, fn: ([s]) => t(s).toUpperCase() },
  minusc: { params: ['texto'], retorno: () => T_TEXTO, fn: ([s]) => t(s).toLowerCase() },
  pos: {
    params: ['texto', 'texto'],
    retorno: () => T_INTEIRO,
    fn: ([sub, s]) => {
      const i = t(s).indexOf(t(sub));
      return i < 0 ? 0 : [...t(s).slice(0, i)].length + 1;
    },
  },
  asc: {
    params: ['texto'],
    retorno: () => T_INTEIRO,
    fn: ([s]) => (t(s).length === 0 ? erro('EXE06', 'asc de um texto vazio.') : t(s).codePointAt(0)),
  },
  carac: {
    params: ['num'],
    retorno: () => T_TEXTO,
    fn: ([c]) => {
      const v = n(c);
      if (!Number.isInteger(v) || v < 0 || v > 0x10ffff) erro('EXE06', `carac(${formatarReal(v)}): código de caractere inválido.`);
      return String.fromCodePoint(v);
    },
  },
  numpcarac: {
    params: ['num'],
    retorno: () => T_TEXTO,
    fn: ([x]) => formatarReal(n(x)),
  },
  caracpnum: {
    params: ['texto'],
    retorno: () => T_REAL,
    fn: ([s]) => {
      const v = t(s).trim();
      if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(v)) erro('EXE06', `caracpnum: '${t(s)}' não é um número.`);
      return Number(v);
    },
  },
};

const ehPotenciaInteira = (b: number, e: number) => Number.isInteger(b) && Number.isInteger(e) && e >= 0;

/** Potência (§2.10). `inteiro` = os dois operandos são do tipo inteiro (resultado inteiro se o expoente não for negativo). */
export function potencia(b: number, e: number, inteiro: boolean, nome = '^'): number {
  const rotulo = nome === '^' ? 'a potência' : nome;
  if (b === 0 && e < 0) erro('EXE01', `Divisão por zero: ${rotulo} com base 0 e expoente negativo.`);
  const r = b ** e;
  if (Number.isNaN(r)) erro('EXE06', `Não é possível elevar ${formatarReal(b)} a ${formatarReal(e)} (base negativa com expoente não inteiro).`);
  if (inteiro && e >= 0) return inteiroSeguro(r, rotulo);
  return finito(r, rotulo);
}

/** Verifica se um tipo é aceito por um parâmetro de função nativa. */
export function aceita(param: TipoParam, tipo: Tipo | undefined): boolean {
  if (!tipo) return true;
  switch (param) {
    case 'num':
      return ehNumerico(tipo);
    case 'texto':
      return tipo.k === 'caractere';
    default:
      return tipo.k !== 'vetor' && tipo.k !== 'registro';
  }
}

export const NATIVAS_SEM_PARENTESES = new Set(['pi', 'rand']);

/** Gerador pseudoaleatório com semente (RNF14): mulberry32. */
export function geradorAleatorio(semente: number): () => number {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

