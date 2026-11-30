/** RF08 — Diagnósticos estruturais com debounce de 300 ms. */
import * as vscode from 'vscode';
import { ID_LINGUAGEM, analiseDe, compilacaoDe, esquecerDocumento, lerConfiguracao } from '../config';
import { Problema } from '../language/parser';
import { intervalo } from './util';

const SEVERIDADE: Record<Problema['severidade'], vscode.DiagnosticSeverity> = {
  erro: vscode.DiagnosticSeverity.Error,
  aviso: vscode.DiagnosticSeverity.Warning,
  info: vscode.DiagnosticSeverity.Information,
};

export const FONTE = 'pseudocódigo';

export function paraDiagnostico(p: Problema): vscode.Diagnostic {
  const d = new vscode.Diagnostic(intervalo(p.inicio, p.fim), p.mensagem, SEVERIDADE[p.severidade]);
  d.code = p.codigo;
  d.source = FONTE;
  if (p.codigo === 'PSC006') d.tags = [vscode.DiagnosticTag.Unnecessary];
  return d;
}

/**
 * Problemas estruturais (PSC001–PSC010) e, quando a estrutura está correta,
 * os do analisador completo (PSC011–PSC017). Com erro de estrutura, o
 * analisador completo não roda, para não gerar erros em cascata.
 */
export function problemasDoDocumento(doc: vscode.TextDocument): Problema[] {
  const estruturais = analiseDe(doc).problemas;
  if (estruturais.some((p) => p.severidade === 'erro')) return estruturais;
  return [...estruturais, ...compilacaoDe(doc).problemas];
}

export class GerenciadorDiagnosticos implements vscode.Disposable {
  private readonly colecao = vscode.languages.createDiagnosticCollection(ID_LINGUAGEM);
  private readonly temporizadores = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly inscricoes: vscode.Disposable[] = [];

  constructor() {
    this.inscricoes.push(
      this.colecao,
      vscode.workspace.onDidOpenTextDocument((d) => this.atualizar(d)),
      vscode.workspace.onDidChangeTextDocument((e) => this.agendar(e.document)),
      vscode.workspace.onDidCloseTextDocument((d) => {
        this.colecao.delete(d.uri);
        esquecerDocumento(d);
      }),
    );
    vscode.workspace.textDocuments.forEach((d) => this.atualizar(d));
  }

  atualizarTodos(): void {
    vscode.workspace.textDocuments.forEach((d) => this.atualizar(d));
  }

  private agendar(doc: vscode.TextDocument): void {
    if (doc.languageId !== ID_LINGUAGEM) return;
    const chave = doc.uri.toString();
    clearTimeout(this.temporizadores.get(chave));
    this.temporizadores.set(
      chave,
      setTimeout(() => {
        this.temporizadores.delete(chave);
        this.atualizar(doc);
      }, 300),
    );
  }

  atualizar(doc: vscode.TextDocument): void {
    if (doc.languageId !== ID_LINGUAGEM) {
      this.colecao.delete(doc.uri);
      return;
    }
    if (!lerConfiguracao(doc.uri).diagnosticosHabilitados) {
      this.colecao.delete(doc.uri);
      return;
    }
    this.colecao.set(doc.uri, problemasDoDocumento(doc).map(paraDiagnostico));
  }

  dispose(): void {
    this.temporizadores.forEach((t) => clearTimeout(t));
    this.inscricoes.forEach((d) => d.dispose());
  }
}
