/**
 * Interpretador (Parte II) — gerador de passos (§5.4 do documento de requisitos).
 *
 * A execução é uma função geradora: a cada comando ela produz um evento
 * ('passo', 'escreva', 'leia'…). Quem controla o gerador (terminal, testes ou,
 * no futuro, o depurador) decide quando pedir o próximo passo. Assim o `leia`
 * espera o aluno digitar sem travar o editor, e parar é só não continuar.
 *
 * Erros de execução são lançados como ErroExecucao (códigos EXE01–EXE12).
 * Nunca usa eval/new Function (RNF11).
 */
import { Alvo, Cmd, Expr, Faixa, Programa, Rotina, Slot, Tipo, TipoBasico } from './ast';
import { ErroExecucao, erro } from './erros';
import { ContextoNativa, NATIVAS, geradorAleatorio, potencia } from './nativas';
import { converterEntrada, formatarReal, formatarValor } from './saida';
import { nomeAlvo } from './semantica';

export interface OpcoesExecucao {
  /** Máximo de comandos executados (0 = sem limite). Padrão: 10.000.000. */
  limitePassos?: number;
  /** Máximo de chamadas aninhadas. Padrão: 1.000. */
  limiteRecursao?: number;
  entradaInvalida?: 'perguntarNovamente' | 'erro';
  decimal?: 'ponto' | 'virgula';
  /** Semente do gerador de números aleatórios (RNF14). */
  semente?: number;
  /** Recebe o resultado de cada decisão (usado pelo teste de mesa). */
  observador?: ObservadorDecisoes;
}

/**
 * Avisado sempre que uma estrutura de decisão ou repetição avalia sua condição.
 * `linha` é a do comando (base 0); para o `repita`, a linha do `ate`.
 */
export interface ObservadorDecisoes {
  /** `se`, `enquanto`, `repita…ate`. */
  condicao(linha: number, valor: boolean): void;
  /** Teste do `para`: `contador <= fim` (ou `>=` com passo negativo). */
  para(linha: number, contador: string, valorContador: number, operador: '<=' | '>=', fim: number, continua: boolean): void;
  /** `escolha`: texto do caso escolhido ou `undefined` quando nenhum caso casou. */
  escolha(linha: number, caso: string | undefined): void;
}

export type Evento =
  | { tipo: 'passo'; linha: number }
  | { tipo: 'escreva'; texto: string }
  | { tipo: 'leia'; linha: number; nome: string; tipoEsperado: TipoBasico }
  | { tipo: 'limpatela' }
  | { tipo: 'pausa'; linha: number }
  | { tipo: 'aviso'; texto: string; linha: number };

export type Execucao = Generator<Evento, void, string | undefined>;

export class Vetor {
  constructor(
    readonly dims: Faixa[],
    readonly dados: unknown[],
  ) {}
}

export class Registro {
  constructor(readonly campos: Record<string, unknown>) {}
}

/** Endereço de uma posição de memória (variável, elemento de vetor ou campo). */
interface Ref {
  obj: Record<string | number, unknown> | unknown[];
  chave: number | string;
}

interface Quadro {
  slots: unknown[];
  rotina?: Rotina;
  retorno?: unknown;
}

const NORMAL = 0;
const INTERROMPA = 1;
const RETORNE = 2;

/** Pedido de execução de um sub-gerador: o executor mantém a pilha (sem recursão na pilha do JavaScript). */
class Sub {
  constructor(readonly g: Gen<unknown>) {}
}

type Gen<T> = Generator<Evento | Sub, T, unknown>;

export function valorInicial(t: Tipo | undefined): unknown {
  if (!t) return 0;
  switch (t.k) {
    case 'inteiro':
    case 'real':
      return 0;
    case 'caractere':
      return '';
    case 'logico':
      return false;
    case 'vetor': {
      const total = t.dims.reduce((acc, d) => acc * (d.fim - d.ini + 1), 1);
      const dados = new Array(total);
      const basico = t.elem.k !== 'vetor' && t.elem.k !== 'registro';
      const inicial = basico ? valorInicial(t.elem) : undefined;
      for (let i = 0; i < total; i++) dados[i] = basico ? inicial : valorInicial(t.elem);
      return new Vetor(t.dims, dados);
    }
    case 'registro': {
      const campos: Record<string, unknown> = Object.create(null);
      for (const [norm, c] of t.campos) campos[norm] = valorInicial(c.tipo);
      return new Registro(campos);
    }
  }
}

function clonar(v: unknown): unknown {
  if (v instanceof Vetor) return new Vetor(v.dims, v.dados.map(clonar));
  if (v instanceof Registro) {
    const campos: Record<string, unknown> = Object.create(null);
    for (const k of Object.keys(v.campos)) campos[k] = clonar(v.campos[k]);
    return new Registro(campos);
  }
  return v;
}

export function executar(prog: Programa, opcoes: OpcoesExecucao = {}): Execucao {
  return new Interpretador(prog, opcoes).executar();
}

export class Interpretador {
  private readonly globais: unknown[];
  private readonly limitePassos: number;
  private readonly limiteRecursao: number;
  private readonly ctx: ContextoNativa;
  private passos = 0;
  private profundidade = 0;
  private readonly iteracoes = new Map<number, number>();
  /** Evento de passo reutilizado (evita criar um objeto por comando). */
  private readonly evPasso: { tipo: 'passo'; linha: number } = { tipo: 'passo', linha: 0 };

  constructor(
    private readonly prog: Programa,
    private readonly opcoes: OpcoesExecucao,
  ) {
    this.globais = prog.globais.map((d) => valorInicial(d.tipo));
    this.limitePassos = opcoes.limitePassos ?? 10_000_000;
    this.limiteRecursao = opcoes.limiteRecursao ?? 1000;
    this.ctx = { aleatorio: geradorAleatorio(opcoes.semente ?? Date.now()) };
  }

  /** Linha (base 0) do comando em execução. */
  get linhaAtual(): number {
    return this.evPasso.linha;
  }

  get totalPassos(): number {
    return this.passos;
  }

  /** Valores atuais das variáveis globais, na ordem de `prog.globais` (só leitura). */
  get valoresGlobais(): readonly unknown[] {
    return this.globais;
  }

  /**
   * Executa o programa. Os métodos internos não usam `yield*` entre si: pedem a
   * execução de um sub-gerador com `yield new Sub(...)`, e este laço mantém a
   * pilha de geradores no heap. Assim a profundidade de recursão do algoritmo
   * não depende da pilha do JavaScript (fica limitada só pelo `limiteRecursao`).
   */
  *executar(): Execucao {
    const pilha: Gen<unknown>[] = [this.bloco(this.prog.corpo, { slots: this.globais })];
    let lancar = false;
    let valor: unknown;
    while (pilha.length) {
      const g = pilha[pilha.length - 1];
      let r: IteratorResult<Evento | Sub, unknown>;
      try {
        r = lancar ? g.throw(valor) : g.next(valor);
      } catch (e) {
        pilha.pop();
        lancar = true;
        valor = e;
        continue;
      }
      lancar = false;
      valor = undefined;
      if (r.done) {
        pilha.pop();
        valor = r.value;
      } else if (r.value instanceof Sub) {
        pilha.push(r.value.g);
      } else {
        valor = yield r.value;
      }
    }
    if (lancar) throw valor;
  }

  // ------------------------------------------------------------ comandos
  private *bloco(cmds: Cmd[], q: Quadro): Gen<number> {
    for (let i = 0; i < cmds.length; i++) {
      const c = cmds[i];
      this.evPasso.linha = c.pos.linha;
      yield this.evPasso;
      if (++this.passos > this.limitePassos && this.limitePassos > 0) this.limiteAtingido(c.pos.linha);
      let r: number;
      try {
        r = ((yield new Sub(this.comando(c, q))) as number);
      } catch (e) {
        if (e instanceof ErroExecucao && e.linha === undefined) e.linha = c.pos.linha;
        throw e;
      }
      if (r !== NORMAL) return r;
    }
    return NORMAL;
  }

  private limiteAtingido(linha: number): never {
    let pior = linha;
    let max = -1;
    for (const [l, n] of this.iteracoes) {
      if (n > max) {
        max = n;
        pior = l;
      }
    }
    const lim = this.limitePassos.toLocaleString('pt-BR');
    return erro(
      'EXE08',
      `O algoritmo executou ${lim} passos sem terminar. Pode haver um laço infinito na linha ${pior + 1}.`,
      pior,
    );
  }

  private contar(linha: number): void {
    this.iteracoes.set(linha, (this.iteracoes.get(linha) ?? 0) + 1);
  }

  private *comando(c: Cmd, q: Quadro): Gen<number> {
    switch (c.k) {
      case 'atrib': {
        const v = c.e.puro ? this.aval(c.e, q) : yield this.avaliarDepois(c.e, q);
        this.verificarInteiro(c.alvo.tipo, c.e, v, () => `a variável inteira \`${nomeAlvo(c.alvo)}\``);
        const ref = ((yield new Sub(this.ref(c.alvo, q))) as Ref);
        (ref.obj as Record<string | number, unknown>)[ref.chave] = v;
        return NORMAL;
      }
      case 'se': {
        const cond = c.cond.puro ? this.aval(c.cond, q) : yield this.avaliarDepois(c.cond, q);
        this.opcoes.observador?.condicao(c.pos.linha, !!cond);
        if (cond) return (yield new Sub(this.bloco(c.entao, q))) as number;
        return c.senao ? ((yield new Sub(this.bloco(c.senao, q))) as number) : NORMAL;
      }
      case 'enquanto':
        for (;;) {
          const cond = c.cond.puro ? this.aval(c.cond, q) : yield this.avaliarDepois(c.cond, q);
          this.opcoes.observador?.condicao(c.pos.linha, !!cond);
          if (!cond) break;
          this.contar(c.pos.linha);
          const r = ((yield new Sub(this.bloco(c.corpo, q))) as number);
          if (r === INTERROMPA) break;
          if (r === RETORNE) return r;
          this.evPasso.linha = c.pos.linha;
          yield this.evPasso;
        }
        return NORMAL;
      case 'repita':
        for (;;) {
          this.contar(c.pos.linha);
          const r = ((yield new Sub(this.bloco(c.corpo, q))) as number);
          if (r === INTERROMPA) break;
          if (r === RETORNE) return r;
          this.evPasso.linha = c.posAte.linha;
          yield this.evPasso;
          let fim: unknown;
          try {
            fim = c.cond.puro ? this.aval(c.cond, q) : yield this.avaliarDepois(c.cond, q);
          } catch (e) {
            if (e instanceof ErroExecucao && e.linha === undefined) e.linha = c.posAte.linha;
            throw e;
          }
          this.opcoes.observador?.condicao(c.posAte.linha, !!fim);
          if (fim) break;
        }
        return NORMAL;
      case 'para':
        return ((yield new Sub(this.para(c, q))) as number);
      case 'escolha': {
        const x = c.e.puro ? this.aval(c.e, q) : yield this.avaliarDepois(c.e, q);
        for (const caso of c.casos) {
          for (const v of caso.valores) {
            const de = v.de.puro ? this.aval(v.de, q) : yield this.avaliarDepois(v.de, q);
            let casou: boolean;
            if (v.ate) {
              const ate = v.ate.puro ? this.aval(v.ate, q) : yield this.avaliarDepois(v.ate, q);
              casou = (x as number) >= (de as number) && (x as number) <= (ate as number);
            } else casou = x === de;
            if (casou) {
              this.opcoes.observador?.escolha(c.pos.linha, `caso ${formatarValor(x, (c.e.tipo?.k ?? 'caractere') as TipoBasico)}`);
              return (yield new Sub(this.bloco(caso.corpo, q))) as number;
            }
          }
        }
        this.opcoes.observador?.escolha(c.pos.linha, c.outro ? 'outrocaso' : undefined);
        return c.outro ? ((yield new Sub(this.bloco(c.outro, q))) as number) : NORMAL;
      }
      case 'chamada':
        if (c.rotina) ((yield new Sub(this.chamar(c.rotina, c.args, q))) as unknown);
        else if (c.nativa) {
          const args: unknown[] = [];
          for (const a of c.args) args.push(a.puro ? this.aval(a, q) : yield this.avaliarDepois(a, q));
          NATIVAS[c.norm].fn(args, this.ctx);
        }
        return NORMAL;
      case 'escreva': {
        let texto = '';
        for (const a of c.args) {
          const v = a.e.puro ? this.aval(a.e, q) : yield this.avaliarDepois(a.e, q);
          const largura = a.largura ? ((a.largura.puro ? this.aval(a.largura, q) : yield this.avaliarDepois(a.largura, q)) as number) : undefined;
          const decimais = a.decimais ? ((a.decimais.puro ? this.aval(a.decimais, q) : yield this.avaliarDepois(a.decimais, q)) as number) : undefined;
          texto += formatarValor(v, (a.e.tipo?.k ?? 'caractere') as TipoBasico, largura, decimais);
        }
        if (c.novaLinha) texto += '\n';
        yield { tipo: 'escreva', texto };
        return NORMAL;
      }
      case 'leia':
        for (const alvo of c.alvos) {
          const tipo = (alvo.tipo?.k ?? 'caractere') as TipoBasico;
          let valor: unknown;
          for (;;) {
            const linha = (yield { tipo: 'leia', linha: c.pos.linha, nome: nomeAlvo(alvo), tipoEsperado: tipo }) as string | undefined;
            const conv = converterEntrada(linha ?? '', tipo, this.opcoes.decimal);
            if (conv.ok) {
              valor = conv.valor;
              break;
            }
            if (this.opcoes.entradaInvalida === 'erro') erro('EXE10', conv.mensagem);
            yield { tipo: 'escreva', texto: `${conv.mensagem} Digite novamente: ` };
          }
          const ref = ((yield new Sub(this.ref(alvo, q))) as Ref);
          (ref.obj as Record<string | number, unknown>)[ref.chave] = valor;
        }
        return NORMAL;
      case 'retorne': {
        const r = q.rotina!;
        const v = c.e ? (c.e.puro ? this.aval(c.e, q) : yield this.avaliarDepois(c.e, q)) : undefined;
        if (c.e) this.verificarInteiro(r.retorno, c.e, v, () => `o retorno inteiro da função \`${r.nome}\``);
        q.retorno = v;
        return RETORNE;
      }
      case 'interrompa':
        return INTERROMPA;
      case 'limpatela':
        yield { tipo: 'limpatela' };
        return NORMAL;
      case 'pausa':
        yield { tipo: 'pausa', linha: c.pos.linha };
        return NORMAL;
      case 'naoSuportado':
        yield { tipo: 'aviso', texto: `O comando '${c.comando}' do VisuAlg ainda não é suportado e foi ignorado.`, linha: c.pos.linha };
        return NORMAL;
    }
  }

  private *para(c: Extract<Cmd, { k: 'para' }>, q: Quadro): Gen<number> {
    const ini = (c.de.puro ? this.aval(c.de, q) : yield this.avaliarDepois(c.de, q)) as number;
    const fim = (c.ate.puro ? this.aval(c.ate, q) : yield this.avaliarDepois(c.ate, q)) as number;
    const passo = c.passo ? ((c.passo.puro ? this.aval(c.passo, q) : yield this.avaliarDepois(c.passo, q)) as number) : 1;
    if (passo === 0) erro('EXE09', "O 'passo' do 'para' não pode ser 0: o laço nunca terminaria.");
    const ref = ((yield new Sub(this.ref(c.v, q))) as Ref);
    const mem = ref.obj as Record<string | number, unknown>;
    let atual = ini;
    mem[ref.chave] = atual;
    const obs = this.opcoes.observador;
    for (;;) {
      const continua = passo > 0 ? atual <= fim : atual >= fim;
      obs?.para(c.pos.linha, c.v.nome, atual, passo > 0 ? '<=' : '>=', fim, continua);
      if (!continua) break;
      this.contar(c.pos.linha);
      const r = ((yield new Sub(this.bloco(c.corpo, q))) as number);
      if (r === INTERROMPA) break;
      if (r === RETORNE) return r;
      if (mem[ref.chave] !== atual) {
        erro(
          'EXE09',
          `O contador \`${c.v.nome}\` do 'para' (linha ${c.pos.linha + 1}) foi alterado dentro do laço. Use outra variável ou troque o 'para' por um 'enquanto'.`,
          c.pos.linha,
        );
      }
      // O passo vem antes do incremento: assim, no teste de mesa, a mudança
      // do contador aparece na linha do `para`, e não no último comando do corpo.
      this.evPasso.linha = c.pos.linha;
      yield this.evPasso;
      atual = this.inteiro(atual + passo, () => `o contador \`${c.v.nome}\``);
      mem[ref.chave] = atual;
    }
    return NORMAL;
  }

  private verificarInteiro(destino: Tipo | undefined, e: Expr, v: unknown, descricao: () => string): void {
    if (destino?.k !== 'inteiro') return;
    if (e.tipo?.k === 'real' || (typeof v === 'number' && !Number.isInteger(v))) {
      erro(
        'EXE03',
        `Não é possível guardar ${formatarReal(v as number)} em ${descricao()}, porque o valor é real. Use int() para descartar as casas decimais ou arredonda() para arredondar.`,
      );
    }
  }

  private *chamar(r: Rotina, args: Expr[], q: Quadro): Gen<unknown> {
    if (this.profundidade >= this.limiteRecursao) {
      erro(
        'EXE07',
        `Muitas chamadas uma dentro da outra (mais de ${this.limiteRecursao.toLocaleString('pt-BR')}). Verifique se a recursão de '${r.nome}' tem condição de parada.`,
      );
    }
    const slots = new Array<unknown>(r.totalSlots ?? 0);
    for (let i = 0; i < r.params.length; i++) {
      const p = r.params[i];
      const a = args[i];
      if (p.ref) {
        slots[i] = ((yield new Sub(this.ref(a as unknown as Alvo, q))) as Ref);
      } else {
        const v = a.puro ? this.aval(a, q) : yield this.avaliarDepois(a, q);
        this.verificarInteiro(p.tipo, a, v, () => `o parâmetro inteiro \`${p.nome}\` de '${r.nome}'`);
        slots[i] = clonar(v);
      }
    }
    for (let j = 0; j < r.locais.length; j++) slots[r.params.length + j] = valorInicial(r.locais[j].tipo);

    const quadro: Quadro = { slots, rotina: r };
    const linhaChamada = this.evPasso.linha;
    this.profundidade++;
    try {
      const res = ((yield new Sub(this.bloco(r.corpo, quadro))) as number);
      if (r.categoria === 'funcao' && res !== RETORNE) {
        erro('EXE05', `A função '${r.nome}' terminou sem 'retorne'. Toda função precisa devolver um valor.`, r.posFim?.linha ?? r.pos.linha);
      }
    } finally {
      this.profundidade--;
      this.evPasso.linha = linhaChamada;
    }
    return quadro.retorno;
  }

  // ------------------------------------------------------------ memória
  private base(slot: Slot, q: Quadro): Ref {
    if (slot.global) return { obj: this.globais, chave: slot.i };
    if (slot.ref) return q.slots[slot.i] as Ref;
    return { obj: q.slots, chave: slot.i };
  }

  private lerBase(slot: Slot, q: Quadro): unknown {
    if (slot.global) return this.globais[slot.i];
    if (slot.ref) {
      const r = q.slots[slot.i] as Ref;
      return (r.obj as Record<string | number, unknown>)[r.chave];
    }
    return q.slots[slot.i];
  }

  private deslocamento(v: Vetor, indices: unknown[], nome: string): number {
    let off = 0;
    for (let k = 0; k < v.dims.length; k++) {
      const idx = indices[k] as number;
      if (!Number.isInteger(idx)) {
        erro('EXE12', `O índice de \`${nome}\` precisa ser inteiro, mas o valor é ${formatarReal(idx)}.`);
      }
      const d = v.dims[k];
      if (idx < d.ini || idx > d.fim) {
        const faixa = v.dims.map((x) => `${x.ini}..${x.fim}`).join(', ');
        erro('EXE02', `Índice ${idx} fora do vetor \`${nome}[${faixa}]\`.`);
      }
      off = off * (d.fim - d.ini + 1) + (idx - d.ini);
    }
    return off;
  }

  private *indices(a: Alvo, q: Quadro): Gen<unknown[][]> {
    const res: unknown[][] = [];
    for (const ac of a.acessos) {
      if (ac.k !== 'indice') {
        res.push([]);
        continue;
      }
      const vals: unknown[] = [];
      for (const e of ac.exprs) vals.push(e.puro ? this.aval(e, q) : yield this.avaliarDepois(e, q));
      res.push(vals);
    }
    return res;
  }

  private indicesPuros(a: Alvo, q: Quadro): unknown[][] {
    return a.acessos.map((ac) => (ac.k === 'indice' ? ac.exprs.map((e) => this.aval(e, q)) : []));
  }

  private seguir(a: Alvo, v: unknown, idx: unknown[][]): unknown {
    let nome = a.nome;
    for (let k = 0; k < a.acessos.length; k++) {
      const ac = a.acessos[k];
      if (ac.k === 'indice') {
        const vet = v as Vetor;
        v = vet.dados[this.deslocamento(vet, idx[k], nome)];
        nome += '[…]';
      } else {
        v = (v as Registro).campos[ac.norm];
        nome += '.' + ac.nome;
      }
    }
    return v;
  }

  private refCom(a: Alvo, q: Quadro, idx: unknown[][]): Ref {
    let ref = this.base(a.slot!, q);
    let nome = a.nome;
    for (let k = 0; k < a.acessos.length; k++) {
      const atual = (ref.obj as Record<string | number, unknown>)[ref.chave];
      const ac = a.acessos[k];
      if (ac.k === 'indice') {
        const vet = atual as Vetor;
        ref = { obj: vet.dados, chave: this.deslocamento(vet, idx[k], nome) };
        nome += '[…]';
      } else {
        ref = { obj: (atual as Registro).campos, chave: ac.norm };
        nome += '.' + ac.nome;
      }
    }
    return ref;
  }

  private *ref(a: Alvo, q: Quadro): Gen<Ref> {
    if (a.acessos.length === 0) return this.base(a.slot!, q);
    const puro = a.acessos.every((ac) => ac.k === 'campo' || ac.exprs.every((e) => e.puro));
    const idx = puro ? this.indicesPuros(a, q) : ((yield new Sub(this.indices(a, q))) as unknown[][]);
    return this.refCom(a, q, idx);
  }

  // ------------------------------------------------------------ expressões
  /** Avalia uma expressão "pura" (sem chamadas a funções do usuário). */
  private aval(e: Expr, q: Quadro): unknown {
    switch (e.k) {
      case 'num':
      case 'texto':
      case 'logico':
        return e.valor;
      case 'alvo': {
        if (e.constante) return e.constante.valor;
        const v = this.lerBase(e.slot!, q);
        if (e.acessos.length === 0) return v;
        const alvo = e as unknown as Alvo;
        return this.seguir(alvo, v, this.indicesPuros(alvo, q));
      }
      case 'chamada':
        return NATIVAS[e.norm].fn(
          e.args.map((a) => this.aval(a, q)),
          this.ctx,
        );
      case 'un':
        return this.unario(e.op, this.aval(e.e, q));
      case 'bin':
        return this.binario(e, this.aval(e.a, q), this.aval(e.b, q));
    }
  }

  /**
   * Expressão que chama funções do usuário: pede ao laço de `executar()` que rode
   * `avalG` como sub-gerador. Uso: `e.puro ? this.aval(e, q) : yield this.avaliarDepois(e, q)`.
   * As expressões puras (a grande maioria) continuam sem criar gerador nenhum.
   */
  private avaliarDepois(e: Expr, q: Quadro): Sub {
    return new Sub(this.avalG(e, q));
  }

  private *avalG(e: Expr, q: Quadro): Gen<unknown> {
    if (e.puro) return this.aval(e, q);
    switch (e.k) {
      case 'alvo': {
        const alvo = e as unknown as Alvo;
        const idx = ((yield new Sub(this.indices(alvo, q))) as unknown[][]);
        return this.seguir(alvo, this.lerBase(e.slot!, q), idx);
      }
      case 'chamada': {
        if (e.rotina) return ((yield new Sub(this.chamar(e.rotina, e.args, q))) as unknown);
        const args: unknown[] = [];
        for (const a of e.args) args.push(a.puro ? this.aval(a, q) : yield this.avaliarDepois(a, q));
        return NATIVAS[e.norm].fn(args, this.ctx);
      }
      case 'un':
        return this.unario(e.op, e.e.puro ? this.aval(e.e, q) : yield this.avaliarDepois(e.e, q));
      case 'bin': {
        const a = e.a.puro ? this.aval(e.a, q) : yield this.avaliarDepois(e.a, q);
        const b = e.b.puro ? this.aval(e.b, q) : yield this.avaliarDepois(e.b, q);
        return this.binario(e, a, b);
      }
      default:
        return this.aval(e, q);
    }
  }

  private unario(op: '-' | '+' | 'nao', v: unknown): unknown {
    if (op === 'nao') return !v;
    if (op === '-') return (v as number) === 0 ? 0 : -(v as number);
    return v;
  }

  private inteiro(r: number, descricao: () => string = () => 'o resultado'): number {
    if (!Number.isSafeInteger(r)) {
      erro('EXE11', `O valor de ${descricao()} passa de 9 quatrilhões e é grande demais para o tipo inteiro. Use real se precisar de valores maiores.`);
    }
    return r;
  }

  private real(r: number): number {
    if (!Number.isFinite(r)) erro('EXE11', 'O resultado é grande demais para ser representado.');
    return r;
  }

  private divisaoPorZero(divisor: Expr): never {
    if (divisor.k === 'alvo' && !divisor.constante) {
      return erro('EXE01', `Divisão por zero: o valor de \`${nomeAlvo(divisor)}\` é 0.`);
    }
    return erro('EXE01', 'Divisão por zero.');
  }

  private binario(e: Extract<Expr, { k: 'bin' }>, a: unknown, b: unknown): unknown {
    const ehInteiro = e.tipo?.k === 'inteiro';
    switch (e.op) {
      case '+':
        if (e.tipo?.k === 'caractere') return (a as string) + (b as string);
        return ehInteiro ? this.inteiro((a as number) + (b as number)) : this.real((a as number) + (b as number));
      case '-':
        return ehInteiro ? this.inteiro((a as number) - (b as number)) : this.real((a as number) - (b as number));
      case '*': {
        const r = (a as number) * (b as number);
        return ehInteiro ? this.inteiro(r === 0 ? 0 : r) : this.real(r);
      }
      case '/':
        if (b === 0) this.divisaoPorZero(e.b);
        return this.real((a as number) / (b as number));
      case '\\':
      case 'div':
        if (b === 0) this.divisaoPorZero(e.b);
        return Math.trunc((a as number) / (b as number)) || 0;
      case 'mod':
      case '%':
        if (b === 0) this.divisaoPorZero(e.b);
        return (a as number) % (b as number) || 0;
      case '^':
        return potencia(a as number, b as number, ehInteiro || (e.a.tipo?.k === 'inteiro' && e.b.tipo?.k === 'inteiro'));
      case '=':
        return a === b;
      case '<>':
        return a !== b;
      case '<':
        return (a as number) < (b as number);
      case '>':
        return (a as number) > (b as number);
      case '<=':
        return (a as number) <= (b as number);
      case '>=':
        return (a as number) >= (b as number);
      case 'e':
        return (a as boolean) && (b as boolean);
      case 'ou':
        return (a as boolean) || (b as boolean);
      case 'xou':
        return a !== b;
    }
  }
}
