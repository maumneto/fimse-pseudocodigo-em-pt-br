/**
 * Formatação do escreva/escreval (§2.10 — Saída) e conversões do leia (§2.10 — Entrada).
 */
import { normalizar } from '../language/keywords';
import { TipoBasico } from './ast';
import { erro } from './erros';

/** Representação decimal de |x| sem notação científica: { int: "123", frac: "45" }. */
function partesDecimais(x: number): { int: string; frac: string } {
  const s = String(Math.abs(x));
  const m = /^(\d+)(?:\.(\d+))?(?:e([+-]\d+))?$/.exec(s);
  if (!m) return { int: '0', frac: '' };
  let digitos = m[1] + (m[2] ?? '');
  let pontoEm = m[1].length + (m[3] ? Number(m[3]) : 0);
  if (pontoEm <= 0) {
    digitos = '0'.repeat(1 - pontoEm) + digitos;
    pontoEm = 1;
  } else if (pontoEm > digitos.length) {
    digitos = digitos + '0'.repeat(pontoEm - digitos.length);
  }
  return { int: digitos.slice(0, pontoEm).replace(/^0+(?=\d)/, ''), frac: digitos.slice(pontoEm) };
}

/** Soma 1 ao último dígito de uma cadeia de dígitos ("199" → "200"). */
function incrementar(d: string): string {
  const a = d.split('');
  let i = a.length - 1;
  while (i >= 0) {
    if (a[i] === '9') {
      a[i] = '0';
      i--;
    } else {
      a[i] = String(Number(a[i]) + 1);
      return a.join('');
    }
  }
  return '1' + a.join('');
}

/**
 * Arredonda para `casas` decimais (metade para longe do zero) usando a representação
 * decimal do número — assim 2.345 vira 2.35, e não 2.34 (2.345 é 2.34499… em binário).
 * Devolve o texto com exatamente `casas` decimais.
 */
export function arredondarTexto(x: number, casas: number): string {
  const negativo = x < 0;
  const { int, frac } = partesDecimais(x);
  let fracPad = frac.padEnd(casas + 1, '0');
  let todos = int + fracPad.slice(0, casas);
  if (Number(fracPad[casas]) >= 5) todos = incrementar(todos);
  const nInt = todos.length - casas;
  const parteInt = todos.slice(0, nInt) || '0';
  const parteFrac = todos.slice(nInt);
  fracPad = parteFrac;
  const texto = casas > 0 ? `${parteInt}.${fracPad}` : parteInt;
  const ehZero = /^[0.]+$/.test(texto);
  return negativo && !ehZero ? '-' + texto : texto;
}

/** Real sem formato: até 6 casas, sem zeros à direita e sem ponto quando não há parte decimal. */
export function formatarReal(x: number): string {
  if (Number.isNaN(x)) return 'NaN';
  const t = arredondarTexto(x, 6);
  return t.includes('.') ? t.replace(/0+$/, '').replace(/\.$/, '') : t;
}

export function formatarValor(valor: unknown, tipo: TipoBasico, largura?: number, decimais?: number): string {
  for (const [nome, v] of [
    ['largura', largura],
    ['casas decimais', decimais],
  ] as const) {
    if (v !== undefined && (!Number.isInteger(v) || v < 0)) {
      erro('EXE04', `O formato do escreva precisa de números inteiros não negativos, mas a ${nome} é ${formatarReal(v)}.`);
    }
  }
  let s: string;
  switch (tipo) {
    case 'inteiro':
    case 'real': {
      const n = valor as number;
      if (decimais !== undefined) s = arredondarTexto(n, decimais);
      else if (tipo === 'inteiro' && Number.isInteger(n)) s = String(n);
      else s = formatarReal(n);
      break;
    }
    case 'logico':
      s = valor ? 'VERDADEIRO' : 'FALSO';
      break;
    default:
      s = String(valor);
  }
  return largura !== undefined ? s.padStart(largura) : s;
}

// ------------------------------------------------------------------ leia

export type ResultadoConversao = { ok: true; valor: number | string | boolean } | { ok: false; mensagem: string };

const VERDADEIROS = new Set(['verdadeiro', 'v', 'sim', 's']);
const FALSOS = new Set(['falso', 'f', 'nao', 'n']);

export function converterEntrada(linha: string, tipo: TipoBasico, decimal: 'ponto' | 'virgula' = 'ponto'): ResultadoConversao {
  if (tipo === 'caractere') return { ok: true, valor: linha };
  const t = linha.trim();
  switch (tipo) {
    case 'inteiro': {
      if (!/^[+-]?\d+$/.test(t)) {
        return { ok: false, mensagem: t === '' ? 'Digite um número inteiro.' : `'${t}' não é um número inteiro.` };
      }
      const n = Number(t);
      if (!Number.isSafeInteger(n)) return { ok: false, mensagem: `'${t}' é grande demais para o tipo inteiro.` };
      return { ok: true, valor: n };
    }
    case 'real': {
      const padrao = decimal === 'virgula' ? /^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/ : /^[+-]?(\d+(\.\d*)?|\.\d+)$/;
      if (!padrao.test(t)) {
        const dica = decimal === 'ponto' && /^[+-]?\d*,\d+$/.test(t) ? ' Use ponto como separador decimal (ex.: 3.5).' : '';
        return { ok: false, mensagem: t === '' ? 'Digite um número.' : `'${t}' não é um número.${dica}` };
      }
      return { ok: true, valor: Number(t.replace(',', '.')) };
    }
    case 'logico': {
      const n = normalizar(t);
      if (VERDADEIROS.has(n)) return { ok: true, valor: true };
      if (FALSOS.has(n)) return { ok: true, valor: false };
      return { ok: false, mensagem: `'${t}' não é um valor lógico. Digite verdadeiro ou falso (V/F).` };
    }
  }
}
