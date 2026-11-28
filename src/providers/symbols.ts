/** RF09 — Outline, breadcrumb e "Ir para símbolo" (Ctrl+Shift+O). */
import * as vscode from 'vscode';
import { analiseDe } from '../config';
import { Analise, CategoriaSimbolo, Simbolo, linhaFinal } from '../language/parser';
import { intervaloDe, posicao } from './util';

const TIPO: Record<CategoriaSimbolo, vscode.SymbolKind> = {
  algoritmo: vscode.SymbolKind.Module,
  variavel: vscode.SymbolKind.Variable,
  constante: vscode.SymbolKind.Constant,
  parametro: vscode.SymbolKind.Variable,
  funcao: vscode.SymbolKind.Function,
  procedimento: vscode.SymbolKind.Method,
  tipo: vscode.SymbolKind.Struct,
  campo: vscode.SymbolKind.Field,
};

function detalhe(s: Simbolo): string {
  switch (s.categoria) {
    case 'funcao':
    case 'procedimento': {
      const params = (s.params ?? []).map((p) => `${p.nome}: ${p.tipo ?? '?'}`).join('; ');
      return `(${params})${s.retorno ? `: ${s.retorno}` : ''}`;
    }
    case 'parametro':
      return `parâmetro: ${s.tipo ?? '?'}`;
    case 'constante':
      return `= ${s.valor ?? ''}`;
    case 'tipo':
      return 'registro';
    default:
      return s.tipo ?? '';
  }
}

function converter(a: Analise, s: Simbolo): vscode.DocumentSymbol {
  const selecao = intervaloDe(s.token);
  let faixa = selecao;
  if (s.bloco) {
    const fim = linhaFinal(a, s.bloco);
    faixa = new vscode.Range(posicao(s.bloco.abertura.inicio), new vscode.Position(fim, a.linhas[fim]?.length ?? 0));
  }
  const nome = s.categoria === 'algoritmo' ? s.nome || 'algoritmo' : s.nome;
  const ds = new vscode.DocumentSymbol(nome, detalhe(s), TIPO[s.categoria], faixa, faixa.contains(selecao) ? selecao : faixa);
  ds.children = s.filhos.map((f) => converter(a, f));
  return ds;
}

export function simbolosDoDocumento(a: Analise): vscode.DocumentSymbol[] {
  const filhos = [...a.globais.map((g) => converter(a, g)), ...a.rotinas.map((r) => converter(a, r))];
  filhos.sort((x, y) => x.range.start.compareTo(y.range.start));
  if (a.algoritmo) {
    const raiz = converter(a, a.algoritmo);
    raiz.children = filhos;
    return [raiz];
  }
  return filhos;
}

export class ProvedorSimbolos implements vscode.DocumentSymbolProvider {
  provideDocumentSymbols(doc: vscode.TextDocument): vscode.DocumentSymbol[] {
    return simbolosDoDocumento(analiseDe(doc));
  }
}
