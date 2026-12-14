/**
 * Ponto de entrada da extensão Pseudocódigo PT-BR.
 * Funciona no VS Code desktop e na web (vscode.dev): não usa APIs do Node.
 */
import * as vscode from 'vscode';
import { envolverCom, formatar, inserirEstrutura, novoAlgoritmo } from './commands/comandos';
import { SELETOR, limparCache } from './config';
import { abrirSite } from './commands/site';
import { ControladorTesteDeMesa } from './depuracao/painelTesteDeMesa';
import { ControladorExecucao } from './execucao/controlador';
import { ProvedorCorrecoes } from './providers/codeActions';
import { ProvedorAutocompletar } from './providers/completion';
import { GerenciadorDiagnosticos } from './providers/diagnostics';
import { ProvedorDobra } from './providers/folding';
import { ProvedorFormatacao } from './providers/formatter';
import { ProvedorDestaque } from './providers/highlight';
import { ProvedorHover } from './providers/hover';
import { ProvedorSimbolos } from './providers/symbols';

export function activate(context: vscode.ExtensionContext): void {
  const diagnosticos = new GerenciadorDiagnosticos();
  const formatacao = new ProvedorFormatacao();
  const execucao = new ControladorExecucao();
  const testeDeMesa = new ControladorTesteDeMesa();

  context.subscriptions.push(
    diagnosticos,
    execucao,
    testeDeMesa,
    vscode.languages.registerFoldingRangeProvider(SELETOR, new ProvedorDobra()),
    vscode.languages.registerDocumentHighlightProvider(SELETOR, new ProvedorDestaque()),
    vscode.languages.registerDocumentSymbolProvider(SELETOR, new ProvedorSimbolos(), { label: 'Pseudocódigo' }),
    vscode.languages.registerDocumentFormattingEditProvider(SELETOR, formatacao),
    vscode.languages.registerDocumentRangeFormattingEditProvider(SELETOR, formatacao),
    vscode.languages.registerHoverProvider(SELETOR, new ProvedorHover()),
    vscode.languages.registerCompletionItemProvider(SELETOR, new ProvedorAutocompletar()),
    vscode.languages.registerCodeActionsProvider(SELETOR, new ProvedorCorrecoes(), {
      providedCodeActionKinds: ProvedorCorrecoes.tipos,
    }),

    vscode.commands.registerCommand('pseudocodigo.novoAlgoritmo', novoAlgoritmo),
    vscode.commands.registerCommand('pseudocodigo.inserirEstrutura', inserirEstrutura),
    vscode.commands.registerCommand('pseudocodigo.envolverCom', envolverCom),
    vscode.commands.registerCommand('pseudocodigo.formatar', formatar),
    vscode.commands.registerCommand('pseudocodigo.executar', (uri?: vscode.Uri) => execucao.executar(uri)),
    vscode.commands.registerCommand('pseudocodigo.parar', () => execucao.parar()),
    vscode.commands.registerCommand('pseudocodigo.testeDeMesa', (uri?: vscode.Uri) => testeDeMesa.gerar(uri)),
    vscode.commands.registerCommand('pseudocodigo.abrirSite', abrirSite),

    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('pseudocodigo')) {
        limparCache();
        diagnosticos.atualizarTodos();
      }
    }),
  );
}

export function deactivate(): void {
  limparCache();
}
