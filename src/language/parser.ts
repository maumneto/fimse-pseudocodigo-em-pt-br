/**
 * Analisador tolerante a erros.
 *
 * Uma única passada sobre os tokens produz tudo o que os providers precisam:
 *  - árvore de blocos (dobra, destaque de pares, formatação);
 *  - nível de indentação de cada linha (formatador);
 *  - tabela de símbolos com escopos (Outline, hover, autocompletar, PSC005/006);
 *  - lista de problemas com correções sugeridas (diagnósticos e quick fixes).
 *
 * Não depende da API do VS Code: pode ser testado com Mocha puro.
 */
import { BLOCO_POR_ABERTURA, BLOCO_POR_FECHAMENTO, BLOCO_REPITA, DefinicaoBloco } from './blocks';
import { Dialeto, aplicarCaixaDe } from './keywords';
import { OpcoesLexer, Posicao, Token, ehAtribuicao, tokenizar } from './lexer';

export interface Bloco {
  def: DefinicaoBloco;
  abertura: Token;
  /** Todas as palavras do bloco: abertura, intermediárias e fechamento. */
  partes: Token[];
  fechamento?: Token;
  pai?: Bloco;
  filhos: Bloco[];
  /** true enquanto falta o `entao`/`faca` da linha de abertura. */
  cabecalhoAberto: boolean;
  /** Nível de indentação da linha de abertura. */
  base: number;
  /** Nível de indentação atual do conteúdo. */
  conteudo: number;
  /** Símbolo associado (algoritmo, função, procedimento ou tipo registro). */
  simbolo?: Simbolo;
}

export type CategoriaSimbolo =
  | 'algoritmo'
  | 'variavel'
  | 'constante'
  | 'parametro'
  | 'funcao'
  | 'procedimento'
  | 'tipo'
  | 'campo';

export interface InfoEscopo {
  /** Recuo (texto) da linha de cabeçalho: `algoritmo`, `funcao` ou `procedimento`. */
  recuoCabecalho: string;
  secaoVar?: { linhaVar: number; ultimaDeclaracao: number; recuoDeclaracao?: string };
  linhaInicio?: number;
}

export interface Simbolo {
  nome: string;
  norm: string;
  categoria: CategoriaSimbolo;
  tipo?: string;
  token: Token;
  /** Rotina dona (undefined = escopo global). */
  dono?: Simbolo;
  filhos: Simbolo[];
  params?: Simbolo[];
  retorno?: string;
  temRetorne?: boolean;
  usos: Token[];
  bloco?: Bloco;
  escopo?: InfoEscopo;
  /** Texto do valor de uma constante. */
  valor?: string;
}

export type CodigoProblema =
  | 'PSC001'
  | 'PSC002'
  | 'PSC003'
  | 'PSC004'
  | 'PSC005'
  | 'PSC006'
  | 'PSC007'
  | 'PSC008'
  | 'PSC009'
  | 'PSC010'
  | 'PSC011'
  | 'PSC012'
  | 'PSC013'
  | 'PSC014'
  | 'PSC015'
  | 'PSC016'
  | 'PSC017';

export type Severidade = 'erro' | 'aviso' | 'info';

export type Correcao =
  /** Insere uma linha inteira antes da linha `linha` (-1 = fim do documento). */
  | { tipo: 'inserirLinha'; linha: number; texto: string; titulo: string }
  /** Substitui o texto do intervalo do problema. */
  | { tipo: 'substituir'; texto: string; titulo: string }
  /** Acrescenta texto no fim de uma linha. */
  | { tipo: 'anexar'; linha: number; texto: string; titulo: string }
  /** Troca `=` pelo operador de atribuição configurado. */
  | { tipo: 'atribuicao' }
  /** Declara a variável no `var` do escopo. */
  | { tipo: 'declarar'; nome: string; escopo: InfoEscopo };

export interface Problema {
  codigo: CodigoProblema;
  mensagem: string;
  severidade: Severidade;
  inicio: Posicao;
  fim: Posicao;
  correcao?: Correcao;
}

export interface Analise {
  texto: string;
  linhas: string[];
  tokens: Token[];
  /** Tokens agrupados pela linha em que começam. */
  tokensPorLinha: Token[][];
  /** Linhas que ficam dentro de um comentário de bloco (formatação preserva). */
  linhaDentroDeComentario: boolean[];
  blocos: Bloco[];
  todosBlocos: Bloco[];
  donoDoToken: Map<Token, Bloco>;
  /** Identificador → símbolo a que se refere (declaração ou uso). */
  referencias: Map<Token, Simbolo>;
  problemas: Problema[];
  algoritmo?: Simbolo;
  /** Variáveis, constantes e tipos globais. */
  globais: Simbolo[];
  rotinas: Simbolo[];
  escopoGlobal: InfoEscopo;
  /** Nível de indentação calculado por linha (null = manter como está). */
  nivel: (number | null)[];
}

export interface OpcoesAnalise extends OpcoesLexer {
  dialeto?: Dialeto;
  /** PSC005 (default: true). */
  verificarNaoDeclaradas?: boolean;
}

const ROTINAS = new Set(['funcao', 'procedimento']);

function recuoDe(linha: string): string {
  return /^[\t ]*/.exec(linha)?.[0] ?? '';
}

function larguraRecuo(linha: string): number {
  let w = 0;
  for (const ch of recuoDe(linha)) w += ch === '\t' ? 4 : 1;
  return w;
}

/**
 * Palavras de contexto do VisuAlg (RF26): só têm significado especial nestas posições;
 * em qualquer outro lugar continuam sendo identificadores comuns.
 */
export function ehPalavraDeContexto(cod: Token[], k: number): boolean {
  const t = cod[k];
  if (t.norm === 'pausa') return cod.length === 1;
  if (t.norm === 'timer') {
    const prox = cod[1];
    return k === 0 && !!prox && !(ehAtribuicao(prox) || ['=', '[', '.', '('].includes(prox.texto));
  }
  if (t.norm === 'on' || t.norm === 'off') {
    const ant = cod[k - 1];
    return !!ant && (ant.norm === 'aleatorio' || ant.norm === 'timer');
  }
  return false;
}

/** Junta tokens de um tipo: `vetor[1..10] de inteiro`. */
export function textoDoTipo(toks: Token[]): string {
  let s = '';
  let anterior: Token | undefined;
  for (const t of toks) {
    if (t.tipo === 'comentario') continue;
    if (anterior) {
      const ehValor = (x: Token) =>
        x.tipo === 'palavra' || x.tipo === 'numero' || x.texto === ']' || x.texto === ')';
      if ((ehValor(anterior) && t.tipo === 'palavra') || anterior.texto === ',') s += ' ';
    }
    s += t.texto;
    anterior = t;
  }
  return s;
}

export function analisar(texto: string, opcoes: OpcoesAnalise = {}): Analise {
  const dialeto = opcoes.dialeto ?? 'visualg';
  const verificarNaoDeclaradas = (opcoes.verificarNaoDeclaradas ?? true) && dialeto !== 'livre';
  const verificarVariaveis = dialeto !== 'livre';

  const tokens = tokenizar(texto, opcoes);
  const linhas = texto.split(/\r\n|\r|\n/);
  const tokensPorLinha: Token[][] = linhas.map(() => []);
  const linhaDentroDeComentario: boolean[] = linhas.map(() => false);
  for (const t of tokens) {
    tokensPorLinha[t.inicio.linha].push(t);
    if (t.multilinha) {
      for (let l = t.inicio.linha + 1; l <= t.fim.linha && l < linhas.length; l++) linhaDentroDeComentario[l] = true;
    }
  }

  const problemas: Problema[] = [];
  const blocos: Bloco[] = [];
  const todosBlocos: Bloco[] = [];
  const donoDoToken = new Map<Token, Bloco>();
  const referencias = new Map<Token, Simbolo>();
  const globais: Simbolo[] = [];
  const rotinas: Simbolo[] = [];
  const escopoGlobal: InfoEscopo = { recuoCabecalho: '' };
  const nivel: (number | null)[] = linhas.map(() => 0);
  const tokensDeclaracao = new Set<Token>();
  const usos: { token: Token; rotina?: Simbolo; chamada: boolean }[] = [];

  let algoritmo: Simbolo | undefined;
  const pilha: Bloco[] = [];
  let secao: 'var' | 'const' | 'tipo' | null = null;
  let rotinaAtual: Simbolo | undefined;
  let tipoAtual: Simbolo | undefined; // tipo registro cujos campos estão sendo lidos

  const topo = () => pilha[pilha.length - 1];
  const escopoAtual = (): InfoEscopo => rotinaAtual?.escopo ?? escopoGlobal;

  const problema = (
    codigo: CodigoProblema,
    severidade: Severidade,
    mensagem: string,
    ini: Token,
    fim: Token = ini,
    correcao?: Correcao,
  ) => {
    problemas.push({ codigo, severidade, mensagem, inicio: ini.inicio, fim: fim.fim, correcao });
  };

  const linha1 = (t: Token) => t.inicio.linha + 1;

  // ---------------------------------------------------------------- blocos
  const parte = (b: Bloco, t: Token) => {
    b.partes.push(t);
    donoDoToken.set(t, b);
  };

  const declarar = (s: Simbolo) => {
    if (s.dono) s.dono.filhos.push(s);
    else globais.push(s);
    referencias.set(s.token, s);
    tokensDeclaracao.add(s.token);
  };

  const novoSimbolo = (nome: Token, categoria: CategoriaSimbolo, extra: Partial<Simbolo> = {}): Simbolo => ({
    nome: nome.texto,
    norm: nome.norm,
    categoria,
    token: nome,
    filhos: [],
    usos: [],
    ...extra,
  });

  const rotinaEnvolvente = (): Simbolo | undefined => {
    for (let j = pilha.length - 1; j >= 0; j--) {
      if (ROTINAS.has(pilha[j].def.id) && pilha[j].simbolo) return pilha[j].simbolo;
    }
    return undefined;
  };

  const encerrar = (b: Bloco) => {
    const idx = pilha.lastIndexOf(b);
    if (idx >= 0) pilha.splice(idx, 1);
    if (ROTINAS.has(b.def.id)) {
      const s = b.simbolo;
      if (s && s.categoria === 'funcao' && !s.temRetorne && verificarVariaveis) {
        problema('PSC007', 'aviso', `A função '${s.nome}' não tem 'retorne'. Toda função deve devolver um valor.`, s.token);
      }
      rotinaAtual = rotinaEnvolvente();
      secao = null;
    }
    if (b.def.id === 'registro') tipoAtual = undefined;
    if (b.def.id === 'algoritmo') secao = null;
  };

  const textoFechamento = (b: Bloco, modelo: Token) => {
    const palavra = b.def.fecha === 'ate' ? 'ate' : b.def.fecha;
    return aplicarCaixaDe(modelo.texto, palavra);
  };

  /** Primeira linha após a abertura com recuo menor ou igual — heurística para inserir o fechamento. */
  const linhaParaFechamento = (b: Bloco): number => {
    const l0 = b.abertura.inicio.linha;
    const w = larguraRecuo(linhas[l0]);
    for (let l = l0 + 1; l < linhas.length; l++) {
      if (linhaDentroDeComentario[l]) continue;
      const cod = tokensPorLinha[l].filter((t) => t.tipo !== 'comentario');
      if (cod.length === 0) continue;
      if (donoDoToken.get(cod[0]) === b) continue;
      if (larguraRecuo(linhas[l]) <= w) return l;
    }
    return -1;
  };

  const naoFechado = (b: Bloco, linhaInsercao?: number) => {
    const fecha = textoFechamento(b, b.abertura);
    const sugestao = b.def.id === 'repita' ? `${fecha} <condição>` : fecha;
    const linhaIns = linhaInsercao ?? linhaParaFechamento(b);
    const recuo = recuoDe(linhas[b.abertura.inicio.linha]);
    problema(
      'PSC001',
      'erro',
      `O bloco '${b.abertura.texto}' aberto na linha ${linha1(b.abertura)} não foi fechado. Adicione '${sugestao}'.`,
      b.abertura,
      b.abertura,
      {
        tipo: 'inserirLinha',
        linha: linhaIns,
        texto: recuo + (b.def.id === 'repita' ? `${fecha} condicao` : fecha),
        titulo: `Adicionar '${sugestao}'`,
      },
    );
  };

  const abrir = (def: DefinicaoBloco, t: Token, base: number): Bloco => {
    const pai = topo();
    const b: Bloco = {
      def,
      abertura: t,
      partes: [t],
      filhos: [],
      pai,
      cabecalhoAberto: !!def.exigeNoCabecalho,
      base,
      conteudo: base + 1,
    };
    donoDoToken.set(t, b);
    (pai ? pai.filhos : blocos).push(b);
    todosBlocos.push(b);
    pilha.push(b);
    return b;
  };

  const concluir = (b: Bloco, t: Token) => {
    b.fechamento = t;
    parte(b, t);
    encerrar(b);
  };

  const fechar = (t: Token, alvo: DefinicaoBloco) => {
    const atual = topo();
    if (atual && atual.def === alvo) {
      concluir(atual, t);
      return;
    }
    let idx = -1;
    for (let j = pilha.length - 1; j >= 0; j--) {
      if (pilha[j].def === alvo) {
        idx = j;
        break;
      }
    }
    if (idx >= 0) {
      // Os blocos acima do alvo ficaram sem fechamento.
      for (let j = pilha.length - 1; j > idx; j--) {
        const b = pilha[j];
        naoFechado(b, t.inicio.linha);
        b.cabecalhoAberto = false;
        encerrar(b);
      }
      concluir(pilha[pilha.length - 1], t);
      return;
    }
    if (!atual || alvo === BLOCO_REPITA) {
      const abre = alvo.abre;
      problema(
        'PSC002',
        'erro',
        alvo === BLOCO_REPITA
          ? `'${t.texto}' sem 'repita' correspondente.`
          : `'${t.texto}' sem '${abre}' correspondente. Não há bloco '${abre}' aberto aqui.`,
        t,
      );
      return;
    }
    const esperado = textoFechamento(atual, t);
    problema(
      'PSC003',
      'erro',
      `'${t.texto}' não fecha nenhum bloco aberto. O bloco '${atual.abertura.texto}' da linha ${linha1(atual.abertura)} espera '${esperado}'.`,
      t,
      t,
      { tipo: 'substituir', texto: esperado, titulo: `Trocar por '${esperado}'` },
    );
    concluir(atual, t);
  };

  // ------------------------------------------------------ indentação
  const calcularNivel = (primeiro: Token | undefined): number => {
    const b = topo();
    if (!b) return 0;
    if (!primeiro || primeiro.tipo !== 'palavra') return b.conteudo;
    const n = primeiro.norm;
    const defFecha = BLOCO_POR_FECHAMENTO.get(n);
    if (defFecha) {
      for (let j = pilha.length - 1; j >= 0; j--) if (pilha[j].def === defFecha) return pilha[j].base;
      return b.base;
    }
    if (n === 'ate') {
      if (b.def.id === 'para' && b.cabecalhoAberto) return b.conteudo;
      for (let j = pilha.length - 1; j >= 0; j--) if (pilha[j].def === BLOCO_REPITA) return pilha[j].base;
      return b.base;
    }
    if (b.def.intermediariasNoNivelBase?.includes(n)) return b.base;
    if (b.def.intermediariasNoNivelInterno?.includes(n)) return b.base + 1;
    if (ROTINAS.has(n) && b.def.id === 'algoritmo') return b.base;
    return b.conteudo;
  };

  // ------------------------------------------------------ declarações
  /** `a, b: inteiro` a partir do índice `ini`. Retorna os nomes declarados. */
  const lerDeclaracao = (cod: Token[], ini: number, categoria: CategoriaSimbolo, dono?: Simbolo): Simbolo[] => {
    const nomes: Token[] = [];
    let j = ini;
    while (j < cod.length && cod[j].tipo === 'palavra' && cod[j].classe === 'ident') {
      nomes.push(cod[j]);
      j++;
      if (cod[j]?.texto === ',') j++;
      else break;
    }
    let tipo: string | undefined;
    if (cod[j]?.texto === ':') {
      const resto: Token[] = [];
      for (let k = j + 1; k < cod.length && cod[k].texto !== ';'; k++) resto.push(cod[k]);
      tipo = textoDoTipo(resto);
    }
    return nomes.map((nome) => {
      const s = novoSimbolo(nome, categoria, { tipo, dono });
      if (categoria === 'campo') {
        tokensDeclaracao.add(nome);
        if (dono) dono.filhos.push(s);
        referencias.set(nome, s);
      } else {
        declarar(s);
      }
      return s;
    });
  };

  const lerRotina = (b: Bloco, cod: Token[], k: number) => {
    const nomeTok = cod[k + 1]?.tipo === 'palavra' ? cod[k + 1] : undefined;
    const categoria = b.def.id === 'funcao' ? 'funcao' : 'procedimento';
    const simb = novoSimbolo(nomeTok ?? b.abertura, categoria, {
      params: [],
      bloco: b,
      escopo: { recuoCabecalho: recuoDe(linhas[b.abertura.inicio.linha]) },
    });
    b.simbolo = simb;
    rotinas.push(simb);
    referencias.set(simb.token, simb);
    if (nomeTok) tokensDeclaracao.add(nomeTok);

    let j = k + 2;
    if (cod[j]?.texto === '(') {
      let estado: 'nomes' | 'tipo' = 'nomes';
      let pendentes: Token[] = [];
      let tipoToks: Token[] = [];
      let prof = 1;
      const finalizar = () => {
        const tipo = tipoToks.length ? textoDoTipo(tipoToks) : undefined;
        for (const p of pendentes) {
          const ps = novoSimbolo(p, 'parametro', { tipo, dono: simb });
          simb.params!.push(ps);
          declarar(ps);
        }
        pendentes = [];
        tipoToks = [];
        estado = 'nomes';
      };
      j++;
      for (; j < cod.length; j++) {
        const t = cod[j];
        if (t.texto === '(' || t.texto === '[') prof++;
        if (t.texto === ')' || t.texto === ']') {
          prof--;
          if (prof === 0) {
            finalizar();
            j++;
            break;
          }
        }
        if (prof === 1 && t.texto === ':' && estado === 'nomes') {
          estado = 'tipo';
          continue;
        }
        if (prof === 1 && (t.texto === ';' || t.texto === ',')) {
          if (estado === 'tipo') finalizar();
          continue;
        }
        if (estado === 'nomes') {
          if (t.tipo === 'palavra' && t.norm !== 'var') pendentes.push(t);
        } else {
          tipoToks.push(t);
        }
      }
    }
    if (cod[j]?.texto === ':') simb.retorno = textoDoTipo(cod.slice(j + 1));
    rotinaAtual = simb;
    secao = null;
  };

  // ------------------------------------------------------ laço principal
  /** Linhas só com comentário: recebem o nível da próxima linha de código. */
  let comentariosPendentes: number[] = [];
  for (let L = 0; L < linhas.length; L++) {
    const toks = tokensPorLinha[L];
    const cod = toks.filter((t) => t.tipo !== 'comentario');

    if (linhaDentroDeComentario[L]) nivel[L] = null;
    else if (toks.length === 0) nivel[L] = 0;
    else nivel[L] = calcularNivel(cod[0]);

    if (nivel[L] !== null && toks.length > 0) {
      if (cod.length === 0) {
        comentariosPendentes.push(L);
      } else if (comentariosPendentes.length) {
        // Antes de um fechamento (fimse, ate...), o comentário fica no nível do conteúdo.
        const p = cod[0];
        const fechaBloco = p.tipo === 'palavra' && (BLOCO_POR_FECHAMENTO.has(p.norm) || p.norm === 'ate');
        const alvo = fechaBloco ? (topo()?.conteudo ?? nivel[L]!) : nivel[L]!;
        for (const c of comentariosPendentes) nivel[c] = alvo;
        comentariosPendentes = [];
      }
    }
    const nivelLinha = nivel[L] ?? topo()?.conteudo ?? 0;

    // --- tipo de linha (declaração ou comando)
    const primeiro = cod[0];
    let linhaDeDeclaracao = false;
    const emRegistro = topo()?.def.id === 'registro' && topo()!.abertura.inicio.linha !== L;

    if (primeiro) {
      const comecaComVar = primeiro.norm === 'var' && cod[1]?.classe === 'ident';
      const comecaComConst = primeiro.norm === 'const' && cod[1]?.classe === 'ident';
      if (emRegistro && primeiro.classe === 'ident') {
        lerDeclaracao(cod, 0, 'campo', tipoAtual);
        linhaDeDeclaracao = true;
      } else if ((secao === 'var' && primeiro.classe === 'ident') || comecaComVar) {
        const ini = comecaComVar ? 1 : 0;
        lerDeclaracao(cod, ini, 'variavel', rotinaAtual);
        const esc = escopoAtual();
        if (esc.secaoVar) {
          esc.secaoVar.ultimaDeclaracao = L;
          esc.secaoVar.recuoDeclaracao = recuoDe(linhas[L]);
        }
        linhaDeDeclaracao = true;
      } else if ((secao === 'const' && primeiro.classe === 'ident') || comecaComConst) {
        const nomeTok = comecaComConst ? cod[1] : primeiro;
        const iOp = comecaComConst ? 2 : 1;
        if (cod[iOp] && (cod[iOp].texto === '=' || ehAtribuicao(cod[iOp]))) {
          declarar(novoSimbolo(nomeTok, 'constante', { valor: textoDoTipo(cod.slice(iOp + 1)), dono: rotinaAtual }));
          linhaDeDeclaracao = true;
        }
      } else if (secao === 'tipo' && primeiro.classe === 'ident' && cod[1]?.texto === '=') {
        const s = novoSimbolo(primeiro, 'tipo');
        declarar(s);
        tipoAtual = s;
        linhaDeDeclaracao = true;
      }
    }

    // --- palavras de bloco
    let prof = 0;
    for (let k = 0; k < cod.length; k++) {
      const t = cod[k];
      if (t.texto === '(') prof++;
      else if (t.texto === ')') prof = Math.max(0, prof - 1);
      if (t.tipo !== 'palavra') continue;
      const n = t.norm;
      const b = topo();

      const defAbre = BLOCO_POR_ABERTURA.get(n);
      if (defAbre) {
        const nb = abrir(defAbre, t, nivelLinha);
        if (ROTINAS.has(n)) lerRotina(nb, cod, k);
        else if (n === 'algoritmo') {
          const nome = cod[k + 1];
          const nomeTexto = nome ? nome.texto.replace(/^["“”]|["“”]$/g, '') : 'algoritmo';
          algoritmo = {
            nome: nomeTexto || 'algoritmo',
            norm: nomeTexto.toLowerCase(),
            categoria: 'algoritmo',
            token: nome ?? t,
            filhos: [],
            usos: [],
            bloco: nb,
            escopo: escopoGlobal,
          };
          escopoGlobal.recuoCabecalho = recuoDe(linhas[L]);
          nb.simbolo = algoritmo;
          if (nome && nome.tipo === 'palavra') tokensDeclaracao.add(nome);
        } else if (n === 'registro' && tipoAtual) {
          nb.simbolo = tipoAtual;
        }
        continue;
      }

      const defFecha = BLOCO_POR_FECHAMENTO.get(n);
      if (defFecha) {
        fechar(t, defFecha);
        continue;
      }

      switch (n) {
        case 'entao':
          if (b?.def.id === 'se' && b.cabecalhoAberto) {
            parte(b, t);
            b.cabecalhoAberto = false;
          } else {
            problema('PSC002', 'erro', `'${t.texto}' sem 'se' correspondente.`, t);
          }
          break;
        case 'faca':
          if ((b?.def.id === 'enquanto' || b?.def.id === 'para') && b.cabecalhoAberto) {
            parte(b, t);
            b.cabecalhoAberto = false;
          } else {
            problema('PSC002', 'erro', `'${t.texto}' sem 'enquanto' ou 'para' correspondente.`, t);
          }
          break;
        case 'de':
        case 'passo':
          if (b?.def.id === 'para' && b.cabecalhoAberto) parte(b, t);
          break;
        case 'ate':
          if (b?.def.id === 'para' && b.cabecalhoAberto) parte(b, t);
          else fechar(t, BLOCO_REPITA);
          break;
        case 'senao':
          if (b?.def.id === 'se' && !b.cabecalhoAberto) parte(b, t);
          else problema('PSC002', 'erro', `'${t.texto}' fora de um bloco 'se'.`, t);
          break;
        case 'caso':
        case 'outrocaso':
          if (b?.def.id === 'escolha') {
            parte(b, t);
            b.conteudo = b.base + 2;
          } else {
            problema('PSC002', 'erro', `'${t.texto}' fora de um bloco 'escolha'.`, t);
          }
          break;
        case 'var':
          if (prof > 0) break; // parâmetro por referência: procedimento p(var x: inteiro)
          if (b && (b.def.id === 'algoritmo' || ROTINAS.has(b.def.id))) {
            parte(b, t);
            secao = 'var';
            escopoAtual().secaoVar = { linhaVar: L, ultimaDeclaracao: L };
          } else if (!b) {
            secao = 'var';
            escopoGlobal.secaoVar = { linhaVar: L, ultimaDeclaracao: L };
          } else {
            problema('PSC002', 'erro', `'${t.texto}' fora do lugar: declare variáveis antes do 'inicio'.`, t);
          }
          break;
        case 'inicio':
          if (b && (b.def.id === 'algoritmo' || ROTINAS.has(b.def.id))) {
            parte(b, t);
            secao = null;
            escopoAtual().linhaInicio = L;
          } else if (!b) {
            secao = null;
            escopoGlobal.linhaInicio = L;
          } else {
            problema('PSC002', 'erro', `'${t.texto}' fora do lugar: ele pertence a 'algoritmo', 'funcao' ou 'procedimento'.`, t);
          }
          break;
        case 'tipo':
        case 'const':
          if (k === 0) {
            secao = n;
            if (b?.def.id === 'algoritmo') parte(b, t);
          }
          break;
        case 'retorne': {
          const r = rotinaEnvolvente();
          if (r) r.temRetorne = true;
          break;
        }
      }
    }

    // --- cabeçalho sem entao/faca
    for (const b of pilha) {
      if (b.cabecalhoAberto && b.abertura.inicio.linha === L) {
        const falta = b.def.exigeNoCabecalho!;
        const palavra = aplicarCaixaDe(b.abertura.texto, falta);
        problema(
          'PSC004',
          'erro',
          `'${b.abertura.texto}' sem '${palavra}'. Escreva '${palavra}' no fim da linha.`,
          b.abertura,
          b.abertura,
          { tipo: 'anexar', linha: L, texto: ' ' + palavra, titulo: `Adicionar '${palavra}' no fim da linha` },
        );
        b.cabecalhoAberto = false;
      }
    }

    // --- usos de identificadores
    for (let k = 0; k < cod.length; k++) {
      const t = cod[k];
      if (t.tipo !== 'palavra' || t.classe !== 'ident' || tokensDeclaracao.has(t)) continue;
      if (cod[k - 1]?.texto === '.') continue; // campo de registro: aluno.nome
      if (ehPalavraDeContexto(cod, k)) continue; // pausa, timer on/off, aleatorio on/off (RF26)
      usos.push({ token: t, rotina: rotinaAtual, chamada: cod[k + 1]?.texto === '(' });
    }

    // --- PSC008: atribuição com '='
    if (!linhaDeDeclaracao && secao === null && primeiro?.classe === 'ident') {
      let k = 1;
      while (k < cod.length) {
        if (cod[k].texto === '.' && cod[k + 1]?.tipo === 'palavra') {
          k += 2;
        } else if (cod[k].texto === '[') {
          let p = 0;
          for (; k < cod.length; k++) {
            if (cod[k].texto === '[') p++;
            else if (cod[k].texto === ']' && --p === 0) break;
          }
          k++;
        } else break;
      }
      const op = cod[k];
      if (op && op.tipo === 'operador' && op.texto === '=') {
        problema('PSC008', 'info', `Use '<-' para atribuir valor. O '=' compara dois valores.`, op, op, { tipo: 'atribuicao' });
      }
    }
  }

  // ------------------------------------------------------ blocos sem fechamento
  while (pilha.length) {
    const b = pilha[pilha.length - 1];
    naoFechado(b);
    encerrar(b);
  }

  // ------------------------------------------------------ texto/comentário não fechado
  for (const t of tokens) {
    if (!t.naoFechado) continue;
    if (t.tipo === 'texto' || t.tipo === 'caractere') {
      const aspas = t.tipo === 'texto' ? '"' : "'";
      problema('PSC009', 'erro', `Texto não fechado. Feche com ${aspas}.`, t, t, {
        tipo: 'substituir',
        texto: t.texto + aspas,
        titulo: `Fechar com ${aspas}`,
      });
    } else if (t.tipo === 'comentario') {
      const fecha = t.texto.startsWith('{') ? '}' : '*/';
      problema('PSC010', 'erro', `Comentário de bloco não fechado. Feche com '${fecha}'.`, t);
    }
  }

  // ------------------------------------------------------ resolução de nomes
  const procurar = (norm: string, rotina?: Simbolo): Simbolo | undefined =>
    rotina?.filhos.find((s) => s.norm === norm && s.categoria !== 'campo') ??
    globais.find((s) => s.norm === norm) ??
    rotinas.find((s) => s.norm === norm);

  for (const u of usos) {
    const s = procurar(u.token.norm, u.rotina);
    if (s) {
      s.usos.push(u.token);
      referencias.set(u.token, s);
      continue;
    }
    if (u.chamada) {
      if (verificarVariaveis) {
        problema('PSC005', 'aviso', `A função ou procedimento '${u.token.texto}' não foi declarado(a).`, u.token);
      }
    } else if (verificarNaoDeclaradas) {
      const escopo = u.rotina?.escopo ?? escopoGlobal;
      problema(
        'PSC005',
        'aviso',
        `A variável '${u.token.texto}' não foi declarada. Declare-a em 'var'.`,
        u.token,
        u.token,
        { tipo: 'declarar', nome: u.token.texto, escopo },
      );
    }
  }

  if (verificarVariaveis) {
    const todas = [...globais, ...rotinas.flatMap((r) => r.filhos)];
    for (const s of todas) {
      if (s.categoria === 'variavel' && s.usos.length === 0) {
        problema('PSC006', 'aviso', `A variável '${s.nome}' foi declarada mas nunca é usada.`, s.token);
      }
    }
  }

  problemas.sort((a, b) => a.inicio.linha - b.inicio.linha || a.inicio.coluna - b.inicio.coluna);

  return {
    texto,
    linhas,
    tokens,
    tokensPorLinha,
    linhaDentroDeComentario,
    blocos,
    todosBlocos,
    donoDoToken,
    referencias,
    problemas,
    algoritmo,
    globais,
    rotinas,
    escopoGlobal,
    nivel,
  };
}

// ------------------------------------------------------------ utilidades

/** Token que contém a posição (inclui a posição logo após o fim da palavra). */
export function tokenNaPosicao(a: Analise, linha: number, coluna: number): Token | undefined {
  const toks = a.tokensPorLinha[linha] ?? [];
  let achado: Token | undefined;
  for (const t of toks) {
    if (t.inicio.coluna <= coluna && (coluna < t.fim.coluna || t.fim.linha > linha)) return t;
    if (t.fim.linha === linha && t.fim.coluna === coluna && t.tipo === 'palavra') achado = t;
  }
  if (achado) return achado;
  if (a.linhaDentroDeComentario[linha]) {
    return a.tokens.find((t) => t.multilinha && t.inicio.linha < linha && t.fim.linha >= linha);
  }
  return undefined;
}

/** Rotina (função/procedimento) cujo bloco contém a linha. */
export function rotinaNaLinha(a: Analise, linha: number): Simbolo | undefined {
  return a.rotinas.find((r) => {
    const b = r.bloco;
    if (!b) return false;
    const fim = b.fechamento?.inicio.linha ?? a.linhas.length;
    return b.abertura.inicio.linha <= linha && linha <= fim;
  });
}

/** Símbolos visíveis numa linha (locais da rotina + globais + rotinas). */
export function simbolosVisiveis(a: Analise, linha: number): Simbolo[] {
  const r = rotinaNaLinha(a, linha);
  const vistos = new Set<string>();
  const res: Simbolo[] = [];
  for (const s of [...(r?.filhos ?? []), ...a.globais, ...a.rotinas]) {
    if (s.categoria === 'campo' || vistos.has(s.norm)) continue;
    vistos.add(s.norm);
    res.push(s);
  }
  return res;
}

/** Bloco mais interno, ainda sem fechamento, aberto antes da linha. */
export function blocoAbertoNaLinha(a: Analise, linha: number): Bloco | undefined {
  let res: Bloco | undefined;
  for (const b of a.todosBlocos) {
    const ini = b.abertura.inicio.linha;
    const fim = b.fechamento ? b.fechamento.inicio.linha : Number.POSITIVE_INFINITY;
    if (ini < linha && linha <= fim) res = b;
  }
  return res;
}

/** Linha final de um bloco (fechamento ou fim do documento). */
export function linhaFinal(a: Analise, b: Bloco): number {
  return b.fechamento?.fim.linha ?? a.linhas.length - 1;
}
