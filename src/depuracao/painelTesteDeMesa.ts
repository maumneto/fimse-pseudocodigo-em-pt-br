/**
 * Comando "FimSe: Gerar teste de mesa": pede as entradas do `leia` em caixas de
 * texto (as da última vez já vêm preenchidas), gera a tabela e a mostra num
 * painel ao lado do editor. Clicar numa linha leva ao comando no código.
 */
import * as vscode from 'vscode';
import { compilacaoDe, lerConfiguracao } from '../config';
import { documentoAlvo, irParaLinha, mostrarImpedimentos } from '../execucao/documento';
import { htmlTesteDeMesa } from './htmlTesteDeMesa';
import {
  ResultadoTeste,
  TesteCancelado,
  gerarTesteDeMesa,
  mensagemSemSuporte,
  paraCsv,
  paraMarkdown,
  validarEntrada,
  verificarSuporte,
} from './testeDeMesa';

export const ID_PAINEL = 'pseudocodigo.testeDeMesa';

interface Mensagem {
  tipo: 'linha' | 'markdown' | 'csv' | 'refazer';
  linha?: number;
  repetir?: boolean;
}

export class ControladorTesteDeMesa implements vscode.Disposable {
  private painel?: vscode.WebviewPanel;
  private uri?: vscode.Uri;
  private resultado?: ResultadoTeste;
  /** Entradas da última vez, por documento: vêm preenchidas na próxima. */
  private readonly ultimasEntradas = new Map<string, string[]>();
  private readonly destaque = vscode.window.createTextEditorDecorationType({
    isWholeLine: true,
    backgroundColor: new vscode.ThemeColor('editor.rangeHighlightBackground'),
  });

  async gerar(alvo?: vscode.Uri): Promise<void> {
    const doc = await documentoAlvo(alvo);
    if (!doc) {
      void vscode.window.showWarningMessage('Abra um arquivo de pseudocódigo (.alg) para gerar o teste de mesa.');
      return;
    }
    const comp = compilacaoDe(doc);
    if (comp.impedimentos.length) {
      mostrarImpedimentos(comp.impedimentos);
      return;
    }
    const motivos = verificarSuporte(comp.programa);
    if (motivos.length) {
      void vscode.window.showWarningMessage(mensagemSemSuporte(motivos));
      return;
    }

    const decimal = lerConfiguracao(doc.uri).decimal;
    const chave = doc.uri.toString();
    const anteriores = this.ultimasEntradas.get(chave) ?? [];
    let resultado: ResultadoTeste;
    try {
      resultado = await gerarTesteDeMesa(comp.programa, doc.getText(), {
        decimal,
        limiteLinhas: vscode.workspace.getConfiguration('pseudocodigo.testeDeMesa', doc.uri).get<number>('limiteLinhas', 500),
        obterEntrada: (p) =>
          vscode.window.showInputBox({
            title: `Teste de mesa — entrada ${p.indice + 1}`,
            prompt: `Valor para leia(${p.nome}) na linha ${p.linha + 1} (${p.tipo}). Esc cancela o teste.`,
            value: anteriores[p.indice] ?? '',
            ignoreFocusOut: true,
            validateInput: (t) => validarEntrada(t, p.tipo, decimal),
          }),
      });
    } catch (e) {
      if (e instanceof TesteCancelado) {
        void vscode.window.showInformationMessage('Teste de mesa cancelado.');
        return;
      }
      throw e;
    }

    this.ultimasEntradas.set(chave, resultado.entradas);
    this.mostrar(doc.uri, resultado);
  }

  private mostrar(uri: vscode.Uri, r: ResultadoTeste): void {
    this.uri = uri;
    this.resultado = r;
    const titulo = `Teste de mesa: ${r.nome}`;
    if (!this.painel) {
      this.painel = vscode.window.createWebviewPanel(ID_PAINEL, titulo, { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true }, {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [],
      });
      this.painel.onDidDispose(() => {
        this.painel = undefined;
        this.limparDestaque();
      });
      this.painel.webview.onDidReceiveMessage((m: Mensagem) => this.receber(m));
    }
    this.painel.title = titulo;
    this.painel.webview.html = htmlTesteDeMesa(r, gerarNonce(), this.painel.webview.cspSource);
    this.painel.reveal(vscode.ViewColumn.Beside, true);
  }

  private async receber(m: Mensagem): Promise<void> {
    const r = this.resultado;
    if (!r || !this.uri) return;
    switch (m.tipo) {
      case 'linha': {
        const linha = m.linha ?? 0;
        const editor = vscode.window.visibleTextEditors.find((e) => e.document.uri.toString() === this.uri!.toString());
        await irParaLinha(this.uri, linha, editor?.viewColumn ?? vscode.ViewColumn.One);
        this.destacar(linha);
        break;
      }
      case 'markdown':
        await vscode.env.clipboard.writeText(paraMarkdown(r, !!m.repetir));
        void vscode.window.showInformationMessage('Tabela copiada em Markdown.');
        break;
      case 'csv':
        await vscode.env.clipboard.writeText(paraCsv(r, !!m.repetir));
        void vscode.window.showInformationMessage('Tabela copiada em CSV (separada por ponto e vírgula).');
        break;
      case 'refazer':
        await this.gerar(this.uri);
        break;
    }
  }

  private destacar(linha: number): void {
    for (const ed of vscode.window.visibleTextEditors) {
      if (ed.document.uri.toString() === this.uri?.toString()) ed.setDecorations(this.destaque, [new vscode.Range(linha, 0, linha, 0)]);
    }
  }

  private limparDestaque(): void {
    for (const ed of vscode.window.visibleTextEditors) ed.setDecorations(this.destaque, []);
  }

  dispose(): void {
    this.painel?.dispose();
    this.destaque.dispose();
  }
}

function gerarNonce(): string {
  const letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < 32; i++) s += letras.charAt(Math.floor(Math.random() * letras.length));
  return s;
}
