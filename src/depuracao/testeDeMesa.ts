/**
 * Teste de mesa (RF27, primeira etapa do módulo de depuração).
 *
 * Executa o algoritmo com o mesmo interpretador do ▶ Executar e monta uma
 * tabela com uma linha por comando executado: a instrução, as variáveis que
 * mudaram, o resultado das condições e o que apareceu na tela.
 *
 * Nesta versão vale para estruturas sequenciais, de decisão (`se`, `escolha`)
 * e de repetição (`enquanto`, `para`, `repita`) com variáveis simples.
 * Funções, procedimentos, vetores e registros ficam para as próximas versões:
 * `verificarSuporte` explica ao aluno o que ainda não é aceito.
 *
 * Este módulo não usa a API do VS Code (só o runtime), para ser testado à parte.
 */
import { Cmd, Programa, TipoBasico, tipoTexto } from '../runtime/ast';
import { ErroExecucao } from '../runtime/erros';
import { Interpretador, ObservadorDecisoes } from '../runtime/interpretador';
import { converterEntrada, formatarValor } from '../runtime/saida';

export interface VariavelTeste {
  nome: string;
  tipo: TipoBasico;
}

export interface LinhaTeste {
  /** Número do passo, a partir de 1. */
  passo: number;
  /** Linha do código (base 0). */
  linha: number;
  /** Texto da instrução, sem o recuo. */
  instrucao: string;
  /** Valores que mudaram neste passo, por índice da variável (já formatados). */
  mudancas: Map<number, string>;
  /** Resultado da condição avaliada neste passo, se houver (ex.: "media >= 7 → verdadeiro"). */
  condicao?: string;
  /** Texto escrito na tela durante o passo. */
  tela: string;
  /** Valor digitado no `leia` deste passo. */
  entradas: string[];
}

export type FimTeste =
  | { tipo: 'fim' }
  | { tipo: 'erro'; linha: number; codigo: string; mensagem: string }
  | { tipo: 'limite'; limite: number };

export interface ResultadoTeste {
  nome: string;
  variaveis: VariavelTeste[];
  /** Valores iniciais (formatados), na ordem de `variaveis`. */
  iniciais: string[];
  linhas: LinhaTeste[];
  /** Entradas usadas, na ordem em que foram pedidas (para repetir o teste). */
  entradas: string[];
  fim: FimTeste;
}

export interface PedidoEntrada {
  /** Quantas entradas já foram dadas antes desta (base 0). */
  indice: number;
  nome: string;
  tipo: TipoBasico;
  linha: number;
}

export interface OpcoesTeste {
  /** Máximo de linhas na tabela (padrão 500). */
  limiteLinhas?: number;
  decimal?: 'ponto' | 'virgula';
  /**
   * Fornece o valor de cada `leia`. Deve devolver um texto já válido para o
   * tipo (use `validarEntrada`), ou `undefined` para cancelar o teste.
   */
  obterEntrada(pedido: PedidoEntrada): PromiseLike<string | undefined> | string | undefined;
}

/** Erro lançado quando o usuário cancela uma entrada. */
export class TesteCancelado extends Error {
  constructor() {
    super('Teste de mesa cancelado.');
  }
}

/**
 * Lista o que o algoritmo usa e o teste de mesa ainda não aceita.
 * Lista vazia = pode gerar o teste de mesa.
 */
export function verificarSuporte(prog: Programa): string[] {
  const motivos: string[] = [];
  for (const r of prog.rotinas) {
    const tipo = r.categoria === 'funcao' ? 'a função' : 'o procedimento';
    motivos.push(`${tipo} '${r.nome}' (linha ${r.pos.linha + 1})`);
  }
  for (const d of prog.globais) {
    const k = d.tipo?.k;
    if (k === 'vetor') motivos.push(`o vetor '${d.nome}: ${tipoTexto(d.tipo)}' (linha ${d.pos.linha + 1})`);
    else if (k === 'registro') motivos.push(`o registro '${d.nome}: ${tipoTexto(d.tipo)}' (linha ${d.pos.linha + 1})`);
  }
  return motivos;
}

/** Mensagem para o aluno quando `verificarSuporte` encontra algo. */
export function mensagemSemSuporte(motivos: string[]): string {
  const lista = motivos.length > 3 ? `${motivos.slice(0, 3).join(', ')} e mais ${motivos.length - 3}` : motivos.join(', ');
  return (
    'Por enquanto o teste de mesa funciona com estruturas sequenciais, de decisão (se, escolha) ' +
    `e de repetição (enquanto, para, repita) usando variáveis simples. Este algoritmo usa ${lista}.`
  );
}

/** Mesma validação do `leia` no terminal: `undefined` se o texto serve, ou a mensagem de erro. */
export function validarEntrada(texto: string, tipo: TipoBasico, decimal?: 'ponto' | 'virgula'): string | undefined {
  const r = converterEntrada(texto, tipo, decimal);
  return r.ok ? undefined : r.mensagem;
}

/** Valor como aparece na tabela: textos entre aspas, lógicos por extenso. */
export function formatarCelula(v: unknown, tipo: TipoBasico): string {
  if (tipo === 'caractere') return `"${String(v)}"`;
  if (tipo === 'logico') return v ? 'verdadeiro' : 'falso';
  return formatarValor(v, tipo).trim();
}

/**
 * Gera o teste de mesa. `fonte` é o texto do algoritmo (para mostrar a
 * instrução de cada passo). Lança `TesteCancelado` se `obterEntrada` devolver `undefined`.
 */
export async function gerarTesteDeMesa(prog: Programa, fonte: string, opcoes: OpcoesTeste): Promise<ResultadoTeste> {
  const linhasFonte = fonte.split(/\r?\n/);
  const limite = Math.max(1, opcoes.limiteLinhas ?? 500);
  const variaveis: VariavelTeste[] = prog.globais.map((d) => ({ nome: d.nome, tipo: (d.tipo?.k ?? 'caractere') as TipoBasico }));

  let atual: LinhaTeste | undefined;
  const observador: ObservadorDecisoes = {
    condicao(_linha, valor) {
      if (atual) atual.condicao = `${condicaoDaLinha(linhasFonte[atual.linha])} → ${valor ? 'verdadeiro' : 'falso'}`;
    },
    para(_linha, contador, valorContador, operador, fim, continua) {
      if (atual) atual.condicao = `${contador} ${operador} ${fim}: ${valorContador} ${operador} ${fim} → ${continua ? 'verdadeiro' : 'falso'}`;
    },
    escolha(_linha, caso) {
      if (atual) atual.condicao = caso ?? 'nenhum caso';
    },
  };

  const interp = new Interpretador(prog, { decimal: opcoes.decimal, entradaInvalida: 'perguntarNovamente', observador, limitePassos: 0 });
  const formatar = () => interp.valoresGlobais.map((v, i) => formatarCelula(v, variaveis[i].tipo));
  const iniciais = formatar();
  let anteriores = iniciais.slice();
  const linhas: LinhaTeste[] = [];
  const entradas: string[] = [];
  const atribuidas = variaveisAtribuidas(prog.corpo);

  /**
   * Fecha o passo atual registrando o que mudou desde o anterior. Uma atribuição
   * aparece na tabela mesmo quando o valor não muda (`x <- 0` com x já 0), como no
   * teste de mesa feito no papel; `concluido = false` quando o comando parou num erro.
   */
  const fechar = (concluido = true) => {
    if (!atual) return;
    const agora = formatar();
    for (let i = 0; i < agora.length; i++) if (agora[i] !== anteriores[i]) atual.mudancas.set(i, agora[i]);
    if (concluido) for (const i of atribuidas.get(atual.linha) ?? []) atual.mudancas.set(i, agora[i]);
    anteriores = agora;
  };

  const gen = interp.executar();
  let resposta: string | undefined;
  let fim: FimTeste = { tipo: 'fim' };
  try {
    for (;;) {
      const r = gen.next(resposta);
      resposta = undefined;
      if (r.done) break;
      const ev = r.value;
      if (ev.tipo === 'passo') {
        fechar();
        if (linhas.length >= limite) {
          atual = undefined;
          fim = { tipo: 'limite', limite };
          break;
        }
        atual = { passo: linhas.length + 1, linha: ev.linha, instrucao: (linhasFonte[ev.linha] ?? '').trim(), mudancas: new Map(), tela: '', entradas: [] };
        linhas.push(atual);
      } else if (ev.tipo === 'escreva') {
        if (atual) atual.tela += ev.texto;
      } else if (ev.tipo === 'limpatela') {
        if (atual) atual.tela += '[tela limpa]\n';
      } else if (ev.tipo === 'leia') {
        const valor = await opcoes.obterEntrada({ indice: entradas.length, nome: ev.nome, tipo: ev.tipoEsperado, linha: ev.linha });
        if (valor === undefined) throw new TesteCancelado();
        entradas.push(valor);
        atual?.entradas.push(valor);
        resposta = valor;
      }
      // 'pausa' e 'aviso' não entram na tabela.
    }
  } catch (e) {
    if (e instanceof TesteCancelado) {
      gen.return(undefined);
      throw e;
    }
    if (!(e instanceof ErroExecucao)) throw e;
    fim = { tipo: 'erro', linha: e.linha ?? interp.linhaAtual, codigo: e.codigo, mensagem: e.message };
  }
  fechar(fim.tipo !== 'erro');
  if (fim.tipo === 'limite') gen.return(undefined);
  return { nome: prog.nome, variaveis, iniciais, linhas, entradas, fim };
}

/** Linha (base 0) → índices das variáveis globais simples que o comando atribui (`<-` ou `leia`). */
function variaveisAtribuidas(cmds: Cmd[], mapa = new Map<number, number[]>()): Map<number, number[]> {
  for (const c of cmds) {
    switch (c.k) {
      case 'atrib':
        if (c.alvo.slot?.global && c.alvo.acessos.length === 0) mapa.set(c.pos.linha, [c.alvo.slot.i]);
        break;
      case 'leia':
        mapa.set(
          c.pos.linha,
          c.alvos.filter((a) => a.slot?.global && a.acessos.length === 0).map((a) => a.slot!.i),
        );
        break;
      case 'se':
        variaveisAtribuidas(c.entao, mapa);
        if (c.senao) variaveisAtribuidas(c.senao, mapa);
        break;
      case 'enquanto':
      case 'para':
      case 'repita':
        variaveisAtribuidas(c.corpo, mapa);
        break;
      case 'escolha':
        for (const caso of c.casos) variaveisAtribuidas(caso.corpo, mapa);
        if (c.outro) variaveisAtribuidas(c.outro, mapa);
        break;
    }
  }
  return mapa;
}

/** Texto da condição de `se`/`enquanto`/`ate` a partir da linha do código. */
export function condicaoDaLinha(linha: string | undefined): string {
  if (!linha) return 'condição';
  const semComentario = linha.replace(/\/\/.*$/, '').trim();
  const m =
    /^(?:se|enquanto)\s+(.*?)\s+(?:ent[aã]o|fa[cç]a)\s*$/i.exec(semComentario) ??
    /^at[eé]\s+(.*)$/i.exec(semComentario);
  return m ? m[1].trim() : semComentario;
}

// ------------------------------------------------------------------ exportação

/** Valores de uma linha da tabela, repetindo ou não os que não mudaram. */
export function valoresDaLinha(r: ResultadoTeste, l: LinhaTeste, repetir: boolean, ultimos: string[]): string[] {
  return r.variaveis.map((_, i) => {
    const mudou = l.mudancas.get(i);
    if (mudou !== undefined) {
      ultimos[i] = mudou;
      return mudou;
    }
    return repetir ? ultimos[i] : '';
  });
}

function textoFim(r: ResultadoTeste): string {
  switch (r.fim.tipo) {
    case 'fim':
      return `Fim do algoritmo em ${r.linhas.length} passo(s).`;
    case 'erro':
      return `Erro na linha ${r.fim.linha + 1}: ${r.fim.mensagem}`;
    case 'limite':
      return `A tabela parou em ${r.fim.limite} passos (limite do teste de mesa). Pode haver um laço infinito.`;
  }
}

function telaEmUmaLinha(t: string): string {
  return t.replace(/\n$/, '').replace(/\n/g, '⏎');
}

/** Tabela em Markdown (para listas de exercício, provas e anotações). */
export function paraMarkdown(r: ResultadoTeste, repetir = false): string {
  const esc = (s: string) => s.replace(/\|/g, '\\|');
  const cab = ['Passo', 'Linha', 'Instrução', ...r.variaveis.map((v) => v.nome), 'Condição', 'Tela'];
  const out = [`### Teste de mesa — ${r.nome}`, '', `| ${cab.join(' | ')} |`, `|${cab.map(() => '---').join('|')}|`];
  out.push(`| 0 | | *valores iniciais* | ${r.iniciais.map(esc).join(' | ')} | | |`);
  const ultimos = r.iniciais.slice();
  for (const l of r.linhas) {
    const celulas = [
      String(l.passo),
      String(l.linha + 1),
      '`' + l.instrucao.replace(/`/g, "'") + '`',
      ...valoresDaLinha(r, l, repetir, ultimos),
      l.condicao ?? '',
      telaEmUmaLinha(l.tela),
    ];
    out.push(`| ${celulas.map(esc).join(' | ')} |`);
  }
  out.push('', textoFim(r));
  if (r.entradas.length) out.push('', `Entradas: ${r.entradas.map((e) => `\`${e}\``).join(', ')}`);
  return out.join('\n') + '\n';
}

/** Tabela em CSV (separador `;`, como o Excel em português espera). */
export function paraCsv(r: ResultadoTeste, repetir = false): string {
  const campo = (s: string) => (/[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const linhas = [['Passo', 'Linha', 'Instrução', ...r.variaveis.map((v) => v.nome), 'Condição', 'Tela']];
  linhas.push(['0', '', 'valores iniciais', ...r.iniciais, '', '']);
  const ultimos = r.iniciais.slice();
  for (const l of r.linhas) {
    linhas.push([String(l.passo), String(l.linha + 1), l.instrucao, ...valoresDaLinha(r, l, repetir, ultimos), l.condicao ?? '', telaEmUmaLinha(l.tela)]);
  }
  return linhas.map((l) => l.map(campo).join(';')).join('\r\n') + '\r\n';
}

export { textoFim };
