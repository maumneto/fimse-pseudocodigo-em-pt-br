/** RF11 — Documentação ao passar o mouse. */
import * as vscode from 'vscode';
import { analiseDe } from '../config';
import { referencia, rotuloDaPalavra } from '../docs/referencia';
import { Simbolo, tokenNaPosicao } from '../language/parser';
import { intervaloDe } from './util';

export function markdownReferencia(canonica: string): vscode.MarkdownString | undefined {
  const r = referencia(canonica);
  if (!r) return undefined;
  const md = new vscode.MarkdownString();
  md.appendMarkdown(`**${rotuloDaPalavra(canonica)}**`);
  if (r.chave !== canonica) md.appendMarkdown(` _(parte de \`${r.chave}\`)_`);
  md.appendMarkdown(`\n\n${r.descricao}\n\n**Sintaxe**`);
  md.appendCodeblock(r.sintaxe, 'pseudocodigo');
  md.appendMarkdown('**Exemplo**');
  md.appendCodeblock(r.exemplo, 'pseudocodigo');
  return md;
}

export function assinatura(s: Simbolo): string {
  switch (s.categoria) {
    case 'funcao':
    case 'procedimento': {
      const params = (s.params ?? []).map((p) => `${p.nome}: ${p.tipo ?? '?'}`).join('; ');
      return `${s.categoria} ${s.nome}(${params})${s.retorno ? `: ${s.retorno}` : ''}`;
    }
    case 'constante':
      return `const ${s.nome} = ${s.valor ?? ''}`;
    case 'tipo':
      return `tipo ${s.nome} = registro`;
    default:
      return `${s.nome}: ${s.tipo ?? '?'}`;
  }
}

function descricaoDoSimbolo(s: Simbolo): string {
  switch (s.categoria) {
    case 'variavel':
      return s.dono ? `Variável local de \`${s.dono.nome}\`` : 'Variável global';
    case 'parametro':
      return `Parâmetro de \`${s.dono?.nome ?? ''}\``;
    case 'constante':
      return 'Constante';
    case 'funcao':
      return 'Função do usuário';
    case 'procedimento':
      return 'Procedimento do usuário';
    case 'tipo':
      return 'Tipo registro';
    case 'campo':
      return `Campo do registro \`${s.dono?.nome ?? ''}\``;
    default:
      return '';
  }
}

export class ProvedorHover implements vscode.HoverProvider {
  provideHover(doc: vscode.TextDocument, pos: vscode.Position): vscode.Hover | undefined {
    const a = analiseDe(doc);
    const t = tokenNaPosicao(a, pos.line, pos.character);
    if (!t || t.tipo !== 'palavra') return undefined;

    if (t.classe !== 'ident') {
      const md = markdownReferencia(t.norm);
      return md ? new vscode.Hover(md, intervaloDe(t)) : undefined;
    }

    const s = a.referencias.get(t);
    if (!s) return undefined;
    const md = new vscode.MarkdownString();
    md.appendCodeblock(assinatura(s), 'pseudocodigo');
    md.appendMarkdown(`${descricaoDoSimbolo(s)} — declarado na linha ${s.token.inicio.linha + 1}.`);
    if (s.categoria !== 'funcao' && s.categoria !== 'procedimento') {
      md.appendMarkdown(` Usado ${s.usos.length} ${s.usos.length === 1 ? 'vez' : 'vezes'}.`);
    }
    return new vscode.Hover(md, intervaloDe(t));
  }
}
