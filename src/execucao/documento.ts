/**
 * Funções compartilhadas pelos comandos que rodam o algoritmo
 * (▶ Executar e Teste de mesa).
 */
import * as vscode from 'vscode';
import { ID_LINGUAGEM } from '../config';

/** Documento a executar: o do URI recebido (menu/botão) ou o editor de pseudocódigo ativo/visível. */
export async function documentoAlvo(uri?: vscode.Uri): Promise<vscode.TextDocument | undefined> {
  if (uri instanceof vscode.Uri) {
    const aberto = vscode.workspace.textDocuments.find((d) => d.uri.toString() === uri.toString());
    return aberto ?? (await vscode.workspace.openTextDocument(uri));
  }
  const ed = vscode.window.activeTextEditor;
  if (ed?.document.languageId === ID_LINGUAGEM) return ed.document;
  return vscode.window.visibleTextEditors.find((e) => e.document.languageId === ID_LINGUAGEM)?.document;
}

/** Avisa que há erros que impedem a execução, com o botão para abrir o painel Problemas. */
export function mostrarImpedimentos(impedimentos: { mensagem: string; inicio: { linha: number } }[]): void {
  const primeiro = impedimentos[0];
  const qtd = impedimentos.length;
  const msg =
    `O algoritmo tem ${qtd} erro(s). Corrija antes de executar.` +
    ` Linha ${primeiro.inicio.linha + 1}: ${primeiro.mensagem}`;
  void vscode.window.showErrorMessage(msg, 'Ver problemas').then((r) => {
    if (r) void vscode.commands.executeCommand('workbench.actions.view.problems');
  });
}

/** Abre o documento com o cursor no início (sem recuo) da linha indicada (base 0). */
export async function irParaLinha(uri: vscode.Uri, linha: number, coluna?: vscode.ViewColumn): Promise<void> {
  const doc = await vscode.workspace.openTextDocument(uri);
  const l = Math.min(Math.max(0, linha), doc.lineCount - 1);
  const pos = new vscode.Position(l, doc.lineAt(l).firstNonWhitespaceCharacterIndex);
  await vscode.window.showTextDocument(doc, { selection: new vscode.Range(pos, pos), viewColumn: coluna });
}
