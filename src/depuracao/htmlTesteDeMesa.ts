/**
 * Página (webview) que mostra o teste de mesa. Função pura: recebe o
 * resultado e devolve o HTML, usando as cores do tema do VS Code.
 */
import { ResultadoTeste, textoFim } from './testeDeMesa';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Condição com o resultado destacado em palavra (não só em cor). */
function condicaoHtml(c: string | undefined): string {
  if (!c) return '';
  const m = /^(.*)→ (verdadeiro|falso)$/.exec(c);
  if (!m) return `<span class="caso">${esc(c)}</span>`;
  return `${esc(m[1])}→ <span class="${m[2] === 'verdadeiro' ? 'v' : 'f'}">${m[2]}</span>`;
}

export function htmlTesteDeMesa(r: ResultadoTeste, nonce: string, cspSource: string): string {
  const cab = r.variaveis
    .map((v) => `<th scope="col" class="var">${esc(v.nome)}<span class="tipo">${esc(v.tipo)}</span></th>`)
    .join('');

  const ultimos = r.iniciais.slice();
  const corpo = r.linhas
    .map((l) => {
      const celulas = r.variaveis
        .map((_, i) => {
          const mudou = l.mudancas.get(i);
          if (mudou !== undefined) {
            ultimos[i] = mudou;
            return `<td class="val mudou">${esc(mudou)}</td>`;
          }
          return `<td class="val"><span class="repetido">${esc(ultimos[i])}</span></td>`;
        })
        .join('');
      const tela = l.tela ? `<span class="tela">${esc(l.tela.replace(/\n$/, '')).replace(/\n/g, '<span class="quebra">⏎</span>\n')}</span>` : '';
      const entrada = l.entradas.length ? `<span class="entrada" title="Valor digitado">⌨ ${l.entradas.map(esc).join(', ')}</span>` : '';
      return (
        `<tr data-linha="${l.linha}" tabindex="0" title="Ir para a linha ${l.linha + 1}">` +
        `<td class="num">${l.passo}</td><td class="num">${l.linha + 1}</td>` +
        `<td class="instr"><code>${esc(l.instrucao)}</code></td>${celulas}` +
        `<td class="cond">${condicaoHtml(l.condicao)}</td><td class="saida">${entrada}${tela}</td></tr>`
      );
    })
    .join('\n');

  const iniciais = r.iniciais.map((v) => `<td class="val">${esc(v)}</td>`).join('');
  const classeFim = r.fim.tipo === 'fim' ? 'ok' : r.fim.tipo === 'erro' ? 'erro' : 'aviso';
  const icone = r.fim.tipo === 'fim' ? '■' : r.fim.tipo === 'erro' ? '✖' : '⚠';
  const entradas = r.entradas.length
    ? `<p class="entradas">Entradas usadas: ${r.entradas.map((e) => `<code>${esc(e)}</code>`).join(' ')}</p>`
    : '';

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${cspSource} 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Teste de mesa — ${esc(r.nome)}</title>
<style nonce="${nonce}">
  body { font-family: var(--vscode-font-family); font-size: var(--vscode-font-size); color: var(--vscode-foreground); padding: 0 16px 24px; }
  h1 { font-size: 1.3em; margin: 16px 0 4px; }
  .barra { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; margin: 12px 0; }
  button { font: inherit; color: var(--vscode-button-secondaryForeground); background: var(--vscode-button-secondaryBackground); border: 1px solid var(--vscode-button-border, transparent); border-radius: 2px; padding: 4px 10px; cursor: pointer; }
  button:hover { background: var(--vscode-button-secondaryHoverBackground); }
  button.principal { color: var(--vscode-button-foreground); background: var(--vscode-button-background); }
  button.principal:hover { background: var(--vscode-button-hoverBackground); }
  label { display: inline-flex; gap: 6px; align-items: center; cursor: pointer; }
  .status { margin: 4px 0; padding: 6px 10px; border-left: 3px solid; }
  .status.ok { border-color: var(--vscode-testing-iconPassed, #388a34); }
  .status.erro { border-color: var(--vscode-errorForeground); color: var(--vscode-errorForeground); }
  .status.aviso { border-color: var(--vscode-editorWarning-foreground); }
  .entradas { color: var(--vscode-descriptionForeground); margin: 4px 0; }
  .dica { color: var(--vscode-descriptionForeground); font-size: 0.92em; }
  .rolagem { overflow: auto; max-height: calc(100vh - 190px); border: 1px solid var(--vscode-panel-border, var(--vscode-widget-border, #8884)); }
  table { border-collapse: collapse; width: max-content; min-width: 100%; }
  th, td { border: 1px solid var(--vscode-panel-border, #8884); padding: 3px 8px; vertical-align: top; text-align: left; }
  thead th { position: sticky; top: 0; background: var(--vscode-editorWidget-background, var(--vscode-editor-background)); z-index: 1; }
  th.var { text-align: center; font-family: var(--vscode-editor-font-family); }
  .tipo { display: block; font-weight: normal; font-size: 0.82em; color: var(--vscode-descriptionForeground); }
  td.num { text-align: right; color: var(--vscode-descriptionForeground); font-variant-numeric: tabular-nums; }
  td.instr code, td.val, td.cond, td.saida { font-family: var(--vscode-editor-font-family); font-size: var(--vscode-editor-font-size); }
  td.instr code { background: none; color: var(--vscode-editor-foreground); white-space: pre; }
  td.val { text-align: center; white-space: pre; min-width: 3.5em; }
  td.val.mudou { font-weight: bold; background: var(--vscode-editor-findMatchHighlightBackground); }
  .repetido { display: none; color: var(--vscode-disabledForeground, var(--vscode-descriptionForeground)); font-weight: normal; }
  table.repetir .repetido { display: inline; }
  tr.iniciais td { color: var(--vscode-descriptionForeground); font-style: italic; }
  td.cond { white-space: pre; }
  .v { color: var(--vscode-testing-iconPassed, #388a34); font-weight: bold; }
  .f { color: var(--vscode-errorForeground); font-weight: bold; }
  .caso { font-weight: bold; }
  td.saida { white-space: pre-wrap; max-width: 28em; }
  .quebra, .entrada { color: var(--vscode-descriptionForeground); }
  .entrada { display: block; }
  tbody tr { cursor: pointer; }
  tbody tr:hover { background: var(--vscode-list-hoverBackground); }
  tbody tr.selecionada { background: var(--vscode-list-inactiveSelectionBackground); }
  tbody tr:focus { outline: 1px solid var(--vscode-focusBorder); outline-offset: -1px; }
</style>
</head>
<body>
<h1>Teste de mesa — ${esc(r.nome)}</h1>
<p class="status ${classeFim}">${icone} ${esc(textoFim(r))}</p>
${entradas}
<div class="barra">
  <button class="principal" data-acao="refazer" title="Executa de novo, pedindo as entradas (as últimas já vêm preenchidas)">Refazer teste</button>
  <button data-acao="markdown" title="Copia a tabela em Markdown, para provas e listas de exercício">Copiar como Markdown</button>
  <button data-acao="csv" title="Copia a tabela em CSV, para abrir no Excel ou no Google Planilhas">Copiar como CSV</button>
  <label><input type="checkbox" id="repetir"> Repetir os valores que não mudaram</label>
</div>
<p class="dica">Cada linha é um comando executado. Em destaque, as variáveis que mudaram naquele passo. Clique numa linha para ver o comando no editor.</p>
<div class="rolagem">
<table id="tabela">
<thead><tr><th scope="col">Passo</th><th scope="col">Linha</th><th scope="col">Instrução</th>${cab}<th scope="col">Condição</th><th scope="col">Tela</th></tr></thead>
<tbody>
<tr class="iniciais"><td class="num">0</td><td></td><td>valores iniciais</td>${iniciais}<td></td><td></td></tr>
${corpo}
</tbody>
</table>
</div>
<script nonce="${nonce}">
  const vscode = acquireVsCodeApi();
  const tabela = document.getElementById('tabela');
  const repetir = document.getElementById('repetir');
  const estado = vscode.getState() || {};
  repetir.checked = !!estado.repetir;
  tabela.classList.toggle('repetir', repetir.checked);
  repetir.addEventListener('change', () => {
    tabela.classList.toggle('repetir', repetir.checked);
    vscode.setState({ repetir: repetir.checked });
  });
  document.querySelectorAll('button[data-acao]').forEach((b) =>
    b.addEventListener('click', () => vscode.postMessage({ tipo: b.dataset.acao, repetir: repetir.checked })),
  );
  function escolher(tr) {
    if (!tr || tr.dataset.linha === undefined) return;
    document.querySelectorAll('tr.selecionada').forEach((x) => x.classList.remove('selecionada'));
    tr.classList.add('selecionada');
    vscode.postMessage({ tipo: 'linha', linha: Number(tr.dataset.linha) });
  }
  tabela.addEventListener('click', (e) => escolher(e.target.closest('tr')));
  tabela.addEventListener('keydown', (e) => {
    const tr = e.target.closest('tr');
    if (!tr) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); escolher(tr); }
    else if (e.key === 'ArrowDown' && tr.nextElementSibling) { e.preventDefault(); tr.nextElementSibling.focus(); escolher(tr.nextElementSibling); }
    else if (e.key === 'ArrowUp' && tr.previousElementSibling && tr.previousElementSibling.dataset.linha !== undefined) { e.preventDefault(); tr.previousElementSibling.focus(); escolher(tr.previousElementSibling); }
  });
</script>
</body>
</html>`;
}
