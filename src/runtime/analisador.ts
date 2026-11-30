/**
 * Analisador completo (RF16): transforma os tokens em uma árvore do programa (AST),
 * seguindo a gramática da §2.9 do documento de requisitos.
 *
 * Erros estruturais (blocos sem fechamento etc.) já são apontados pelo analisador
 * estrutural (src/language/parser.ts). Aqui só reportamos PSC011 (sintaxe de
 * comandos e expressões) e nos recuperamos pulando para a próxima linha.
 */
import { Token, tokenizar, OpcoesLexer, ehAtribuicao } from '../language/lexer';
import { Problema } from '../language/parser';
import {
  Acesso,
  Alvo,
  ArgEscreva,
  Cmd,
  Constante,
  Declaracao,
  DefRegistro,
  Expr,
  OpBinario,
  Parametro,
  Pos,
  Programa,
  Rotina,
  TipoSintatico,
  ValorCaso,
} from './ast';

class ErroSintaxe extends Error {}

/** Palavras que encerram um bloco de comandos. */
const TERMINADORES = new Set([
  'fimse',
  'senao',
  'fimenquanto',
  'fimpara',
  'fimescolha',
  'caso',
  'outrocaso',
  'fimfuncao',
  'fimprocedimento',
  'fimalgoritmo',
  'ate',
  'inicio',
  'var',
  'funcao',
  'procedimento',
  'const',
  'tipo',
  'fimregistro',
]);

const SAIDA = new Set(['escreva', 'escreval', 'escrever', 'imprima', 'imprimir']);
const ENTRADA = new Set(['leia', 'ler']);
const OPS_RELACIONAIS = new Set(['=', '<>', '!=', '<', '>', '<=', '>=']);
const OPS_MULT = new Set(['*', '/', '\\', 'div', 'mod', '%']);

export interface ResultadoAnalise {
  programa: Programa;
  problemas: Problema[];
}

const posDe = (t: Token): Pos => ({ linha: t.inicio.linha, coluna: t.inicio.coluna });

export function analisarPrograma(texto: string, opcoes: OpcoesLexer = {}): ResultadoAnalise {
  const tokens = tokenizar(texto, opcoes).filter((t) => t.tipo !== 'comentario');
  return new Analisador(tokens).programa();
}

class Analisador {
  private i = 0;
  private profParenteses = 0;
  readonly problemas: Problema[] = [];

  constructor(private readonly toks: Token[]) {}

  // ------------------------------------------------------------ utilidades
  private get atual(): Token | undefined {
    return this.toks[this.i];
  }

  private prox(n = 1): Token | undefined {
    return this.toks[this.i + n];
  }

  private get anterior(): Token | undefined {
    return this.toks[this.i - 1];
  }

  private avancar(): Token {
    return this.toks[this.i++];
  }

  private ehPalavra(t: Token | undefined, norm: string): boolean {
    return !!t && t.tipo === 'palavra' && t.norm === norm;
  }

  private ehTexto(t: Token | undefined, texto: string): boolean {
    return !!t && (t.tipo === 'pontuacao' || t.tipo === 'operador') && t.texto === texto;
  }

  /** O token está na mesma linha do último token consumido (ou estamos dentro de parênteses). */
  private naMesmaLinha(t: Token | undefined): boolean {
    if (!t) return false;
    if (this.profParenteses > 0) return true;
    const ant = this.anterior;
    return !ant || ant.fim.linha === t.inicio.linha;
  }

  private erro(t: Token | undefined, mensagem: string): never {
    const alvo = t ?? this.anterior;
    if (alvo) {
      this.problemas.push({
        codigo: 'PSC011',
        severidade: 'erro',
        mensagem,
        inicio: alvo.inicio,
        fim: alvo.fim,
      });
    } else {
      this.problemas.push({
        codigo: 'PSC011',
        severidade: 'erro',
        mensagem,
        inicio: { linha: 0, coluna: 0 },
        fim: { linha: 0, coluna: 0 },
      });
    }
    throw new ErroSintaxe(mensagem);
  }

  private esperarPalavra(norm: string): Token {
    const t = this.atual;
    if (this.ehPalavra(t, norm)) return this.avancar();
    return this.erro(t, t ? `Esperado '${norm}', mas foi encontrado '${t.texto}'.` : `Esperado '${norm}' antes do fim do arquivo.`);
  }

  private esperarTexto(texto: string): Token {
    const t = this.atual;
    if (this.ehTexto(t, texto)) return this.avancar();
    return this.erro(t, t ? `Esperado '${texto}', mas foi encontrado '${t.texto}'.` : `Esperado '${texto}' antes do fim do arquivo.`);
  }

  private ehIdent(t: Token | undefined): boolean {
    return !!t && t.tipo === 'palavra' && (t.classe === 'ident' || t.classe === 'nativa');
  }

  private ehTerminador(t: Token | undefined): boolean {
    return !t || (t.tipo === 'palavra' && TERMINADORES.has(t.norm));
  }

  /** Recupera de um erro de sintaxe pulando o resto da linha do token problemático. */
  private pularLinha(linha: number): void {
    while (this.atual && this.atual.inicio.linha <= linha) this.i++;
    this.profParenteses = 0;
  }

  // ------------------------------------------------------------ programa
  programa(): ResultadoAnalise {
    const inicio = this.atual;
    const prog: Programa = {
      nome: 'algoritmo',
      constantes: [],
      registros: [],
      globais: [],
      rotinas: [],
      corpo: [],
      pos: inicio ? posDe(inicio) : { linha: 0, coluna: 0 },
    };
    let temCabecalho = false;

    if (this.ehPalavra(this.atual, 'algoritmo')) {
      temCabecalho = true;
      const t = this.avancar();
      const nome = this.atual;
      if (nome && nome.tipo === 'texto' && nome.inicio.linha === t.inicio.linha) {
        prog.nome = nome.texto.replace(/^["“”]|["“”]$/g, '') || 'algoritmo';
        this.avancar();
      } else if (nome && nome.tipo === 'palavra' && nome.inicio.linha === t.inicio.linha) {
        prog.nome = nome.texto;
        this.avancar();
      }
    }

    while (this.atual) {
      const t = this.atual;
      try {
        if (this.ehPalavra(t, 'const')) {
          this.avancar();
          this.secaoConst(prog.constantes);
        } else if (this.ehPalavra(t, 'tipo')) {
          this.avancar();
          this.secaoTipo(prog.registros);
        } else if (this.ehPalavra(t, 'var')) {
          this.avancar();
          prog.globais.push(...this.declaracoes());
        } else if (this.ehPalavra(t, 'funcao') || this.ehPalavra(t, 'procedimento')) {
          prog.rotinas.push(this.rotina());
        } else if (this.ehPalavra(t, 'inicio')) {
          this.avancar();
          prog.corpo = this.bloco();
          if (this.ehPalavra(this.atual, 'fimalgoritmo')) this.avancar();
          break;
        } else if (!temCabecalho) {
          // Trecho sem "algoritmo": os comandos vão direto para o corpo.
          prog.corpo.push(...this.bloco());
          if (this.atual) this.erro(this.atual, `'${this.atual.texto}' fora do lugar.`);
        } else {
          this.erro(t, `'${t.texto}' fora do lugar: aqui são esperados 'var', 'funcao', 'procedimento' ou 'inicio'.`);
        }
      } catch (e) {
        if (!(e instanceof ErroSintaxe)) throw e;
        this.pularLinha(t.inicio.linha);
      }
    }
    return { programa: prog, problemas: this.problemas };
  }

  private secaoConst(lista: Constante[]): void {
    while (this.ehIdent(this.atual)) {
      const nome = this.avancar();
      try {
        const op = this.atual;
        if (!(this.ehTexto(op, '=') || ehAtribuicao(op))) {
          this.erro(op, `Esperado '=' depois do nome da constante '${nome.texto}'.`);
        }
        this.avancar();
        const e = this.expr();
        lista.push({ nome: nome.texto, norm: nome.norm, e, pos: posDe(nome) });
        if (this.ehTexto(this.atual, ';')) this.avancar();
      } catch (err) {
        if (!(err instanceof ErroSintaxe)) throw err;
        this.pularLinha(nome.inicio.linha);
      }
    }
  }

  private secaoTipo(lista: DefRegistro[]): void {
    while (this.ehIdent(this.atual) && this.ehTexto(this.prox(), '=')) {
      const nome = this.avancar();
      this.avancar(); // =
      this.esperarPalavra('registro');
      const campos = this.declaracoes();
      this.esperarPalavra('fimregistro');
      lista.push({ nome: nome.texto, norm: nome.norm, campos, pos: posDe(nome) });
    }
  }

  /** Linhas `a, b: tipo` até encontrar algo que não seja um identificador. */
  private declaracoes(): Declaracao[] {
    const res: Declaracao[] = [];
    while (this.ehIdent(this.atual)) {
      const linha = this.atual!.inicio.linha;
      try {
        const nomes: Token[] = [this.avancar()];
        while (this.ehTexto(this.atual, ',')) {
          this.avancar();
          if (!this.ehIdent(this.atual)) this.erro(this.atual, 'Esperado o nome de uma variável depois da vírgula.');
          nomes.push(this.avancar());
        }
        this.esperarTexto(':');
        const tipo = this.tipo();
        for (const n of nomes) res.push({ nome: n.texto, norm: n.norm, tipoSint: tipo, pos: posDe(n) });
        if (this.ehTexto(this.atual, ';')) this.avancar();
      } catch (e) {
        if (!(e instanceof ErroSintaxe)) throw e;
        this.pularLinha(linha);
      }
    }
    return res;
  }

  private tipo(): TipoSintatico {
    const t = this.atual;
    if (!t || t.tipo !== 'palavra') return this.erro(t, 'Esperado um tipo (inteiro, real, caractere, logico ou vetor).');
    const pos = posDe(t);
    switch (t.norm) {
      case 'inteiro':
      case 'real':
      case 'logico':
      case 'caractere':
        this.avancar();
        return { k: t.norm, pos };
      case 'cadeia':
        this.avancar();
        return { k: 'caractere', pos };
      case 'vetor':
      case 'matriz': {
        this.avancar();
        this.esperarTexto('[');
        const dims: { ini: Expr; fim: Expr }[] = [];
        do {
          if (dims.length) this.avancar(); // ,
          const ini = this.unaria();
          this.esperarTexto('..');
          const fim = this.unaria();
          dims.push({ ini, fim });
        } while (this.ehTexto(this.atual, ','));
        this.esperarTexto(']');
        this.esperarPalavra('de');
        const elem = this.tipo();
        return { k: 'vetor', dims, elem, pos };
      }
      default:
        if (t.classe === 'ident') {
          this.avancar();
          return { k: 'nomeado', nome: t.texto, norm: t.norm, pos };
        }
        return this.erro(t, `'${t.texto}' não é um tipo. Use inteiro, real, caractere, logico ou vetor.`);
    }
  }

  private rotina(): Rotina {
    const kw = this.avancar();
    const categoria = kw.norm === 'funcao' ? 'funcao' : 'procedimento';
    const nome = this.atual;
    if (!this.ehIdent(nome)) this.erro(nome, `Esperado o nome ${categoria === 'funcao' ? 'da função' : 'do procedimento'}.`);
    this.avancar();
    const r: Rotina = {
      categoria,
      nome: nome!.texto,
      norm: nome!.norm,
      params: [],
      locais: [],
      corpo: [],
      pos: posDe(kw),
    };
    try {
      if (this.ehTexto(this.atual, '(') && this.naMesmaLinha(this.atual)) r.params = this.parametros();
      if (this.ehTexto(this.atual, ':') && this.naMesmaLinha(this.atual)) {
        this.avancar();
        r.retornoSint = this.tipo();
      }
    } catch (e) {
      if (!(e instanceof ErroSintaxe)) throw e;
      this.pularLinha(kw.inicio.linha);
    }
    while (this.ehPalavra(this.atual, 'var')) {
      this.avancar();
      r.locais.push(...this.declaracoes());
    }
    this.esperarPalavra('inicio');
    r.corpo = this.bloco();
    const fim = this.esperarPalavra(categoria === 'funcao' ? 'fimfuncao' : 'fimprocedimento');
    r.posFim = posDe(fim);
    return r;
  }

  private parametros(): Parametro[] {
    this.avancar(); // (
    this.profParenteses++;
    const res: Parametro[] = [];
    if (this.ehTexto(this.atual, ')')) {
      this.avancar();
      this.profParenteses--;
      return res;
    }
    for (;;) {
      let ref = false;
      if (this.ehPalavra(this.atual, 'var')) {
        this.avancar();
        ref = true;
      }
      const nomes: Token[] = [];
      for (;;) {
        if (!this.ehIdent(this.atual)) this.erro(this.atual, 'Esperado o nome de um parâmetro.');
        nomes.push(this.avancar());
        if (this.ehTexto(this.atual, ',')) {
          this.avancar();
          continue;
        }
        break;
      }
      this.esperarTexto(':');
      const tipo = this.tipo();
      for (const n of nomes) res.push({ nome: n.texto, norm: n.norm, tipoSint: tipo, pos: posDe(n), ref });
      if (this.ehTexto(this.atual, ';') || this.ehTexto(this.atual, ',')) {
        this.avancar();
        continue;
      }
      this.esperarTexto(')');
      this.profParenteses--;
      return res;
    }
  }

  // ------------------------------------------------------------ comandos
  private bloco(): Cmd[] {
    const cmds: Cmd[] = [];
    while (!this.ehTerminador(this.atual)) {
      const t = this.atual!;
      try {
        cmds.push(this.comando());
        if (this.ehTexto(this.atual, ';')) this.avancar();
      } catch (e) {
        if (!(e instanceof ErroSintaxe)) throw e;
        this.pularLinha(Math.max(t.inicio.linha, this.anterior?.fim.linha ?? 0));
      }
    }
    return cmds;
  }

  private comando(): Cmd {
    const t = this.atual!;
    const pos = posDe(t);
    if (t.tipo !== 'palavra') return this.erro(t, `Comando inválido: '${t.texto}'.`);

    switch (t.norm) {
      case 'se': {
        this.avancar();
        const cond = this.expr();
        this.esperarPalavra('entao');
        const entao = this.bloco();
        let senao: Cmd[] | undefined;
        if (this.ehPalavra(this.atual, 'senao')) {
          this.avancar();
          senao = this.bloco();
        }
        this.esperarPalavra('fimse');
        return { k: 'se', cond, entao, senao, pos };
      }
      case 'enquanto': {
        this.avancar();
        const cond = this.expr();
        this.esperarPalavra('faca');
        const corpo = this.bloco();
        this.esperarPalavra('fimenquanto');
        return { k: 'enquanto', cond, corpo, pos };
      }
      case 'para': {
        this.avancar();
        if (!this.ehIdent(this.atual)) this.erro(this.atual, "Esperado o nome da variável contadora depois de 'para'.");
        const v = this.alvo();
        this.esperarPalavra('de');
        const de = this.expr();
        this.esperarPalavra('ate');
        const ate = this.expr();
        let passo: Expr | undefined;
        if (this.ehPalavra(this.atual, 'passo')) {
          this.avancar();
          passo = this.expr();
        }
        this.esperarPalavra('faca');
        const corpo = this.bloco();
        this.esperarPalavra('fimpara');
        return { k: 'para', v, de, ate, passo, corpo, pos };
      }
      case 'repita': {
        this.avancar();
        const corpo = this.bloco();
        const ate = this.esperarPalavra('ate');
        const cond = this.expr();
        return { k: 'repita', corpo, cond, posAte: posDe(ate), pos };
      }
      case 'escolha': {
        this.avancar();
        const e = this.expr();
        const casos: { valores: ValorCaso[]; corpo: Cmd[]; pos: Pos }[] = [];
        let outro: Cmd[] | undefined;
        while (this.ehPalavra(this.atual, 'caso')) {
          const c = this.avancar();
          const valores: ValorCaso[] = [];
          do {
            if (valores.length) this.avancar(); // ,
            const de = this.expr();
            let ate: Expr | undefined;
            if (this.ehTexto(this.atual, '..')) {
              this.avancar();
              ate = this.expr();
            }
            valores.push({ de, ate });
          } while (this.ehTexto(this.atual, ',') && this.naMesmaLinha(this.atual));
          casos.push({ valores, corpo: this.bloco(), pos: posDe(c) });
        }
        if (this.ehPalavra(this.atual, 'outrocaso')) {
          this.avancar();
          outro = this.bloco();
        }
        this.esperarPalavra('fimescolha');
        return { k: 'escolha', e, casos, outro, pos };
      }
      case 'retorne': {
        this.avancar();
        const prox = this.atual;
        const temValor = prox && this.naMesmaLinha(prox) && !this.ehTerminador(prox) && !this.ehTexto(prox, ';');
        return { k: 'retorne', e: temValor ? this.expr() : undefined, pos };
      }
      case 'interrompa':
        this.avancar();
        return { k: 'interrompa', pos };
      case 'limpatela':
        this.avancar();
        if (this.ehTexto(this.atual, '(') && this.naMesmaLinha(this.atual)) {
          this.avancar();
          this.esperarTexto(')');
        }
        return { k: 'limpatela', pos };
    }

    if (ENTRADA.has(t.norm) && t.classe === 'nativa') {
      this.avancar();
      this.esperarTexto('(');
      this.profParenteses++;
      const alvos: Alvo[] = [];
      do {
        if (alvos.length) this.avancar(); // ,
        if (!this.ehIdent(this.atual)) this.erro(this.atual, "O 'leia' precisa de variáveis entre parênteses.");
        alvos.push(this.alvo());
      } while (this.ehTexto(this.atual, ','));
      this.esperarTexto(')');
      this.profParenteses--;
      return { k: 'leia', alvos, pos };
    }

    if (SAIDA.has(t.norm) && t.classe === 'nativa') {
      this.avancar();
      const args: ArgEscreva[] = [];
      if (this.ehTexto(this.atual, '(') && this.naMesmaLinha(this.atual)) {
        this.avancar();
        this.profParenteses++;
        if (!this.ehTexto(this.atual, ')')) {
          do {
            if (args.length) this.avancar(); // ,
            const e = this.expr();
            const arg: ArgEscreva = { e };
            if (this.ehTexto(this.atual, ':')) {
              this.avancar();
              arg.largura = this.expr();
              if (this.ehTexto(this.atual, ':')) {
                this.avancar();
                arg.decimais = this.expr();
              }
            }
            args.push(arg);
          } while (this.ehTexto(this.atual, ','));
        }
        this.esperarTexto(')');
        this.profParenteses--;
      }
      return { k: 'escreva', novaLinha: t.norm === 'escreval', args, pos };
    }

    if (t.norm === 'aleatorio' && t.classe === 'nativa') {
      this.pularLinha(t.inicio.linha);
      return { k: 'naoSuportado', comando: 'aleatorio', pos };
    }

    if (this.ehIdent(t)) {
      const prox = this.prox();
      const proxNaLinha = !!prox && prox.inicio.linha === t.fim.linha;
      const ehAtrib =
        proxNaLinha && (ehAtribuicao(prox) || this.ehTexto(prox, '=') || this.ehTexto(prox, '[') || this.ehTexto(prox, '.'));

      // Palavras de contexto (RF26): só valem nas posições previstas.
      if (t.norm === 'pausa' && !proxNaLinha) {
        this.avancar();
        return { k: 'pausa', pos };
      }
      if (t.norm === 'timer' && proxNaLinha && !ehAtrib && !this.ehTexto(prox, '(')) {
        this.pularLinha(t.inicio.linha);
        return { k: 'naoSuportado', comando: 'timer', pos };
      }

      if (ehAtrib) {
        const alvo = this.alvo();
        const op = this.atual;
        if (!(ehAtribuicao(op) || this.ehTexto(op, '='))) this.erro(op, "Esperado '<-' para atribuir um valor.");
        this.avancar();
        const e = this.expr();
        return { k: 'atrib', alvo, e, pos };
      }

      // Chamada de procedimento (com ou sem parênteses).
      this.avancar();
      let args: Expr[] = [];
      if (this.ehTexto(this.atual, '(') && this.naMesmaLinha(this.atual)) args = this.argumentos();
      else if (this.atual && this.naMesmaLinha(this.atual) && !this.ehTerminador(this.atual) && !this.ehTexto(this.atual, ';')) {
        this.erro(this.atual, `Comando inválido depois de '${t.texto}'. Para atribuir, use '${t.texto} <- valor'.`);
      }
      return { k: 'chamada', nome: t.texto, norm: t.norm, args, pos };
    }

    return this.erro(t, `'${t.texto}' não pode começar um comando aqui.`);
  }

  private argumentos(): Expr[] {
    this.avancar(); // (
    this.profParenteses++;
    const args: Expr[] = [];
    if (!this.ehTexto(this.atual, ')')) {
      do {
        if (args.length) this.avancar(); // ,
        args.push(this.expr());
      } while (this.ehTexto(this.atual, ','));
    }
    this.esperarTexto(')');
    this.profParenteses--;
    return args;
  }

  private alvo(): Alvo {
    const t = this.avancar();
    const acessos: Acesso[] = [];
    for (;;) {
      const a = this.atual;
      if (this.ehTexto(a, '[') && this.naMesmaLinha(a)) {
        this.avancar();
        this.profParenteses++;
        const exprs: Expr[] = [this.expr()];
        while (this.ehTexto(this.atual, ',')) {
          this.avancar();
          exprs.push(this.expr());
        }
        this.esperarTexto(']');
        this.profParenteses--;
        acessos.push({ k: 'indice', exprs, pos: posDe(a!) });
      } else if (this.ehTexto(a, '.') && this.naMesmaLinha(a)) {
        this.avancar();
        const campo = this.atual;
        if (!campo || campo.tipo !== 'palavra') this.erro(campo, "Esperado o nome de um campo depois do '.'.");
        this.avancar();
        acessos.push({ k: 'campo', nome: campo!.texto, norm: campo!.norm, pos: posDe(campo!) });
      } else break;
    }
    return { k: 'alvo', nome: t.texto, norm: t.norm, acessos, pos: posDe(t) };
  }

  // ------------------------------------------------------------ expressões
  expr(): Expr {
    return this.exprOu();
  }

  private binario(a: Expr, opTok: Token, op: OpBinario, b: Expr): Expr {
    return { k: 'bin', op, a, b, pos: a.pos, posOp: posDe(opTok) };
  }

  private continua(t: Token | undefined, ops: (t: Token) => boolean): boolean {
    return !!t && this.naMesmaLinha(t) && ops(t);
  }

  private exprOu(): Expr {
    let a = this.exprE();
    while (this.continua(this.atual, (t) => this.ehPalavra(t, 'ou') || this.ehPalavra(t, 'xou'))) {
      const op = this.avancar();
      a = this.binario(a, op, op.norm as OpBinario, this.exprE());
    }
    return a;
  }

  private exprE(): Expr {
    let a = this.exprNao();
    while (this.continua(this.atual, (t) => this.ehPalavra(t, 'e'))) {
      const op = this.avancar();
      a = this.binario(a, op, 'e', this.exprNao());
    }
    return a;
  }

  private exprNao(): Expr {
    if (this.ehPalavra(this.atual, 'nao')) {
      const t = this.avancar();
      return { k: 'un', op: 'nao', e: this.exprNao(), pos: posDe(t) };
    }
    return this.relacional();
  }

  private relacional(): Expr {
    const a = this.aditiva();
    const t = this.atual;
    if (this.continua(t, (x) => x.tipo === 'operador' && OPS_RELACIONAIS.has(x.texto))) {
      this.avancar();
      const op = (t!.texto === '!=' ? '<>' : t!.texto) as OpBinario;
      return this.binario(a, t!, op, this.aditiva());
    }
    return a;
  }

  private aditiva(): Expr {
    let a = this.multiplicativa();
    while (this.continua(this.atual, (t) => t.tipo === 'operador' && (t.texto === '+' || t.texto === '-'))) {
      const op = this.avancar();
      a = this.binario(a, op, op.texto as OpBinario, this.multiplicativa());
    }
    return a;
  }

  private multiplicativa(): Expr {
    let a = this.unaria();
    for (;;) {
      const t = this.atual;
      const ehOp =
        this.continua(t, (x) => (x.tipo === 'operador' && OPS_MULT.has(x.texto)) || (x.tipo === 'palavra' && (x.norm === 'div' || x.norm === 'mod')));
      if (!ehOp) break;
      this.avancar();
      const op = (t!.tipo === 'palavra' ? t!.norm : t!.texto) as OpBinario;
      a = this.binario(a, t!, op, this.unaria());
    }
    return a;
  }

  /** unaria = [ "-" | "+" ] potencia  (−2 ^ 2 = −(2 ^ 2)) */
  private unaria(): Expr {
    const t = this.atual;
    if (t && t.tipo === 'operador' && (t.texto === '-' || t.texto === '+')) {
      this.avancar();
      return { k: 'un', op: t.texto as '-' | '+', e: this.unaria(), pos: posDe(t) };
    }
    return this.potencia();
  }

  /** potencia = primaria [ "^" unaria ]  (associativa à direita) */
  private potencia(): Expr {
    const base = this.primaria();
    const t = this.atual;
    if (this.continua(t, (x) => x.tipo === 'operador' && x.texto === '^')) {
      this.avancar();
      return this.binario(base, t!, '^', this.unaria());
    }
    return base;
  }

  private primaria(): Expr {
    const t = this.atual;
    if (!t) return this.erro(t, 'A expressão terminou antes do esperado.');
    const pos = posDe(t);
    switch (t.tipo) {
      case 'numero': {
        this.avancar();
        const inteiro = !/[.,]/.test(t.texto);
        return { k: 'num', valor: Number(t.texto.replace(',', '.')), inteiro, pos };
      }
      case 'texto':
      case 'caractere': {
        this.avancar();
        let v = t.texto.slice(1);
        if (!t.naoFechado) v = v.slice(0, -1);
        return { k: 'texto', valor: v, pos };
      }
      case 'pontuacao':
        if (t.texto === '(') {
          this.avancar();
          this.profParenteses++;
          const e = this.expr();
          this.esperarTexto(')');
          this.profParenteses--;
          return e;
        }
        break;
      case 'palavra':
        if (t.classe === 'booleano') {
          this.avancar();
          return { k: 'logico', valor: t.norm === 'verdadeiro', pos };
        }
        if (t.classe === 'ident' || t.classe === 'nativa') {
          const prox = this.prox();
          if (this.ehTexto(prox, '(') && prox!.inicio.linha === t.fim.linha) {
            this.avancar();
            const args = this.argumentos();
            return { k: 'chamada', nome: t.texto, norm: t.norm, args, pos };
          }
          const a = this.alvo();
          return { ...a, pos };
        }
        break;
    }
    return this.erro(t, `Expressão inválida: '${t.texto}' não era esperado aqui.`);
  }
}
