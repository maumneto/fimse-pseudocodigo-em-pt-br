/** RF18 — Terminal de execução (Pseudoterminal: funciona também no vscode.dev). */
import * as vscode from 'vscode';
import { EditorDeLinha } from './editorDeLinha';

export const COR = {
  apagado: (s: string) => `\x1b[2m${s}\x1b[0m`,
  vermelho: (s: string) => `\x1b[31m${s}\x1b[0m`,
  amarelo: (s: string) => `\x1b[33m${s}\x1b[0m`,
  verde: (s: string) => `\x1b[32m${s}\x1b[0m`,
};

export class TerminalExecucao implements vscode.Pseudoterminal {
  private readonly escrita = new vscode.EventEmitter<string>();
  private readonly fechamento = new vscode.EventEmitter<void>();
  readonly onDidWrite = this.escrita.event;
  readonly onDidClose = this.fechamento.event;

  private aberto = false;
  private bufferInicial = '';
  private readonly editor = new EditorDeLinha();
  private aguardando?: (linha: string) => void;
  private pendente = '';
  /** A última coisa escrita terminou em quebra de linha (ou nada foi escrito). */
  private noInicioDaLinha = true;

  /** Chamado com Ctrl+C. */
  aoInterromper?: () => void;
  /** Chamado quando o usuário fecha o terminal. */
  aoFechar?: () => void;

  open(): void {
    this.aberto = true;
    if (this.bufferInicial) {
      this.escrita.fire(this.bufferInicial);
      this.bufferInicial = '';
    }
  }

  close(): void {
    this.aberto = false;
    this.aoFechar?.();
  }

  handleInput(dados: string): void {
    if (!this.aguardando) {
      if (dados.includes('\x03')) this.aoInterromper?.();
      return; // fora de um leia, o que se digita é ignorado
    }
    this.processar(dados);
  }

  private processar(dados: string): void {
    const r = this.editor.processar(dados);
    if (r.eco) this.escreverBruto(r.eco);
    if (r.interromper) {
      this.aguardando = undefined;
      this.aoInterromper?.();
      return;
    }
    if (r.linha !== undefined) {
      this.pendente = r.resto;
      const cb = this.aguardando!;
      this.aguardando = undefined;
      cb(r.linha);
    }
  }

  /** Espera o aluno digitar uma linha e apertar Enter. */
  lerLinha(cb: (linha: string) => void): void {
    this.editor.reiniciar();
    this.aguardando = cb;
    if (this.pendente) {
      const p = this.pendente;
      this.pendente = '';
      this.processar(p);
    }
  }

  get lendo(): boolean {
    return !!this.aguardando;
  }

  cancelarLeitura(): void {
    this.aguardando = undefined;
    this.pendente = '';
    this.editor.reiniciar();
  }

  /** Escreve texto do algoritmo (\n vira \r\n). */
  escrever(texto: string): void {
    if (!texto) return;
    this.escreverBruto(texto.replace(/\r?\n/g, '\r\n'));
  }

  /** Começa uma nova linha, se a saída anterior não terminou com quebra. */
  novaLinhaSeNecessario(): void {
    if (!this.noInicioDaLinha) this.escreverBruto('\r\n');
  }

  limpar(): void {
    this.escreverBruto('\x1b[2J\x1b[3J\x1b[H');
    this.noInicioDaLinha = true;
  }

  private escreverBruto(s: string): void {
    if (!s) return;
    this.noInicioDaLinha = s.endsWith('\n') || s.endsWith('\x1b[H');
    if (this.aberto) this.escrita.fire(s);
    else this.bufferInicial += s;
  }

  dispose(): void {
    this.escrita.dispose();
    this.fechamento.dispose();
  }
}
