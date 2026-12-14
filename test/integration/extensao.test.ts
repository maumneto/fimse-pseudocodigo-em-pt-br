/**
 * Testes de integração: rodam dentro de um VS Code real.
 *   npm run test:integration
 * (baixa o VS Code na primeira execução)
 */
import * as assert from 'assert';
import * as vscode from 'vscode';

// publisher.name do package.json
const ID = 'maumneto.fimse-pseudocodigo';

async function abrir(conteudo: string): Promise<vscode.TextDocument> {
  const doc = await vscode.workspace.openTextDocument({ language: 'pseudocodigo', content: conteudo });
  await vscode.window.showTextDocument(doc);
  return doc;
}

async function esperar<T>(f: () => T | undefined, ms = 5000): Promise<T> {
  const ini = Date.now();
  for (;;) {
    const v = f();
    if (v) return v;
    if (Date.now() - ini > ms) throw new Error('tempo esgotado');
    await new Promise((r) => setTimeout(r, 100));
  }
}

describe('extensão no VS Code', () => {
  before(async () => {
    await vscode.extensions.getExtension(ID)!.activate();
  });

  it('reconhece a linguagem pela extensão .alg', async () => {
    const [arquivo] = await vscode.workspace.findFiles('completo.alg');
    const doc = await vscode.workspace.openTextDocument(arquivo);
    assert.strictEqual(doc.languageId, 'pseudocodigo');
  });

  it('registra os comandos', async () => {
    const todos = await vscode.commands.getCommands(true);
    for (const c of ['novoAlgoritmo', 'inserirEstrutura', 'envolverCom', 'formatar', 'executar', 'parar', 'testeDeMesa', 'abrirSite']) {
      assert.ok(todos.includes(`pseudocodigo.${c}`), c);
    }
  });

  it('publica diagnóstico para bloco sem fechamento', async () => {
    const doc = await abrir('se x > 0 entao\n   y <- 1\n');
    const diags = await esperar(() => {
      const d = vscode.languages.getDiagnostics(doc.uri);
      return d.length ? d : undefined;
    });
    assert.ok(diags.some((d) => d.code === 'PSC001'));
  });

  it('formata o documento', async () => {
    const doc = await abrir('SE x>0 ENTAO\ny<-1\nFIMSE');
    const edicoes = await vscode.commands.executeCommand<vscode.TextEdit[]>(
      'vscode.executeFormatDocumentProvider',
      doc.uri,
      { tabSize: 3, insertSpaces: true },
    );
    const ed = new vscode.WorkspaceEdit();
    ed.set(doc.uri, edicoes);
    await vscode.workspace.applyEdit(ed);
    assert.strictEqual(doc.getText(), 'se x > 0 entao\n   y <- 1\nfimse');
  });

  it('oferece Outline e dobras', async () => {
    const [arquivo] = await vscode.workspace.findFiles('completo.alg');
    const simbolos = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>('vscode.executeDocumentSymbolProvider', arquivo);
    assert.strictEqual(simbolos[0].name, 'MediaDaTurma');
    const dobras = await vscode.commands.executeCommand<vscode.FoldingRange[]>('vscode.executeFoldingRangeProvider', arquivo);
    assert.ok(dobras.length >= 5);
  });

  it('autocompletar sugere o fechamento do bloco', async () => {
    const doc = await abrir('enquanto x < 3 faca\n   ');
    const lista = await vscode.commands.executeCommand<vscode.CompletionList>(
      'vscode.executeCompletionItemProvider',
      doc.uri,
      new vscode.Position(1, 3),
    );
    assert.ok(lista.items.some((i) => i.label === 'fimenquanto'));
  });
});
