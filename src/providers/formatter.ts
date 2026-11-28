/** RF10 — Formatação de documento e de trecho. */
import * as vscode from 'vscode';
import { analiseDe, lerConfiguracao } from '../config';
import { OpcoesFormatacao, formatarAnalise } from '../language/formatter';

function linhasFormatadas(doc: vscode.TextDocument, opcoes: vscode.FormattingOptions): string[] {
  const estilo = lerConfiguracao(doc.uri).estilo;
  const op: OpcoesFormatacao = { ...estilo, tamanhoTab: opcoes.tabSize, usarEspacos: opcoes.insertSpaces };
  return formatarAnalise(analiseDe(doc), op);
}

function edicoes(doc: vscode.TextDocument, novas: string[], de: number, ate: number): vscode.TextEdit[] {
  const res: vscode.TextEdit[] = [];
  for (let l = de; l <= ate && l < doc.lineCount; l++) {
    const atual = doc.lineAt(l);
    if (novas[l] !== undefined && novas[l] !== atual.text) {
      res.push(vscode.TextEdit.replace(atual.range, novas[l]));
    }
  }
  return res;
}

export class ProvedorFormatacao
  implements vscode.DocumentFormattingEditProvider, vscode.DocumentRangeFormattingEditProvider
{
  provideDocumentFormattingEdits(doc: vscode.TextDocument, opcoes: vscode.FormattingOptions): vscode.TextEdit[] {
    return edicoes(doc, linhasFormatadas(doc, opcoes), 0, doc.lineCount - 1);
  }

  provideDocumentRangeFormattingEdits(
    doc: vscode.TextDocument,
    faixa: vscode.Range,
    opcoes: vscode.FormattingOptions,
  ): vscode.TextEdit[] {
    return edicoes(doc, linhasFormatadas(doc, opcoes), faixa.start.line, faixa.end.line);
  }
}
