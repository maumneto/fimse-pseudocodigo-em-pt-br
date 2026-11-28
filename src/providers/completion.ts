/**
 * RF13 — Autocompletar contextual — e RF04 (snippets no estilo configurado).
 *
 * Sugere: a palavra esperada no contexto (entao, faca, de, ate, fechamento do bloco aberto),
 * caso/outrocaso dentro de escolha, variáveis/constantes/funções visíveis no escopo,
 * funções nativas e palavras-chave. Quando o estilo não é o padrão (maiúsculas, acentos
 * ou outro operador de atribuição), também oferece as estruturas prontas nesse estilo.
 */
import * as vscode from 'vscode';
import { analiseDe, lerConfiguracao } from '../config';
import {
  BOOLEANOS,
  Estilo,
  OPERADORES_ARITMETICOS_PALAVRA,
  OPERADORES_LOGICOS,
  PALAVRAS_CONTROLE,
  PALAVRAS_ESTRUTURA,
  PALAVRAS_SUBROTINA,
  TIPOS,
  escreverPalavra,
  nativasDoDialeto,
} from '../language/keywords';
import { blocoAbertoNaLinha, simbolosVisiveis, tokenNaPosicao } from '../language/parser';
import { ESTRUTURAS, estiloEhPadrao, renderizarCorpo } from '../templates/estruturas';
import { assinatura, markdownReferencia } from './hover';

const SEM_PARENTESES = new Set(['pi', 'limpatela', 'aleatorio']);

/** Em modo "preservar", o autocompletar segue a caixa do que foi digitado. */
export function estiloEfetivo(estilo: Estilo, prefixo: string): Estilo {
  if (estilo.caixa !== 'preservar') return estilo;
  const letras = prefixo.replace(/[^\p{L}]/gu, '');
  const maiusculo = letras.length > 0 && letras === letras.toUpperCase() && letras !== letras.toLowerCase();
  return { ...estilo, caixa: maiusculo ? 'maiusculas' : 'minusculas' };
}

export class ProvedorAutocompletar implements vscode.CompletionItemProvider {
  provideCompletionItems(doc: vscode.TextDocument, pos: vscode.Position): vscode.CompletionItem[] | undefined {
    const a = analiseDe(doc);
    const cfg = lerConfiguracao(doc.uri);

    // Nada de sugestões dentro de textos e comentários.
    const t = tokenNaPosicao(a, pos.line, Math.max(0, pos.character - 1));
    if (t && (t.tipo === 'comentario' || t.tipo === 'texto' || t.tipo === 'caractere')) {
      const dentro = t.fim.linha > pos.line || pos.character < t.fim.coluna || t.naoFechado || t.tipo === 'comentario';
      if (dentro) return undefined;
    }

    const linhaAntes = doc.lineAt(pos.line).text.slice(0, pos.character);
    const prefixo = /[\p{L}_][\p{L}\p{N}_]*$/u.exec(linhaAntes)?.[0] ?? '';
    const estilo = estiloEfetivo(cfg.estilo, prefixo);
    const escrever = (p: string) => escreverPalavra(p, estilo);
    const itens: vscode.CompletionItem[] = [];
    const jaSugeridas = new Set<string>();

    const palavra = (canonica: string, ordem: string, tipo = vscode.CompletionItemKind.Keyword, detalhe?: string) => {
      if (jaSugeridas.has(canonica)) return;
      jaSugeridas.add(canonica);
      const texto = escrever(canonica);
      const item = new vscode.CompletionItem(texto, tipo);
      item.insertText = texto;
      item.filterText = canonica;
      item.sortText = `${ordem}_${canonica}`;
      item.detail = detalhe;
      item.documentation = markdownReferencia(canonica);
      if (ordem === '0') item.preselect = true;
      itens.push(item);
    };

    // ---------------------------------------------------- contexto da linha
    const colunaPrefixo = pos.character - prefixo.length;
    const antes = a.tokensPorLinha[pos.line].filter(
      (x) => x.tipo !== 'comentario' && x.inicio.coluna < colunaPrefixo,
    );
    const tem = (p: string) => antes.some((x) => x.norm === p);
    const primeiro = antes[0]?.norm;
    if (antes.length > 1) {
      if (primeiro === 'se' && !tem('entao')) palavra('entao', '0', vscode.CompletionItemKind.Keyword, 'completa o se');
      if (primeiro === 'enquanto' && !tem('faca')) palavra('faca', '0', vscode.CompletionItemKind.Keyword, 'completa o enquanto');
      if (primeiro === 'para') {
        if (!tem('de')) palavra('de', '0', vscode.CompletionItemKind.Keyword, 'valor inicial do contador');
        else if (!tem('ate')) palavra('ate', '0', vscode.CompletionItemKind.Keyword, 'valor final do contador');
        else if (!tem('faca')) {
          palavra('faca', '0', vscode.CompletionItemKind.Keyword, 'completa o para');
          if (!tem('passo')) palavra('passo', '0', vscode.CompletionItemKind.Keyword, 'incremento do contador');
        }
      }
    }

    // ---------------------------------------------------- fechamento esperado
    if (antes.length === 0) {
      const abertos = a.todosBlocos.filter(
        (b) => b.abertura.inicio.linha < pos.line && (!b.fechamento || b.fechamento.inicio.linha >= pos.line),
      );
      const semFechamento = abertos.filter((b) => !b.fechamento || b.fechamento.inicio.linha === pos.line);
      const maisInterno = semFechamento[semFechamento.length - 1];
      if (maisInterno) {
        palavra(maisInterno.def.fecha, '0', vscode.CompletionItemKind.Keyword, `fecha o '${maisInterno.abertura.texto}' da linha ${maisInterno.abertura.inicio.linha + 1}`);
        if (maisInterno.def.id === 'se' && !maisInterno.partes.some((p) => p.norm === 'senao')) palavra('senao', '0');
      }
      const envolvente = blocoAbertoNaLinha(a, pos.line);
      if (envolvente?.def.id === 'escolha') {
        palavra('caso', '0');
        palavra('outrocaso', '0');
      }
    }

    // ---------------------------------------------------- símbolos do usuário
    for (const s of simbolosVisiveis(a, pos.line)) {
      if (s.token.inicio.linha === pos.line && s.token.inicio.coluna === colunaPrefixo) continue;
      const tipo =
        s.categoria === 'funcao'
          ? vscode.CompletionItemKind.Function
          : s.categoria === 'procedimento'
            ? vscode.CompletionItemKind.Method
            : s.categoria === 'constante'
              ? vscode.CompletionItemKind.Constant
              : s.categoria === 'tipo'
                ? vscode.CompletionItemKind.Struct
                : vscode.CompletionItemKind.Variable;
      const item = new vscode.CompletionItem(s.nome, tipo);
      item.detail = assinatura(s);
      item.sortText = `1_${s.norm}`;
      if (s.categoria === 'funcao' || s.categoria === 'procedimento') {
        item.insertText = new vscode.SnippetString(`${s.nome}($1)`);
        item.command = { command: 'editor.action.triggerParameterHints', title: '' };
      }
      itens.push(item);
    }

    // ---------------------------------------------------- funções nativas
    for (const n of nativasDoDialeto(cfg.dialeto)) {
      const texto = escrever(n);
      const item = new vscode.CompletionItem(texto, vscode.CompletionItemKind.Function);
      item.filterText = n;
      item.sortText = `3_${n}`;
      item.detail = 'função nativa';
      item.documentation = markdownReferencia(n);
      item.insertText = SEM_PARENTESES.has(n) ? texto : new vscode.SnippetString(`${texto}($1)`);
      itens.push(item);
    }

    // ---------------------------------------------------- palavras-chave
    for (const p of [...PALAVRAS_ESTRUTURA, ...PALAVRAS_CONTROLE, ...PALAVRAS_SUBROTINA]) palavra(p, '2');
    for (const p of TIPOS) palavra(p, '2', vscode.CompletionItemKind.TypeParameter, 'tipo');
    for (const p of [...OPERADORES_LOGICOS, ...OPERADORES_ARITMETICOS_PALAVRA]) {
      palavra(p, '2', vscode.CompletionItemKind.Operator, 'operador');
    }
    for (const p of BOOLEANOS) palavra(p, '2', vscode.CompletionItemKind.Constant, 'valor lógico');

    // ---------------------------------------------------- estruturas no estilo configurado
    if (!estiloEhPadrao(estilo)) {
      for (const e of ESTRUTURAS) {
        for (const prefixoSnippet of e.prefixos) {
          const item = new vscode.CompletionItem(
            { label: escrever(prefixoSnippet), description: e.nome },
            vscode.CompletionItemKind.Snippet,
          );
          item.filterText = prefixoSnippet;
          item.sortText = `4_${prefixoSnippet}`;
          item.detail = e.descricao;
          item.insertText = new vscode.SnippetString(renderizarCorpo(e.corpo, estilo).join('\n'));
          item.documentation = new vscode.MarkdownString().appendCodeblock(
            renderizarCorpo(e.corpo, estilo).join('\n').replace(/\$\{\d+\|([^,|]+)[^}]*\}/g, '$1').replace(/\$\{\d+:?([^}]*)\}/g, '$1').replace(/\$\d/g, ''),
            'pseudocodigo',
          );
          itens.push(item);
        }
      }
    }

    return itens;
  }
}
