/** RF06 — Dobra de blocos, seções (var/inicio, senao, caso), comentários e #regiao. */
import * as vscode from 'vscode';
import { analiseDe } from '../config';
import { Analise } from '../language/parser';

export function calcularDobras(a: Analise): vscode.FoldingRange[] {
  const res: vscode.FoldingRange[] = [];
  const inicios = new Set<string>();
  const adicionar = (ini: number, fim: number, tipo?: vscode.FoldingRangeKind) => {
    const chave = `${ini}`;
    if (fim > ini && !inicios.has(chave)) {
      inicios.add(chave);
      res.push(new vscode.FoldingRange(ini, fim, tipo));
    }
  };

  for (const b of a.todosBlocos) {
    if (!b.fechamento) continue;
    const fimBloco = b.fechamento.inicio.linha;
    // Linhas que começam uma "seção" do bloco: abertura e intermediárias no início da linha.
    const linhasSecao = new Set<number>([b.abertura.inicio.linha]);
    for (const p of b.partes) {
      if (p === b.fechamento) continue;
      const primeiro = a.tokensPorLinha[p.inicio.linha].find((t) => t.tipo !== 'comentario');
      if (primeiro === p) linhasSecao.add(p.inicio.linha);
    }
    const ordenadas = [...linhasSecao].sort((x, y) => x - y);
    // `se`: dobra em "então" e "senão" separados. Demais: bloco inteiro + cada seção (var, inicio, caso...).
    const porSecao = b.def.id === 'se';
    if (!porSecao) adicionar(b.abertura.inicio.linha, fimBloco - 1);
    for (let i = porSecao ? 0 : 1; i < ordenadas.length; i++) {
      const fim = (i + 1 < ordenadas.length ? ordenadas[i + 1] : fimBloco) - 1;
      adicionar(ordenadas[i], fim);
    }
  }

  // Comentários de bloco e sequências de comentários de linha
  let inicioSequencia = -1;
  for (let l = 0; l <= a.linhas.length; l++) {
    const toks = a.tokensPorLinha[l] ?? [];
    const soComentarioLinha = toks.length === 1 && toks[0].tipo === 'comentario' && toks[0].texto.startsWith('//') &&
      !/^\/\/\s*#(fim)?regi[aã]o/i.test(toks[0].texto);
    if (soComentarioLinha) {
      if (inicioSequencia < 0) inicioSequencia = l;
    } else {
      if (inicioSequencia >= 0 && l - 1 > inicioSequencia) {
        adicionar(inicioSequencia, l - 1, vscode.FoldingRangeKind.Comment);
      }
      inicioSequencia = -1;
    }
  }
  for (const t of a.tokens) {
    if (t.tipo === 'comentario' && t.multilinha) adicionar(t.inicio.linha, t.fim.linha, vscode.FoldingRangeKind.Comment);
  }

  // Regiões: // #regiao ... // #fimregiao
  const pilha: number[] = [];
  a.linhas.forEach((linha, l) => {
    if (/^\s*\/\/\s*#regi[aã]o\b/i.test(linha)) pilha.push(l);
    else if (/^\s*\/\/\s*#fimregi[aã]o\b/i.test(linha) && pilha.length) {
      adicionar(pilha.pop()!, l, vscode.FoldingRangeKind.Region);
    }
  });

  return res;
}

export class ProvedorDobra implements vscode.FoldingRangeProvider {
  provideFoldingRanges(doc: vscode.TextDocument): vscode.FoldingRange[] {
    return calcularDobras(analiseDe(doc));
  }
}
