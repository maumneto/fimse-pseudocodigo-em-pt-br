/** RF08 — Correções rápidas (quick fixes) para PSC001, PSC003, PSC004, PSC005, PSC008 e PSC009. */
import * as vscode from 'vscode';
import { analiseDe, lerConfiguracao, unidadeDeRecuo } from '../config';
import { escreverPalavra } from '../language/keywords';
import { InfoEscopo, Problema } from '../language/parser';
import { FONTE } from './diagnostics';
import { intervalo } from './util';

const TIPOS_SUGERIDOS = ['inteiro', 'real', 'caractere', 'logico'];

export class ProvedorCorrecoes implements vscode.CodeActionProvider {
  static readonly tipos = [vscode.CodeActionKind.QuickFix];

  provideCodeActions(
    doc: vscode.TextDocument,
    _range: vscode.Range,
    contexto: vscode.CodeActionContext,
  ): vscode.CodeAction[] {
    const nossos = contexto.diagnostics.filter((d) => d.source === FONTE);
    if (!nossos.length) return [];
    const a = analiseDe(doc);
    const acoes: vscode.CodeAction[] = [];

    for (const d of nossos) {
      const p = a.problemas.find(
        (x) => x.codigo === d.code && intervalo(x.inicio, x.fim).isEqual(d.range),
      );
      if (!p?.correcao) continue;
      acoes.push(...this.criar(doc, p, d));
    }
    return acoes;
  }

  private criar(doc: vscode.TextDocument, p: Problema, d: vscode.Diagnostic): vscode.CodeAction[] {
    const c = p.correcao!;
    const eol = doc.eol === vscode.EndOfLine.CRLF ? '\r\n' : '\n';
    const acao = (titulo: string, preferida = true) => {
      const ac = new vscode.CodeAction(titulo, vscode.CodeActionKind.QuickFix);
      ac.diagnostics = [d];
      ac.isPreferred = preferida;
      ac.edit = new vscode.WorkspaceEdit();
      return ac;
    };

    switch (c.tipo) {
      case 'inserirLinha': {
        const ac = acao(c.titulo);
        if (c.linha < 0 || c.linha >= doc.lineCount) {
          const fim = doc.lineAt(doc.lineCount - 1).range.end;
          const prefixo = doc.lineAt(doc.lineCount - 1).isEmptyOrWhitespace ? '' : eol;
          ac.edit!.insert(doc.uri, fim, prefixo + c.texto + eol);
        } else {
          ac.edit!.insert(doc.uri, new vscode.Position(c.linha, 0), c.texto + eol);
        }
        return [ac];
      }
      case 'substituir': {
        const ac = acao(c.titulo);
        ac.edit!.replace(doc.uri, d.range, c.texto);
        return [ac];
      }
      case 'anexar': {
        const ac = acao(c.titulo);
        const linha = doc.lineAt(c.linha);
        // Antes de um comentário no fim da linha, se houver.
        const semComentario = linha.text.replace(/\s*\/\/.*$/, '');
        ac.edit!.insert(doc.uri, new vscode.Position(c.linha, semComentario.trimEnd().length), c.texto);
        return [ac];
      }
      case 'atribuicao': {
        const op = lerConfiguracao(doc.uri).estilo.atribuicao;
        const ac = acao(`Trocar '=' por '${op}'`);
        ac.edit!.replace(doc.uri, d.range, op);
        return [ac];
      }
      case 'declarar': {
        const estilo = lerConfiguracao(doc.uri).estilo;
        return TIPOS_SUGERIDOS.map((tipo, i) => {
          const tipoEscrito = escreverPalavra(tipo, estilo);
          const ac = acao(`Declarar '${c.nome}: ${tipoEscrito}'`, i === 0);
          const edicao = this.edicaoDeclaracao(doc, c.escopo, `${c.nome}: ${tipoEscrito}`, eol);
          if (!edicao) return undefined;
          ac.edit!.insert(doc.uri, edicao.posicao, edicao.texto);
          return ac;
        }).filter((x): x is vscode.CodeAction => !!x);
      }
    }
  }

  private edicaoDeclaracao(
    doc: vscode.TextDocument,
    escopo: InfoEscopo,
    declaracao: string,
    eol: string,
  ): { posicao: vscode.Position; texto: string } | undefined {
    const unidade = unidadeDeRecuo(doc);
    const estilo = lerConfiguracao(doc.uri).estilo;
    if (escopo.secaoVar) {
      const linha = escopo.secaoVar.ultimaDeclaracao + 1;
      const recuo =
        escopo.secaoVar.ultimaDeclaracao > escopo.secaoVar.linhaVar && escopo.secaoVar.recuoDeclaracao !== undefined
          ? escopo.secaoVar.recuoDeclaracao
          : escopo.recuoCabecalho + unidade;
      if (linha >= doc.lineCount) {
        return { posicao: doc.lineAt(doc.lineCount - 1).range.end, texto: eol + recuo + declaracao };
      }
      return { posicao: new vscode.Position(linha, 0), texto: recuo + declaracao + eol };
    }
    if (escopo.linhaInicio !== undefined) {
      const palavraVar = escreverPalavra('var', estilo);
      return {
        posicao: new vscode.Position(escopo.linhaInicio, 0),
        texto: escopo.recuoCabecalho + palavraVar + eol + escopo.recuoCabecalho + unidade + declaracao + eol,
      };
    }
    return undefined;
  }
}
