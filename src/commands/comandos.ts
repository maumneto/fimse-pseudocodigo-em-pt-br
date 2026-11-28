/** RF05 — Comandos de criação de estruturas. */
import * as vscode from 'vscode';
import { ID_LINGUAGEM, lerConfiguracao, unidadeDeRecuo } from '../config';
import { escreverPalavra } from '../language/keywords';
import { ESTRUTURAS, renderizarCorpo } from '../templates/estruturas';

/** Pseudocódigo: Novo algoritmo */
export async function novoAlgoritmo(): Promise<void> {
  const nome = await vscode.window.showInputBox({
    title: 'Novo algoritmo',
    prompt: 'Nome do algoritmo',
    placeHolder: 'MediaDaTurma',
    validateInput: (v) => {
      if (!v.trim()) return 'Informe um nome.';
      if (/["“”]/.test(v)) return 'O nome não pode ter aspas.';
      return undefined;
    },
  });
  if (nome === undefined) return;

  const estilo = lerConfiguracao().estilo;
  const modelo = ESTRUTURAS.find((e) => e.id === 'algoritmo')!;
  const nomeEscapado = nome.trim().replace(/[$}\\]/g, '\\$&');
  const corpo = renderizarCorpo(modelo.corpo, estilo).join('\n').replace('${1:NomeDoAlgoritmo}', `\${1:${nomeEscapado}}`);

  const doc = await vscode.workspace.openTextDocument({ language: ID_LINGUAGEM, content: '' });
  const editor = await vscode.window.showTextDocument(doc);
  await editor.insertSnippet(new vscode.SnippetString(corpo), new vscode.Position(0, 0));
}

/** Pseudocódigo: Inserir estrutura… */
export async function inserirEstrutura(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) return;
  const estilo = lerConfiguracao(editor.document.uri).estilo;

  type Item = vscode.QuickPickItem & { corpo: string };
  const itens: Item[] = ESTRUTURAS.map((e) => ({
    label: `$(${e.icone}) ${e.nome}`,
    description: e.prefixos[0],
    detail: e.descricao,
    corpo: renderizarCorpo(e.corpo, estilo).join('\n'),
  }));
  const escolhido = await vscode.window.showQuickPick(itens, {
    title: 'Inserir estrutura',
    placeHolder: 'Escolha a estrutura de pseudocódigo',
    matchOnDescription: true,
    matchOnDetail: true,
  });
  if (!escolhido) return;
  await editor.insertSnippet(new vscode.SnippetString(escolhido.corpo));
}

type Envoltorio = 'se' | 'sesenao' | 'enquanto' | 'para' | 'repita';

const ENVOLTORIOS: { id: Envoltorio; label: string; detail: string }[] = [
  { id: 'se', label: '$(git-compare) se … entao … fimse', detail: 'Executa o trecho só se a condição for verdadeira' },
  { id: 'sesenao', label: '$(git-compare) se … entao … senao … fimse', detail: 'Trecho no então e um senão vazio' },
  { id: 'enquanto', label: '$(sync) enquanto … faca … fimenquanto', detail: 'Repete o trecho enquanto a condição for verdadeira' },
  { id: 'para', label: '$(list-ordered) para … faca … fimpara', detail: 'Repete o trecho com um contador' },
  { id: 'repita', label: '$(debug-restart) repita … ate', detail: 'Repete o trecho até a condição ficar verdadeira' },
];

/** Monta o snippet que envolve as linhas. Exportado para testes. */
export function montarEnvoltorio(
  tipo: Envoltorio,
  linhas: string[],
  unidade: string,
  escrever: (p: string) => string,
): vscode.SnippetString {
  const naoVazias = linhas.filter((l) => l.trim().length > 0);
  const base = naoVazias.length ? (/^[\t ]*/.exec(naoVazias[0])?.[0] ?? '') : '';
  const corpo = linhas
    .map((l) => {
      if (!l.trim()) return '';
      return l.startsWith(base) ? base + unidade + l.slice(base.length) : unidade + l;
    })
    .join('\n');

  const s = new vscode.SnippetString();
  const k = escrever;
  switch (tipo) {
    case 'se':
    case 'sesenao':
      s.appendText(`${base}${k('se')} `).appendPlaceholder('condicao').appendText(` ${k('entao')}\n${corpo}\n`);
      if (tipo === 'sesenao') s.appendText(`${base}${k('senao')}\n${base}${unidade}`).appendTabstop(0).appendText('\n');
      s.appendText(`${base}${k('fimse')}`);
      break;
    case 'enquanto':
      s.appendText(`${base}${k('enquanto')} `).appendPlaceholder('condicao').appendText(` ${k('faca')}\n${corpo}\n${base}${k('fimenquanto')}`);
      break;
    case 'para':
      s.appendText(`${base}${k('para')} `)
        .appendPlaceholder('i')
        .appendText(` ${k('de')} `)
        .appendPlaceholder('1')
        .appendText(` ${k('ate')} `)
        .appendPlaceholder('n')
        .appendText(` ${k('faca')}\n${corpo}\n${base}${k('fimpara')}`);
      break;
    case 'repita':
      s.appendText(`${base}${k('repita')}\n${corpo}\n${base}${k('ate')} `).appendPlaceholder('condicao');
      break;
  }
  return s;
}

/** Pseudocódigo: Envolver seleção com… */
export async function envolverCom(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) return;
  const doc = editor.document;
  const sel = editor.selection;

  let ultima = sel.end.line;
  if (!sel.isEmpty && sel.end.character === 0 && ultima > sel.start.line) ultima--;
  const primeira = sel.start.line;

  const escolhido = await vscode.window.showQuickPick(ENVOLTORIOS, {
    title: 'Envolver seleção com…',
    placeHolder: `Envolver ${ultima - primeira + 1} linha(s) com`,
  });
  if (!escolhido) return;

  const linhas: string[] = [];
  for (let l = primeira; l <= ultima; l++) linhas.push(doc.lineAt(l).text);
  const estilo = lerConfiguracao(doc.uri).estilo;
  const snippet = montarEnvoltorio(escolhido.id, linhas, unidadeDeRecuo(doc), (p) => escreverPalavra(p, estilo));
  const faixa = new vscode.Range(primeira, 0, ultima, doc.lineAt(ultima).text.length);
  await editor.insertSnippet(snippet, faixa);
}

/** Pseudocódigo: Formatar documento */
export async function formatar(): Promise<void> {
  await vscode.commands.executeCommand('editor.action.formatDocument');
}
