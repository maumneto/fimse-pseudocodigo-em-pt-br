import * as fs from 'fs';
import * as path from 'path';
import { Analise, analisar, OpcoesAnalise } from '../../src/language/parser';

/** Raiz do projeto, a partir de out-test/test/unit. */
export const RAIZ = path.resolve(__dirname, '../../..');

export function lerArquivo(relativo: string): string {
  return fs.readFileSync(path.join(RAIZ, relativo), 'utf8');
}

/** Códigos dos problemas no formato "PSC001@3" (linha base 1). */
export function codigos(a: Analise): string[] {
  return a.problemas.map((p) => `${p.codigo}@${p.inicio.linha + 1}`);
}

export function analisarLinhas(linhas: string[], opcoes?: OpcoesAnalise): Analise {
  return analisar(linhas.join('\n'), opcoes);
}

/**
 * Limite de tempo para os testes de desempenho. Quando a cobertura está sendo
 * medida (c8 define NODE_V8_COVERAGE), o código instrumentado roda bem mais
 * devagar; aí o limite triplica. Nos testes normais vale o limite original.
 */
export function limiteDeTempo(ms: number): number {
  return process.env.NODE_V8_COVERAGE ? ms * 3 : ms;
}
