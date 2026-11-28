/** RF07 — Destaque de pares de blocos (se ↔ entao ↔ senao ↔ fimse) e de ocorrências de variáveis. */
import * as vscode from 'vscode';
import { analiseDe } from '../config';
import { ehAtribuicao } from '../language/lexer';
import { tokenNaPosicao } from '../language/parser';
import { intervaloDe } from './util';

export class ProvedorDestaque implements vscode.DocumentHighlightProvider {
  provideDocumentHighlights(doc: vscode.TextDocument, pos: vscode.Position): vscode.DocumentHighlight[] | undefined {
    const a = analiseDe(doc);
    const t = tokenNaPosicao(a, pos.line, pos.character);
    if (!t || t.tipo !== 'palavra') return undefined;

    const bloco = a.donoDoToken.get(t);
    if (bloco) {
      return bloco.partes.map((p) => new vscode.DocumentHighlight(intervaloDe(p), vscode.DocumentHighlightKind.Text));
    }

    const simbolo = a.referencias.get(t);
    if (simbolo) {
      const todos = [simbolo.token, ...simbolo.usos];
      return todos.map((u) => {
        const idx = a.tokens.indexOf(u);
        const escrita = u === simbolo.token || ehAtribuicao(a.tokens[idx + 1]) || a.tokens[idx - 2]?.norm === 'leia';
        return new vscode.DocumentHighlight(
          intervaloDe(u),
          escrita ? vscode.DocumentHighlightKind.Write : vscode.DocumentHighlightKind.Read,
        );
      });
    }

    // Identificador não declarado: destaca ocorrências com o mesmo nome.
    if (t.classe === 'ident') {
      return a.tokens
        .filter((x) => x.tipo === 'palavra' && x.norm === t.norm)
        .map((x) => new vscode.DocumentHighlight(intervaloDe(x), vscode.DocumentHighlightKind.Text));
    }
    return undefined;
  }
}
