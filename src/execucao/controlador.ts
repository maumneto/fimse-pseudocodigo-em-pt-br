/**
 * Controlador de execução (RF17, RF18, RF21, RF22): liga o interpretador ao
 * terminal, consome os passos em fatias de tempo (o editor não trava),
 * trata leia/escreva e mostra erros de execução no terminal e no editor.
 */
import * as vscode from 'vscode';
import { ID_LINGUAGEM, compilacaoDe, lerConfiguracao, lerConfiguracaoExecucao } from '../config';
import { Programa } from '../runtime/ast';
import { ErroExecucao } from '../runtime/erros';
import { Execucao, Interpretador } from '../runtime/interpretador';
import { COR, TerminalExecucao } from './terminal';

const FATIA_MS = 15;
const CONTEXTO = 'pseudocodigo.executando';

interface ExecucaoAtiva {
  gen: Execucao;
  interp: Interpretador;
  uri: vscode.Uri;
  nome: string;
  inicio: number;
  terminada: boolean;
}

export class ControladorExecucao implements vscode.Disposable {
  private terminal?: vscode.Terminal;
  private pty?: TerminalExecucao;
  private exec?: ExecucaoAtiva;
  /** Documento da última execução (para os links "linha N" do terminal). */
  private uriUltima?: vscode.Uri;
  private readonly diagnosticos = vscode.languages.createDiagnosticCollection('pseudocodigo-execucao');
  private readonly decoracaoErro = vscode.window.createTextEditorDecorationType({
    isWholeLine: true,
    backgroundColor: new vscode.ThemeColor('inputValidation.errorBackground'),
    overviewRulerColor: new vscode.ThemeColor('editorError.foreground'),
    overviewRulerLane: vscode.OverviewRulerLane.Full,
  });
  private linhaDecorada?: { uri: string; linha: number };
  private readonly inscricoes: vscode.Disposable[] = [];

  constructor() {
    this.inscricoes.push(
      this.diagnosticos,
      this.decoracaoErro,
      vscode.workspace.onDidChangeTextDocument((e) => {
        if (this.linhaDecorada && e.document.uri.toString() === this.linhaDecorada.uri && e.contentChanges.length) {
          this.limparDecoracao();
        }
      }),
      vscode.window.onDidChangeVisibleTextEditors(() => this.reaplicarDecoracao()),
      vscode.window.registerTerminalLinkProvider({
        provideTerminalLinks: (ctx) => this.links(ctx),
        handleTerminalLink: (link: vscode.TerminalLink & { linha?: number }) => this.abrirLinha(link.linha ?? 0),
      }),
    );
  }

  get executando(): boolean {
    return !!this.exec && !this.exec.terminada;
  }

  // ------------------------------------------------------------ executar
  async executar(uri?: vscode.Uri): Promise<void> {
    const doc = await this.documentoAlvo(uri);
    if (!doc) {
      void vscode.window.showWarningMessage('Abra um arquivo de pseudocódigo (.alg) para executar.');
      return;
    }

    if (this.executando) {
      const escolha = await vscode.window.showWarningMessage(
        'Já há um algoritmo em execução. Deseja pará-lo e executar de novo?',
        'Parar e executar',
      );
      if (escolha !== 'Parar e executar') return;
      this.parar();
    }

    const cfgExec = lerConfiguracaoExecucao(doc.uri);
    if (cfgExec.salvarAntes && doc.isDirty && !doc.isUntitled) await doc.save();

    const comp = compilacaoDe(doc);
    if (comp.impedimentos.length) {
      this.mostrarImpedimentos(comp.impedimentos);
      return;
    }

    this.diagnosticos.clear();
    this.limparDecoracao();
    this.iniciar(doc, comp.programa);
  }

  private async documentoAlvo(uri?: vscode.Uri): Promise<vscode.TextDocument | undefined> {
    if (uri instanceof vscode.Uri) {
      const aberto = vscode.workspace.textDocuments.find((d) => d.uri.toString() === uri.toString());
      return aberto ?? (await vscode.workspace.openTextDocument(uri));
    }
    const ed = vscode.window.activeTextEditor;
    if (ed?.document.languageId === ID_LINGUAGEM) return ed.document;
    return vscode.window.visibleTextEditors.find((e) => e.document.languageId === ID_LINGUAGEM)?.document;
  }

  private mostrarImpedimentos(impedimentos: { mensagem: string; inicio: { linha: number } }[]): void {
    const primeiro = impedimentos[0];
    const qtd = impedimentos.length;
    const msg =
      `O algoritmo tem ${qtd} erro(s). Corrija antes de executar.` +
      ` Linha ${primeiro.inicio.linha + 1}: ${primeiro.mensagem}`;
    void vscode.window.showErrorMessage(msg, 'Ver problemas').then((r) => {
      if (r) void vscode.commands.executeCommand('workbench.actions.view.problems');
    });
  }

  private garantirTerminal(nome: string): TerminalExecucao {
    const titulo = `FimSe: ${nome}`;
    if (this.terminal && this.pty && this.terminal.name === titulo && this.terminal.exitStatus === undefined) {
      return this.pty;
    }
    this.terminal?.dispose();
    const pty = new TerminalExecucao();
    pty.aoInterromper = () => this.parar();
    pty.aoFechar = () => {
      if (this.pty === pty) {
        if (this.executando) this.parar(false);
        this.terminal = undefined;
        this.pty = undefined;
      }
    };
    this.pty = pty;
    this.terminal = vscode.window.createTerminal({ name: titulo, pty, iconPath: new vscode.ThemeIcon('play') });
    return pty;
  }

  private iniciar(doc: vscode.TextDocument, programa: Programa): void {
    const cfg = lerConfiguracao(doc.uri);
    const cfgExec = lerConfiguracaoExecucao(doc.uri);
    const pty = this.garantirTerminal(programa.nome);
    this.terminal!.show(true);
    if (cfgExec.limparTerminal) pty.limpar();
    else pty.novaLinhaSeNecessario();
    pty.escrever(COR.apagado(`▶ Executando "${programa.nome}"…`) + '\n');

    const interp = new Interpretador(programa, {
      limitePassos: cfgExec.limitePassos,
      limiteRecursao: cfgExec.limiteRecursao,
      entradaInvalida: cfgExec.entradaInvalida,
      decimal: cfg.decimal,
    });
    this.exec = { gen: interp.executar(), interp, uri: doc.uri, nome: programa.nome, inicio: Date.now(), terminada: false };
    this.uriUltima = doc.uri;
    void vscode.commands.executeCommand('setContext', CONTEXTO, true);
    this.avancar();
  }

  /** Consome passos do interpretador por até ~15 ms e devolve o controle ao VS Code (RNF12). */
  private avancar(resposta?: string): void {
    const e = this.exec;
    const pty = this.pty;
    if (!e || e.terminada || !pty) return;
    const t0 = Date.now();
    let saida = '';
    let passos = 0;
    const descarregar = () => {
      pty.escrever(saida);
      saida = '';
    };
    try {
      for (;;) {
        const r = e.gen.next(resposta);
        resposta = undefined;
        if (r.done) {
          descarregar();
          this.finalizar('fim');
          return;
        }
        const ev = r.value;
        switch (ev.tipo) {
          case 'passo':
            if ((++passos & 255) === 0 && Date.now() - t0 > FATIA_MS) {
              descarregar();
              setTimeout(() => this.avancar(), 0);
              return;
            }
            break;
          case 'escreva':
            saida += ev.texto;
            if (saida.length > 65536) descarregar();
            break;
          case 'leia':
            descarregar();
            this.terminal?.show(false);
            pty.lerLinha((linha) => this.avancar(linha));
            return;
          case 'limpatela':
            saida = '';
            pty.limpar();
            break;
          case 'pausa':
            descarregar();
            pty.novaLinhaSeNecessario();
            pty.escrever(COR.amarelo('⏸ Pausado — pressione Enter para continuar'));
            this.terminal?.show(false);
            pty.lerLinha(() => this.avancar());
            return;
          case 'aviso':
            descarregar();
            pty.novaLinhaSeNecessario();
            pty.escrever(COR.amarelo(`⚠ Linha ${ev.linha + 1}: ${ev.texto}`) + '\n');
            break;
        }
      }
    } catch (err) {
      descarregar();
      if (err instanceof ErroExecucao) this.mostrarErro(err, err.linha ?? e.interp.linhaAtual);
      else this.erroInterno(err, e.interp.linhaAtual);
      this.finalizar('erro');
    }
  }

  private finalizar(motivo: 'fim' | 'erro' | 'usuario'): void {
    const e = this.exec;
    if (!e || e.terminada) return;
    e.terminada = true;
    void vscode.commands.executeCommand('setContext', CONTEXTO, false);
    const pty = this.pty;
    if (!pty) return;
    pty.cancelarLeitura();
    pty.novaLinhaSeNecessario();
    const segundos = ((Date.now() - e.inicio) / 1000).toFixed(2).replace('.', ',');
    if (motivo === 'fim') pty.escrever(COR.apagado(`■ Fim da execução — ${segundos} s`) + '\n');
    else if (motivo === 'erro') pty.escrever(COR.vermelho('■ Execução interrompida por erro') + '\n');
    else pty.escrever(COR.amarelo('■ Execução interrompida pelo usuário') + '\n');
  }

  // ------------------------------------------------------------ parar
  parar(avisar = true): void {
    const e = this.exec;
    if (!e || e.terminada) return;
    try {
      e.gen.return(undefined);
    } catch {
      // gerador já terminado
    }
    if (avisar) this.finalizar('usuario');
    else {
      e.terminada = true;
      void vscode.commands.executeCommand('setContext', CONTEXTO, false);
    }
  }

  // ------------------------------------------------------------ erros
  private mostrarErro(err: ErroExecucao, linha: number): void {
    const pty = this.pty!;
    pty.novaLinhaSeNecessario();
    pty.escrever(COR.vermelho(`Erro na linha ${linha + 1}: ${err.message}`) + '\n');
    const uri = this.exec!.uri;
    const doc = vscode.workspace.textDocuments.find((d) => d.uri.toString() === uri.toString());
    const fimLinha = doc && linha < doc.lineCount ? doc.lineAt(linha).text.length : 0;
    const d = new vscode.Diagnostic(new vscode.Range(linha, 0, linha, fimLinha), err.message, vscode.DiagnosticSeverity.Error);
    d.source = 'execução';
    d.code = err.codigo;
    this.diagnosticos.set(uri, [d]);
    this.linhaDecorada = { uri: uri.toString(), linha };
    this.reaplicarDecoracao();
  }

  private erroInterno(err: unknown, linha: number): void {
    const pty = this.pty!;
    pty.novaLinhaSeNecessario();
    const detalhe = err instanceof Error ? err.message : String(err);
    pty.escrever(COR.vermelho(`Erro interno do FimSe na linha ${linha + 1}. Por favor, relate o problema. (${detalhe})`) + '\n');
    console.error('[FimSe] erro interno do interpretador', err);
  }

  private reaplicarDecoracao(): void {
    for (const ed of vscode.window.visibleTextEditors) {
      if (this.linhaDecorada && ed.document.uri.toString() === this.linhaDecorada.uri) {
        const l = this.linhaDecorada.linha;
        ed.setDecorations(this.decoracaoErro, l < ed.document.lineCount ? [new vscode.Range(l, 0, l, 0)] : []);
      }
    }
  }

  private limparDecoracao(): void {
    this.linhaDecorada = undefined;
    for (const ed of vscode.window.visibleTextEditors) ed.setDecorations(this.decoracaoErro, []);
  }

  // ------------------------------------------------------------ links "linha N"
  private links(ctx: vscode.TerminalLinkContext): (vscode.TerminalLink & { linha: number })[] {
    if (!this.terminal || ctx.terminal !== this.terminal) return [];
    const res: (vscode.TerminalLink & { linha: number })[] = [];
    const re = /linha (\d+)/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(ctx.line))) {
      res.push({ startIndex: m.index, length: m[0].length, tooltip: 'Ir para a linha no editor', linha: Number(m[1]) - 1 });
    }
    return res;
  }

  private async abrirLinha(linha: number): Promise<void> {
    if (!this.uriUltima) return;
    const doc = await vscode.workspace.openTextDocument(this.uriUltima);
    const l = Math.min(Math.max(0, linha), doc.lineCount - 1);
    const pos = new vscode.Position(l, doc.lineAt(l).firstNonWhitespaceCharacterIndex);
    await vscode.window.showTextDocument(doc, { selection: new vscode.Range(pos, pos) });
  }

  dispose(): void {
    this.parar(false);
    this.inscricoes.forEach((d) => d.dispose());
    this.terminal?.dispose();
    this.pty?.dispose();
  }
}
