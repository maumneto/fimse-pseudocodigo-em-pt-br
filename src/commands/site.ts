/** Site de apresentação do FimSe (GitHub Pages): instalação, recursos e exemplos. */
import * as vscode from 'vscode';

export const SITE_FIMSE = 'https://maumneto.github.io/fimse/';

/** Comando "FimSe: Abrir o site do FimSe": abre o site no navegador padrão. */
export async function abrirSite(): Promise<boolean> {
  return vscode.env.openExternal(vscode.Uri.parse(SITE_FIMSE));
}
