import * as vscode from 'vscode';
import { Posicao, Token } from '../language/lexer';

export const posicao = (p: Posicao) => new vscode.Position(p.linha, p.coluna);

export const intervaloDe = (t: Token) => new vscode.Range(posicao(t.inicio), posicao(t.fim));

export const intervalo = (ini: Posicao, fim: Posicao) => new vscode.Range(posicao(ini), posicao(fim));
