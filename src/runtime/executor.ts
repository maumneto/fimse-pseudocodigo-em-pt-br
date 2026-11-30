/**
 * Compilação (análise estrutural + analisador completo + semântica) e um executor
 * síncrono, usado pelos testes e pelos testes de referência (§6.3).
 */
import { Dialeto } from '../language/keywords';
import { Problema, analisar } from '../language/parser';
import { analisarPrograma } from './analisador';
import { Programa } from './ast';
import { ErroExecucao } from './erros';
import { Interpretador, OpcoesExecucao } from './interpretador';
import { verificarPrograma } from './semantica';

export interface OpcoesCompilacao {
  dialeto?: Dialeto;
  decimal?: 'ponto' | 'virgula';
}

export interface Compilacao {
  programa: Programa;
  /** PSC011–PSC017, para mostrar no editor. */
  problemas: Problema[];
  /** Tudo o que impede a execução: erros estruturais, de sintaxe, semânticos e nomes não declarados. */
  impedimentos: Problema[];
}

export function compilar(texto: string, opcoes: OpcoesCompilacao = {}): Compilacao {
  const estrutural = analisar(texto, { ...opcoes, verificarNaoDeclaradas: false });
  const errosEstruturais = estrutural.problemas.filter((p) => p.severidade === 'erro');
  const { programa, problemas: sintaxe } = analisarPrograma(texto, opcoes);
  if (errosEstruturais.length) {
    return { programa, problemas: [], impedimentos: errosEstruturais };
  }
  const sem = verificarPrograma(programa);
  const problemas = [...sintaxe, ...sem.problemas].sort(
    (a, b) => a.inicio.linha - b.inicio.linha || a.inicio.coluna - b.inicio.coluna,
  );
  const impedimentos = [...problemas.filter((p) => p.severidade === 'erro'), ...sem.naoDeclarados].sort(
    (a, b) => a.inicio.linha - b.inicio.linha || a.inicio.coluna - b.inicio.coluna,
  );
  return { programa, problemas, impedimentos };
}

export interface ResultadoExecucao {
  /** Transcrição do terminal: saída do algoritmo + o que foi digitado (com eco). */
  saida: string;
  erro?: ErroExecucao;
  impedimentos: Problema[];
  /** A execução parou esperando um `leia` sem entrada disponível. */
  faltouEntrada: boolean;
  avisos: string[];
  passos: number;
}

export interface OpcoesExecutor extends OpcoesExecucao, OpcoesCompilacao {
  /** Escreve o que foi "digitado" na saída, como o terminal faz (padrão: true). */
  eco?: boolean;
}

/** Executa um algoritmo de forma síncrona, consumindo `entradas` a cada `leia`. */
export function executarTexto(texto: string, entradas: string[] = [], opcoes: OpcoesExecutor = {}): ResultadoExecucao {
  const comp = compilar(texto, opcoes);
  const res: ResultadoExecucao = { saida: '', impedimentos: comp.impedimentos, faltouEntrada: false, avisos: [], passos: 0 };
  if (comp.impedimentos.length) return res;

  const eco = opcoes.eco ?? true;
  const fila = [...entradas];
  const interp = new Interpretador(comp.programa, { semente: 1, ...opcoes });
  const gen = interp.executar();
  let resposta: string | undefined;
  try {
    for (;;) {
      const r = gen.next(resposta);
      resposta = undefined;
      if (r.done) break;
      const ev = r.value;
      if (ev.tipo === 'escreva') res.saida += ev.texto;
      else if (ev.tipo === 'leia') {
        if (!fila.length) {
          res.faltouEntrada = true;
          gen.return();
          break;
        }
        resposta = fila.shift()!;
        if (eco) res.saida += resposta + '\n';
      } else if (ev.tipo === 'aviso') res.avisos.push(ev.texto);
    }
  } catch (e) {
    if (e instanceof ErroExecucao) res.erro = e;
    else throw e;
  }
  res.passos = interp.totalPassos;
  return res;
}
