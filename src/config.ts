/** Leitura tipada das configurações (RF12). */
import * as vscode from 'vscode';
import { Caixa, Dialeto, Estilo } from './language/keywords';
import { Analise, analisar } from './language/parser';

export const ID_LINGUAGEM = 'pseudocodigo';
/** Todos os esquemas (file, untitled, vscode.dev etc.). */
export const SELETOR: vscode.DocumentSelector = { language: ID_LINGUAGEM };

export interface Configuracao {
  dialeto: Dialeto;
  estilo: Estilo;
  diagnosticosHabilitados: boolean;
  verificarNaoDeclaradas: boolean;
  decimal: 'ponto' | 'virgula';
}

export function lerConfiguracao(recurso?: vscode.Uri): Configuracao {
  const c = vscode.workspace.getConfiguration('pseudocodigo', recurso);
  return {
    dialeto: c.get<Dialeto>('dialeto', 'visualg'),
    estilo: {
      caixa: c.get<Caixa>('estilo.caixaPalavrasChave', 'minusculas'),
      acentos: c.get<boolean>('estilo.acentos', false),
      atribuicao: c.get<Estilo['atribuicao']>('estilo.atribuicao', '<-'),
    },
    diagnosticosHabilitados: c.get<boolean>('diagnosticos.habilitado', true),
    verificarNaoDeclaradas: c.get<boolean>('diagnosticos.variaveisNaoDeclaradas', true),
    decimal: c.get<'ponto' | 'virgula'>('decimal', 'ponto'),
  };
}

/**
 * Cache de análises por documento + versão + configuração,
 * para que todos os providers reaproveitem a mesma análise.
 */
const cache = new Map<string, { versao: number; chave: string; analise: Analise }>();

export function analiseDe(doc: vscode.TextDocument): Analise {
  const cfg = lerConfiguracao(doc.uri);
  const chave = `${cfg.dialeto}|${cfg.decimal}|${cfg.verificarNaoDeclaradas}`;
  const uri = doc.uri.toString();
  const atual = cache.get(uri);
  if (atual && atual.versao === doc.version && atual.chave === chave) return atual.analise;
  const analise = analisar(doc.getText(), {
    dialeto: cfg.dialeto,
    decimal: cfg.decimal,
    verificarNaoDeclaradas: cfg.verificarNaoDeclaradas,
  });
  cache.set(uri, { versao: doc.version, chave, analise });
  return analise;
}

export function esquecerDocumento(doc: vscode.TextDocument): void {
  cache.delete(doc.uri.toString());
}

export function limparCache(): void {
  cache.clear();
}

/** Unidade de recuo do editor (espaços ou tab). */
export function unidadeDeRecuo(doc: vscode.TextDocument): string {
  const editor = vscode.window.visibleTextEditors.find((e) => e.document === doc);
  const opcoes = editor?.options;
  const cfg = vscode.workspace.getConfiguration('editor', { uri: doc.uri, languageId: doc.languageId });
  const usarEspacos = typeof opcoes?.insertSpaces === 'boolean' ? opcoes.insertSpaces : cfg.get<boolean>('insertSpaces', true);
  const tam = typeof opcoes?.tabSize === 'number' ? opcoes.tabSize : cfg.get<number>('tabSize', 4);
  return usarEspacos ? ' '.repeat(tam) : '\t';
}
