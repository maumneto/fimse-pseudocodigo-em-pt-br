/**
 * Verificação semântica (RF16): resolve nomes, constantes e tipos, aponta
 * PSC012–PSC017 e anota a árvore (tipo de cada expressão, endereço de cada
 * variável) para o interpretador.
 */
import { Problema, CodigoProblema, Severidade } from '../language/parser';
import {
  Alvo,
  Cmd,
  Expr,
  Pos,
  Programa,
  Rotina,
  Slot,
  T_INTEIRO,
  T_LOGICO,
  T_REAL,
  T_TEXTO,
  Tipo,
  TipoBasico,
  TipoSintatico,
  ehBasico,
  ehNumerico,
  tipoTexto,
} from './ast';
import { NATIVAS, aceita } from './nativas';

export interface ResultadoSemantica {
  /** PSC012–PSC017 (mostrados no editor). */
  problemas: Problema[];
  /** Nomes não declarados: impedem a execução em qualquer dialeto. */
  naoDeclarados: Problema[];
}

type ValorConst = { valor: number | string | boolean; tipo: TipoBasico };

interface InfoVar {
  tipo?: Tipo;
  slot: Slot;
}

interface Contexto {
  rotina?: Rotina;
  locais: Map<string, InfoVar>;
  laco: number;
}

const NOMES_ES = new Set(['leia', 'ler', 'escreva', 'escreval', 'escrever', 'imprima', 'imprimir', 'limpatela', 'aleatorio']);

/** Nome do tipo para mensagens ao aluno. */
function nomeTipo(t: Tipo | undefined): string {
  if (!t) return 'valor';
  switch (t.k) {
    case 'inteiro':
      return 'número inteiro';
    case 'real':
      return 'número real';
    case 'caractere':
      return 'texto';
    case 'logico':
      return 'valor lógico';
    case 'vetor':
      return 'vetor';
    case 'registro':
      return `registro ${t.nome}`;
  }
}

export function tiposIguais(a: Tipo | undefined, b: Tipo | undefined): boolean {
  if (!a || !b) return true;
  if (a.k !== b.k) return false;
  if (a.k === 'vetor' && b.k === 'vetor') {
    return (
      a.dims.length === b.dims.length &&
      a.dims.every((d, i) => d.ini === b.dims[i].ini && d.fim === b.dims[i].fim) &&
      tiposIguais(a.elem, b.elem)
    );
  }
  if (a.k === 'registro' && b.k === 'registro') return a.nome === b.nome;
  return true;
}

export function verificarPrograma(prog: Programa): ResultadoSemantica {
  return new Verificador(prog).verificar();
}

class Verificador {
  private readonly problemas: Problema[] = [];
  private readonly naoDeclarados: Problema[] = [];
  private readonly consts = new Map<string, ValorConst>();
  private readonly registros = new Map<string, Tipo>();
  private readonly globais = new Map<string, InfoVar>();
  private readonly rotinas = new Map<string, Rotina>();

  constructor(private readonly prog: Programa) {}

  private prob(codigo: CodigoProblema, severidade: Severidade, mensagem: string, pos: Pos, comprimento = 1): void {
    this.problemas.push({
      codigo,
      severidade,
      mensagem,
      inicio: { linha: pos.linha, coluna: pos.coluna },
      fim: { linha: pos.linha, coluna: pos.coluna + Math.max(1, comprimento) },
    });
  }

  private naoDeclarado(mensagem: string, pos: Pos, comprimento: number): void {
    this.naoDeclarados.push({
      codigo: 'PSC005',
      severidade: 'erro',
      mensagem,
      inicio: { linha: pos.linha, coluna: pos.coluna },
      fim: { linha: pos.linha, coluna: pos.coluna + comprimento },
    });
  }

  verificar(): ResultadoSemantica {
    const p = this.prog;

    // Constantes
    for (const c of p.constantes) {
      const v = this.avaliarConst(c.e);
      if (!v) {
        this.prob('PSC012', 'erro', `O valor da constante '${c.nome}' só pode usar números, textos e outras constantes.`, c.e.pos);
        continue;
      }
      if (this.consts.has(c.norm)) this.prob('PSC012', 'erro', `A constante '${c.nome}' foi declarada mais de uma vez.`, c.pos, c.nome.length);
      c.valor = v.valor;
      c.tipo = v.tipo;
      this.consts.set(c.norm, v);
    }

    // Registros
    for (const r of p.registros) {
      const campos = new Map<string, { nome: string; tipo: Tipo }>();
      const tipo: Tipo = { k: 'registro', nome: r.nome, campos };
      for (const c of r.campos) {
        const tc = this.resolverTipo(c.tipoSint);
        c.tipo = tc;
        if (campos.has(c.norm)) this.prob('PSC012', 'erro', `O campo '${c.nome}' aparece mais de uma vez no registro '${r.nome}'.`, c.pos, c.nome.length);
        if (tc) campos.set(c.norm, { nome: c.nome, tipo: tc });
      }
      this.registros.set(r.norm, tipo);
    }

    // Globais
    p.globais.forEach((d, i) => {
      d.tipo = this.resolverTipo(d.tipoSint);
      if (this.globais.has(d.norm) || this.consts.has(d.norm)) {
        this.prob('PSC012', 'erro', `O nome '${d.nome}' já foi declarado.`, d.pos, d.nome.length);
      }
      this.globais.set(d.norm, { tipo: d.tipo, slot: { global: true, i } });
    });

    // Rotinas (assinaturas primeiro, para permitir chamadas em qualquer ordem e recursão)
    for (const r of p.rotinas) {
      if (this.rotinas.has(r.norm)) this.prob('PSC012', 'erro', `Já existe uma função ou procedimento chamado '${r.nome}'.`, r.pos);
      if (this.globais.has(r.norm)) this.prob('PSC012', 'erro', `O nome '${r.nome}' já é usado por uma variável.`, r.pos);
      for (const pr of r.params) pr.tipo = this.resolverTipo(pr.tipoSint);
      if (r.categoria === 'funcao') {
        if (r.retornoSint) r.retorno = this.resolverTipo(r.retornoSint);
        else this.prob('PSC012', 'erro', `A função '${r.nome}' precisa de um tipo de retorno. Exemplo: funcao ${r.nome}(...): inteiro`, r.pos);
        if (r.retorno && !ehBasico(r.retorno)) {
          this.prob('PSC012', 'erro', `Uma função só pode devolver inteiro, real, caractere ou logico.`, r.retornoSint!.pos);
        }
      }
      this.rotinas.set(r.norm, r);
    }

    for (const r of p.rotinas) {
      const locais = new Map<string, InfoVar>();
      let i = 0;
      for (const pr of r.params) {
        if (locais.has(pr.norm)) this.prob('PSC012', 'erro', `O parâmetro '${pr.nome}' aparece mais de uma vez.`, pr.pos, pr.nome.length);
        locais.set(pr.norm, { tipo: pr.tipo, slot: { global: false, i: i++, ref: pr.ref } });
      }
      for (const d of r.locais) {
        d.tipo = this.resolverTipo(d.tipoSint);
        if (locais.has(d.norm)) this.prob('PSC012', 'erro', `O nome '${d.nome}' já foi declarado em '${r.nome}'.`, d.pos, d.nome.length);
        locais.set(d.norm, { tipo: d.tipo, slot: { global: false, i: i++ } });
      }
      r.totalSlots = i;
      this.comandos(r.corpo, { rotina: r, locais, laco: 0 });
    }

    this.comandos(p.corpo, { locais: new Map(), laco: 0 });
    return { problemas: this.problemas, naoDeclarados: this.naoDeclarados };
  }

  // ------------------------------------------------------------ constantes e tipos
  private avaliarConst(e: Expr): ValorConst | undefined {
    switch (e.k) {
      case 'num':
        return { valor: e.valor, tipo: e.inteiro ? 'inteiro' : 'real' };
      case 'texto':
        return { valor: e.valor, tipo: 'caractere' };
      case 'logico':
        return { valor: e.valor, tipo: 'logico' };
      case 'alvo':
        return e.acessos.length === 0 ? this.consts.get(e.norm) : undefined;
      case 'un': {
        const v = this.avaliarConst(e.e);
        if (!v) return undefined;
        if (e.op === 'nao') return v.tipo === 'logico' ? { valor: !v.valor, tipo: 'logico' } : undefined;
        if (v.tipo !== 'inteiro' && v.tipo !== 'real') return undefined;
        return { valor: e.op === '-' ? -(v.valor as number) : (v.valor as number), tipo: v.tipo };
      }
      case 'bin': {
        const a = this.avaliarConst(e.a);
        const b = this.avaliarConst(e.b);
        if (!a || !b) return undefined;
        if (e.op === '+' && a.tipo === 'caractere' && b.tipo === 'caractere') {
          return { valor: (a.valor as string) + (b.valor as string), tipo: 'caractere' };
        }
        const num = (t: TipoBasico) => t === 'inteiro' || t === 'real';
        if (!num(a.tipo) || !num(b.tipo)) return undefined;
        const x = a.valor as number;
        const y = b.valor as number;
        const inteiros = a.tipo === 'inteiro' && b.tipo === 'inteiro';
        switch (e.op) {
          case '+':
            return { valor: x + y, tipo: inteiros ? 'inteiro' : 'real' };
          case '-':
            return { valor: x - y, tipo: inteiros ? 'inteiro' : 'real' };
          case '*':
            return { valor: x * y, tipo: inteiros ? 'inteiro' : 'real' };
          case '/':
            return y === 0 ? undefined : { valor: x / y, tipo: 'real' };
          case '\\':
          case 'div':
            return inteiros && y !== 0 ? { valor: Math.trunc(x / y), tipo: 'inteiro' } : undefined;
          case 'mod':
          case '%':
            return inteiros && y !== 0 ? { valor: x % y, tipo: 'inteiro' } : undefined;
          case '^':
            return { valor: x ** y, tipo: inteiros && y >= 0 ? 'inteiro' : 'real' };
        }
        return undefined;
      }
      default:
        return undefined;
    }
  }

  private resolverTipo(ts: TipoSintatico): Tipo | undefined {
    switch (ts.k) {
      case 'inteiro':
      case 'real':
      case 'caractere':
      case 'logico':
        return { k: ts.k };
      case 'nomeado': {
        const r = this.registros.get(ts.norm);
        if (!r) this.prob('PSC012', 'erro', `O tipo '${ts.nome}' não foi definido. Defina-o na seção 'tipo' ou use inteiro, real, caractere ou logico.`, ts.pos, ts.nome.length);
        return r;
      }
      case 'vetor': {
        const dims = [];
        let total = 1;
        for (const d of ts.dims) {
          const ini = this.avaliarConst(d.ini);
          const fim = this.avaliarConst(d.fim);
          if (!ini || !fim || ini.tipo !== 'inteiro' || fim.tipo !== 'inteiro') {
            this.prob('PSC012', 'erro', 'Os limites do vetor precisam ser números inteiros ou constantes (ex.: vetor[1..10] ou vetor[1..TAM]).', (!ini || ini.tipo !== 'inteiro' ? d.ini : d.fim).pos);
            return undefined;
          }
          const a = ini.valor as number;
          const b = fim.valor as number;
          if (a > b) {
            this.prob('PSC012', 'erro', `O limite inicial do vetor (${a}) é maior que o final (${b}).`, d.ini.pos);
            return undefined;
          }
          total *= b - a + 1;
          dims.push({ ini: a, fim: b });
        }
        if (total > 10_000_000) {
          this.prob('PSC012', 'erro', `Vetor grande demais (${total} elementos). O limite é 10 milhões.`, ts.pos);
          return undefined;
        }
        const elem = this.resolverTipo(ts.elem);
        return elem ? { k: 'vetor', dims, elem } : undefined;
      }
    }
  }

  // ------------------------------------------------------------ comandos
  private comandos(cmds: Cmd[], ctx: Contexto): void {
    for (const c of cmds) this.comando(c, ctx);
  }

  private comando(c: Cmd, ctx: Contexto): void {
    switch (c.k) {
      case 'atrib': {
        const tAlvo = this.lvalue(c.alvo, ctx, 'atribuir');
        const tE = this.expr(c.e, ctx);
        this.compatibilidade(tAlvo, tE, c.e.pos, `a variável '${nomeAlvo(c.alvo)}'`, false);
        break;
      }
      case 'se':
        this.condicao(c.cond, 'se', ctx);
        this.comandos(c.entao, ctx);
        if (c.senao) this.comandos(c.senao, ctx);
        break;
      case 'enquanto':
        this.condicao(c.cond, 'enquanto', ctx);
        this.comandos(c.corpo, { ...ctx, laco: ctx.laco + 1 });
        break;
      case 'repita':
        this.comandos(c.corpo, { ...ctx, laco: ctx.laco + 1 });
        this.condicao(c.cond, 'repita … ate', ctx);
        break;
      case 'para': {
        const tv = this.lvalue(c.v, ctx, 'contador');
        if (tv && tv.k !== 'inteiro') this.prob('PSC012', 'erro', `O contador do 'para' precisa ser uma variável inteira, mas '${c.v.nome}' é ${nomeTipo(tv)}.`, c.v.pos, c.v.nome.length);
        for (const [nome, e] of [
          ['valor inicial', c.de],
          ['valor final', c.ate],
          ['passo', c.passo],
        ] as const) {
          if (!e) continue;
          const t = this.expr(e, ctx);
          if (t && t.k !== 'inteiro') this.prob('PSC012', 'erro', `O ${nome} do 'para' precisa ser um número inteiro, mas é ${nomeTipo(t)}.`, e.pos);
        }
        this.comandos(c.corpo, { ...ctx, laco: ctx.laco + 1 });
        break;
      }
      case 'escolha': {
        const te = this.expr(c.e, ctx);
        if (te && !ehBasico(te)) this.prob('PSC012', 'erro', "O 'escolha' precisa de um número, texto ou valor lógico.", c.e.pos);
        for (const caso of c.casos) {
          for (const v of caso.valores) {
            for (const e of [v.de, v.ate]) {
              if (!e) continue;
              const tv = this.expr(e, ctx);
              if (te && tv && !(ehNumerico(te) && ehNumerico(tv)) && te.k !== tv.k) {
                this.prob('PSC012', 'erro', `O valor do 'caso' é ${nomeTipo(tv)}, mas o 'escolha' compara ${nomeTipo(te)}.`, e.pos);
              }
            }
          }
          this.comandos(caso.corpo, ctx);
        }
        if (c.outro) this.comandos(c.outro, ctx);
        break;
      }
      case 'chamada':
        this.chamada(c, ctx, true);
        break;
      case 'escreva':
        for (const a of c.args) {
          const t = this.expr(a.e, ctx);
          if (t && !ehBasico(t)) {
            this.prob('PSC012', 'erro', 'Não é possível escrever um vetor ou registro inteiro. Escreva um elemento de cada vez (ex.: v[i]).', a.e.pos);
          }
          for (const f of [a.largura, a.decimais]) {
            if (!f) continue;
            const tf = this.expr(f, ctx);
            if (tf && tf.k !== 'inteiro') this.prob('PSC012', 'erro', 'A largura e as casas decimais do escreva precisam ser números inteiros (ex.: x:8:2).', f.pos);
          }
        }
        break;
      case 'leia':
        for (const a of c.alvos) {
          const t = this.lvalue(a, ctx, 'leia');
          if (t && !ehBasico(t)) this.prob('PSC012', 'erro', 'Não é possível ler um vetor ou registro inteiro de uma vez. Leia um elemento de cada vez (ex.: leia(v[i])).', a.pos, a.nome.length);
        }
        break;
      case 'retorne':
        if (!ctx.rotina || ctx.rotina.categoria !== 'funcao') {
          this.prob('PSC015', 'erro', "'retorne' só pode ser usado dentro de uma função.", c.pos, 7);
          if (c.e) this.expr(c.e, ctx);
        } else if (!c.e) {
          this.prob('PSC012', 'erro', `A função '${ctx.rotina.nome}' precisa devolver um valor: retorne <valor>.`, c.pos, 7);
        } else {
          const t = this.expr(c.e, ctx);
          this.compatibilidade(ctx.rotina.retorno, t, c.e.pos, `o retorno da função '${ctx.rotina.nome}'`, false);
        }
        break;
      case 'interrompa':
        if (ctx.laco === 0) this.prob('PSC015', 'erro', "'interrompa' só pode ser usado dentro de um laço (enquanto, para ou repita).", c.pos, 10);
        break;
      case 'limpatela':
      case 'pausa':
      case 'naoSuportado':
        break;
    }
  }

  private condicao(e: Expr, nome: string, ctx: Contexto): void {
    const t = this.expr(e, ctx);
    if (t && t.k !== 'logico') {
      this.prob('PSC012', 'erro', `A condição do '${nome}' precisa ser lógica (verdadeiro ou falso), mas é ${nomeTipo(t)}. Exemplo: x > 0`, e.pos);
    }
  }

  private compatibilidade(dest: Tipo | undefined, orig: Tipo | undefined, pos: Pos, descricao: string, permitirComposto: boolean): void {
    if (!dest || !orig) return;
    if (!ehBasico(dest) || !ehBasico(orig)) {
      if (permitirComposto && tiposIguais(dest, orig)) return;
      if (!permitirComposto && (dest.k === 'vetor' || dest.k === 'registro') && tiposIguais(dest, orig)) {
        this.prob('PSC012', 'erro', 'Atribuir um vetor ou registro inteiro ainda não é suportado. Copie elemento por elemento.', pos);
        return;
      }
      this.prob('PSC012', 'erro', `Não é possível usar ${nomeTipo(orig)} em ${descricao}, que é ${tipoTexto(dest)}.`, pos);
      return;
    }
    if (dest.k === orig.k) return;
    if (dest.k === 'real' && orig.k === 'inteiro') return;
    if (dest.k === 'inteiro' && orig.k === 'real') {
      this.prob('PSC013', 'aviso', `Guardar um número real em ${descricao} (inteiro) vai dar erro ao executar. Use int() para descartar as casas decimais ou arredonda() para arredondar.`, pos);
      return;
    }
    this.prob('PSC012', 'erro', `Não é possível guardar ${nomeTipo(orig)} em ${descricao}, que é do tipo ${tipoTexto(dest)}.`, pos);
  }

  // ------------------------------------------------------------ nomes
  private resolverVariavel(nome: string, ctx: Contexto): InfoVar | undefined {
    return ctx.locais.get(nome) ?? this.globais.get(nome);
  }

  /** Alvo que recebe valor (atribuição, leia, contador, parâmetro var). */
  private lvalue(a: Alvo, ctx: Contexto, uso: 'atribuir' | 'leia' | 'contador' | 'referencia'): Tipo | undefined {
    const v = this.resolverVariavel(a.norm, ctx);
    if (!v) {
      if (this.consts.has(a.norm)) {
        if (uso !== 'referencia') this.prob('PSC017', 'erro', `'${a.nome}' é uma constante e não pode receber outro valor.`, a.pos, a.nome.length);
        return undefined;
      }
      if (this.rotinas.has(a.norm)) {
        this.prob('PSC012', 'erro', `'${a.nome}' é uma função ou procedimento, não uma variável. Para devolver um valor, use 'retorne'.`, a.pos, a.nome.length);
        return undefined;
      }
      this.naoDeclarado(`A variável '${a.nome}' não foi declarada. Para executar, declare-a em 'var' (o tipo diz como guardar o valor).`, a.pos, a.nome.length);
      return undefined;
    }
    a.slot = v.slot;
    const t = this.acessos(a, v.tipo, ctx);
    a.tipo = t;
    return t;
  }

  private acessos(a: Alvo | Extract<Expr, { k: 'alvo' }>, base: Tipo | undefined, ctx: Contexto): Tipo | undefined {
    let t = base;
    let descricao = a.nome;
    for (const ac of a.acessos) {
      if (ac.k === 'indice') {
        for (const e of ac.exprs) {
          const ti = this.expr(e, ctx);
          if (ti && !ehNumerico(ti)) this.prob('PSC012', 'erro', `O índice precisa ser um número inteiro, mas é ${nomeTipo(ti)}.`, e.pos);
        }
        if (!t) return undefined;
        if (t.k !== 'vetor') {
          this.prob('PSC012', 'erro', `'${descricao}' não é um vetor; não use colchetes.`, ac.pos);
          return undefined;
        }
        if (ac.exprs.length !== t.dims.length) {
          this.prob('PSC012', 'erro', `'${descricao}' tem ${t.dims.length} dimensão(ões), mas foi usado com ${ac.exprs.length} índice(s).`, ac.pos);
          return undefined;
        }
        t = t.elem;
        descricao += '[…]';
      } else {
        if (!t) return undefined;
        if (t.k !== 'registro') {
          this.prob('PSC012', 'erro', `'${descricao}' não é um registro; não use '.'.`, ac.pos);
          return undefined;
        }
        const campo = t.campos.get(ac.norm);
        if (!campo) {
          this.prob('PSC012', 'erro', `O registro '${t.nome}' não tem o campo '${ac.nome}'.`, ac.pos, ac.nome.length);
          return undefined;
        }
        t = campo.tipo;
        descricao += '.' + ac.nome;
      }
    }
    return t;
  }

  private chamada(c: Extract<Cmd, { k: 'chamada' }> | Extract<Expr, { k: 'chamada' }>, ctx: Contexto, comoComando: boolean): Tipo | undefined {
    const r = this.rotinas.get(c.norm);
    if (r) {
      c.rotina = r;
      if (!comoComando && r.categoria === 'procedimento') {
        this.prob('PSC012', 'erro', `'${r.nome}' é um procedimento e não devolve valor. Use-o como comando, sozinho na linha.`, c.pos, c.nome.length);
      }
      this.argumentos(r, c.args, c.pos, c.nome.length, ctx);
      return r.categoria === 'funcao' ? r.retorno : undefined;
    }
    const nat = NATIVAS[c.norm];
    if (nat) {
      c.nativa = true;
      const tipos = c.args.map((a) => this.expr(a, ctx));
      if (c.args.length !== nat.params.length) {
        this.prob('PSC014', 'erro', `'${c.nome}' precisa de ${nat.params.length} argumento(s), mas recebeu ${c.args.length}.`, c.pos, c.nome.length);
        return undefined;
      }
      nat.params.forEach((p, i) => {
        if (!aceita(p, tipos[i])) {
          const esperado = p === 'num' ? 'um número' : p === 'texto' ? 'um texto' : 'um valor simples';
          this.prob('PSC012', 'erro', `O argumento ${i + 1} de '${c.nome}' precisa ser ${esperado}, mas é ${nomeTipo(tipos[i])}.`, c.args[i].pos);
        }
      });
      return nat.retorno(tipos);
    }
    if (NOMES_ES.has(c.norm)) {
      this.prob('PSC012', 'erro', `'${c.nome}' é um comando e não pode ser usado dentro de uma expressão.`, c.pos, c.nome.length);
      return undefined;
    }
    for (const a of c.args) this.expr(a, ctx);
    this.naoDeclarado(`A função ou procedimento '${c.nome}' não foi declarado(a).`, c.pos, c.nome.length);
    return undefined;
  }

  private argumentos(r: Rotina, args: Expr[], pos: Pos, comprimento: number, ctx: Contexto): void {
    if (args.length !== r.params.length) {
      this.prob('PSC014', 'erro', `'${r.nome}' precisa de ${r.params.length} argumento(s), mas recebeu ${args.length}.`, pos, comprimento);
      for (const a of args) this.expr(a, ctx);
      return;
    }
    r.params.forEach((p, i) => {
      const a = args[i];
      if (p.ref) {
        const ehVariavel = a.k === 'alvo' && !this.consts.has(a.norm) && !this.rotinas.has(a.norm) &&
          (this.resolverVariavel(a.norm, ctx) !== undefined || !NATIVAS[a.norm]);
        if (!ehVariavel) {
          this.prob('PSC016', 'erro', `O parâmetro '${p.nome}' de '${r.nome}' é por referência (var): passe uma variável, não um valor.`, a.pos);
          this.expr(a, ctx);
          return;
        }
        const t = this.lvalue(a as unknown as Alvo, ctx, 'referencia');
        a.tipo = t;
        a.puro = (a as Extract<Expr, { k: 'alvo' }>).acessos.every((ac) => ac.k === 'campo' || ac.exprs.every((e) => e.puro));
        if (t && p.tipo && !tiposIguais(t, p.tipo)) {
          this.prob('PSC012', 'erro', `O parâmetro por referência '${p.nome}' é ${tipoTexto(p.tipo)}; passe uma variável desse mesmo tipo.`, a.pos);
        }
        return;
      }
      const t = this.expr(a, ctx);
      this.compatibilidade(p.tipo, t, a.pos, `o parâmetro '${p.nome}' de '${r.nome}'`, true);
    });
  }

  // ------------------------------------------------------------ expressões
  private expr(e: Expr, ctx: Contexto): Tipo | undefined {
    const t = this.exprInterna(e, ctx);
    e.tipo = t;
    return t;
  }

  private exprInterna(e: Expr, ctx: Contexto): Tipo | undefined {
    e.puro = true;
    switch (e.k) {
      case 'num':
        return e.inteiro ? T_INTEIRO : T_REAL;
      case 'texto':
        return T_TEXTO;
      case 'logico':
        return T_LOGICO;
      case 'alvo': {
        const v = this.resolverVariavel(e.norm, ctx);
        if (v) {
          e.slot = v.slot;
          const t = this.acessos(e, v.tipo, ctx);
          e.puro = e.acessos.every((ac) => ac.k === 'campo' || ac.exprs.every((x) => x.puro));
          return t;
        }
        const c = this.consts.get(e.norm);
        if (c && e.acessos.length === 0) {
          e.constante = c;
          return { k: c.tipo };
        }
        // Função sem parênteses (f, pi, rand): vira chamada.
        const r = this.rotinas.get(e.norm);
        if ((r || NATIVAS[e.norm]) && e.acessos.length === 0) {
          const chamada = e as unknown as Extract<Expr, { k: 'chamada' }>;
          Object.assign(chamada, { k: 'chamada', args: [] });
          delete (chamada as { acessos?: unknown }).acessos;
          const t = this.chamada(chamada, ctx, false);
          chamada.puro = !chamada.rotina;
          return t;
        }
        if (c) {
          this.prob('PSC012', 'erro', `'${e.nome}' é uma constante e não tem índices nem campos.`, e.pos, e.nome.length);
          return undefined;
        }
        this.naoDeclarado(`A variável '${e.nome}' não foi declarada. Para executar, declare-a em 'var' (o tipo diz como guardar o valor).`, e.pos, e.nome.length);
        return undefined;
      }
      case 'chamada': {
        const t = this.chamada(e, ctx, false);
        e.puro = !e.rotina && e.args.every((a) => a.puro);
        return t;
      }
      case 'un': {
        const t = this.expr(e.e, ctx);
        e.puro = !!e.e.puro;
        if (e.op === 'nao') {
          if (t && t.k !== 'logico') this.prob('PSC012', 'erro', `O 'nao' só funciona com valores lógicos, mas recebeu ${nomeTipo(t)}.`, e.pos, 3);
          return T_LOGICO;
        }
        if (t && !ehNumerico(t)) {
          this.prob('PSC012', 'erro', `O sinal '${e.op}' só funciona com números, mas recebeu ${nomeTipo(t)}.`, e.pos);
          return undefined;
        }
        return t;
      }
      case 'bin': {
        const ta = this.expr(e.a, ctx);
        const tb = this.expr(e.b, ctx);
        e.puro = !!e.a.puro && !!e.b.puro;
        if (!ta || !tb) return tipoProvavel(e.op, ta, tb);
        return this.tipoBinario(e, ta, tb);
      }
    }
  }

  private tipoBinario(e: Extract<Expr, { k: 'bin' }>, ta: Tipo, tb: Tipo): Tipo | undefined {
    const num = ehNumerico(ta) && ehNumerico(tb);
    const inteiros = ta.k === 'inteiro' && tb.k === 'inteiro';
    const falha = (msg: string): undefined => {
      this.prob('PSC012', 'erro', msg, e.posOp, e.op.length);
      return undefined;
    };
    const entre = `${nomeTipo(ta)} e ${nomeTipo(tb)}`;
    switch (e.op) {
      case '+':
        if (num) return inteiros ? T_INTEIRO : T_REAL;
        if (ta.k === 'caractere' && tb.k === 'caractere') return T_TEXTO;
        return falha(`Não é possível somar ${entre}. O '+' soma números ou junta dois textos.`);
      case '-':
      case '*':
        if (num) return inteiros ? T_INTEIRO : T_REAL;
        return falha(`O operador '${e.op}' só funciona com números, mas recebeu ${entre}.`);
      case '/':
        if (num) return T_REAL;
        return falha(`O operador '/' só funciona com números, mas recebeu ${entre}.`);
      case '\\':
      case 'div':
      case 'mod':
      case '%':
        if (inteiros) return T_INTEIRO;
        if (num) return falha(`O operador '${e.op}' exige números inteiros. Use int() para converter o valor real.`);
        return falha(`O operador '${e.op}' só funciona com números inteiros, mas recebeu ${entre}.`);
      case '^': {
        if (!num) return falha(`O operador '^' só funciona com números, mas recebeu ${entre}.`);
        const expoenteNegativo = e.b.k === 'un' && e.b.op === '-' && e.b.e.k === 'num';
        return inteiros && !expoenteNegativo ? T_INTEIRO : T_REAL;
      }
      case '=':
      case '<>':
        if (num || (ta.k === tb.k && ehBasico(ta))) return T_LOGICO;
        return falha(`Não é possível comparar ${entre}.`);
      case '<':
      case '>':
      case '<=':
      case '>=':
        if (num || (ta.k === 'caractere' && tb.k === 'caractere')) return T_LOGICO;
        return falha(`Não é possível comparar ${entre} com '${e.op}'.`);
      case 'e':
      case 'ou':
      case 'xou':
        if (ta.k === 'logico' && tb.k === 'logico') return T_LOGICO;
        return falha(`O operador '${e.op}' só funciona com valores lógicos, mas recebeu ${entre}. Use parênteses: (x > 0) e (y > 0)`);
    }
  }
}

/** Tipo do resultado quando um dos lados é desconhecido (evita erros em cascata). */
function tipoProvavel(op: string, ta?: Tipo, tb?: Tipo): Tipo | undefined {
  if (['=', '<>', '<', '>', '<=', '>=', 'e', 'ou', 'xou'].includes(op)) return T_LOGICO;
  if (op === '/') return T_REAL;
  if (['\\', 'div', 'mod', '%'].includes(op)) return T_INTEIRO;
  return ta ?? tb;
}

export function nomeAlvo(a: { nome: string; acessos: Alvo['acessos'] }): string {
  return a.nome + a.acessos.map((ac) => (ac.k === 'campo' ? '.' + ac.nome : '[…]')).join('');
}
