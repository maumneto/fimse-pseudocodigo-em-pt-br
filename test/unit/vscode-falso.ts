/**
 * Simulação mínima da API `vscode` para testar os providers sem abrir o editor.
 * Carregado com `mocha --require`. Os testes de integração reais ficam em test/integration.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Module = require('module');

export const configuracao: Record<string, unknown> = {};

class Position {
  constructor(public line: number, public character: number) {}
  compareTo(o: Position) {
    return this.line - o.line || this.character - o.character;
  }
  isEqual(o: Position) {
    return this.compareTo(o) === 0;
  }
  isBefore(o: Position) {
    return this.compareTo(o) < 0;
  }
}

class Range {
  start: Position;
  end: Position;
  constructor(a: any, b: any, c?: number, d?: number) {
    if (typeof a === 'number') {
      this.start = new Position(a, b);
      this.end = new Position(c!, d!);
    } else {
      this.start = a;
      this.end = b;
    }
  }
  isEqual(o: Range) {
    return this.start.isEqual(o.start) && this.end.isEqual(o.end);
  }
  contains(x: Position | Range): boolean {
    if (x instanceof Range) return this.contains(x.start) && this.contains(x.end);
    return this.start.compareTo(x) <= 0 && x.compareTo(this.end) <= 0;
  }
}

class SnippetString {
  constructor(public value = '') {}
  appendText(t: string) {
    this.value += t.replace(/[$}\\]/g, '\\$&');
    return this;
  }
  appendPlaceholder(t: string) {
    this.value += `\${${++this.n}:${t}}`;
    return this;
  }
  appendTabstop(n = ++this.n) {
    this.value += `$${n}`;
    return this;
  }
  private n = 0;
}

class MarkdownString {
  value = '';
  appendMarkdown(t: string) {
    this.value += t;
    return this;
  }
  appendCodeblock(t: string, l = '') {
    this.value += `\n\`\`\`${l}\n${t}\n\`\`\`\n`;
    return this;
  }
}

class WorkspaceEdit {
  edicoes: { tipo: string; uri: unknown; alvo: Position | Range; texto: string }[] = [];
  insert(uri: unknown, p: Position, texto: string) {
    this.edicoes.push({ tipo: 'insert', uri, alvo: p, texto });
  }
  replace(uri: unknown, r: Range, texto: string) {
    this.edicoes.push({ tipo: 'replace', uri, alvo: r, texto });
  }
}

const enumeracao = (nomes: string[]) => Object.fromEntries(nomes.map((n, i) => [n, i]));

class EventEmitter<T> {
  private ouvintes: ((v: T) => void)[] = [];
  event = (f: (v: T) => void) => {
    this.ouvintes.push(f);
    return { dispose: () => (this.ouvintes = this.ouvintes.filter((x) => x !== f)) };
  };
  fire(v: T) {
    for (const f of this.ouvintes) f(v);
  }
  dispose() {
    this.ouvintes = [];
  }
}

class Uri {
  constructor(readonly caminho: string) {}
  static parse(caminho: string) {
    return new Uri(caminho);
  }
  toString() {
    return this.caminho;
  }
}

/** Registro do que a extensão pediu à "interface" (para os testes conferirem). */
export const registro = {
  terminais: [] as { name: string; pty: any; exitStatus?: unknown; show(): void; dispose(): void }[],
  mensagensErro: [] as string[],
  mensagensAviso: [] as string[],
  comandos: [] as unknown[][],
  diagnosticos: new Map<string, unknown[]>(),
  decoracoes: [] as unknown[],
  mensagensInfo: [] as string[],
  /** Respostas das próximas caixas de texto (undefined = Esc). */
  respostasInputBox: [] as (string | undefined)[],
  inputBoxes: [] as { title?: string; prompt?: string; value?: string; validateInput?: (t: string) => unknown }[],
  paineis: [] as { titulo: string; webview: { html: string; cspSource: string; enviar(m: unknown): Promise<void> }; revelado: number }[],
  areaDeTransferencia: '',
  enderecosAbertos: [] as string[],
  documentosMostrados: [] as { uri: unknown; selection?: Range }[],
};

const nada = () => ({ dispose() {} });

const api = {
  Position,
  EventEmitter,
  Uri,
  ThemeColor: class {
    constructor(public id: string) {}
  },
  ThemeIcon: class {
    constructor(public id: string) {}
  },
  OverviewRulerLane: { Left: 1, Center: 2, Right: 4, Full: 7 },
  ViewColumn: { Active: -1, Beside: -2, One: 1, Two: 2 },
  env: {
    openExternal: async (uri: { toString(): string }) => {
      registro.enderecosAbertos.push(uri.toString());
      return true;
    },
    clipboard: {
      writeText: async (t: string) => {
        registro.areaDeTransferencia = t;
      },
    },
  },
  commands: {
    executeCommand: async (...args: unknown[]) => {
      registro.comandos.push(args);
    },
  },
  languages: {
    createDiagnosticCollection: () => ({
      set: (uri: { toString(): string }, d: unknown[]) => registro.diagnosticos.set(uri.toString(), d),
      delete: (uri: { toString(): string }) => registro.diagnosticos.delete(uri.toString()),
      clear: () => registro.diagnosticos.clear(),
      dispose() {},
    }),
  },
  Range,
  SnippetString,
  MarkdownString,
  WorkspaceEdit,
  FoldingRange: class {
    constructor(public start: number, public end: number, public kind?: number) {}
  },
  FoldingRangeKind: { Comment: 1, Imports: 2, Region: 3 },
  DocumentHighlight: class {
    constructor(public range: Range, public kind?: number) {}
  },
  DocumentHighlightKind: { Text: 0, Read: 1, Write: 2 },
  DocumentSymbol: class {
    children: unknown[] = [];
    constructor(
      public name: string,
      public detail: string,
      public kind: number,
      public range: Range,
      public selectionRange: Range,
    ) {}
  },
  SymbolKind: enumeracao(['File', 'Module', 'Namespace', 'Package', 'Class', 'Method', 'Property', 'Field', 'Constructor', 'Enum', 'Interface', 'Function', 'Variable', 'Constant', 'String', 'Number', 'Boolean', 'Array', 'Object', 'Key', 'Null', 'EnumMember', 'Struct']),
  CompletionItem: class {
    insertText?: unknown;
    filterText?: string;
    sortText?: string;
    detail?: string;
    documentation?: unknown;
    preselect?: boolean;
    command?: unknown;
    constructor(public label: any, public kind?: number) {}
  },
  CompletionItemKind: enumeracao(['Text', 'Method', 'Function', 'Constructor', 'Field', 'Variable', 'Class', 'Interface', 'Module', 'Property', 'Unit', 'Value', 'Enum', 'Keyword', 'Snippet', 'Color', 'File', 'Reference', 'Folder', 'EnumMember', 'Constant', 'Struct', 'Event', 'Operator', 'TypeParameter']),
  Hover: class {
    constructor(public contents: MarkdownString, public range?: Range) {}
  },
  Diagnostic: class {
    code?: string;
    source?: string;
    tags?: number[];
    constructor(public range: Range, public message: string, public severity: number) {}
  },
  DiagnosticSeverity: { Error: 0, Warning: 1, Information: 2, Hint: 3 },
  DiagnosticTag: { Unnecessary: 1, Deprecated: 2 },
  CodeAction: class {
    diagnostics?: unknown[];
    isPreferred?: boolean;
    edit?: WorkspaceEdit;
    constructor(public title: string, public kind?: unknown) {}
  },
  CodeActionKind: { QuickFix: 'quickfix' },
  TextEdit: {
    replace: (range: Range, newText: string) => ({ range, newText }),
  },
  EndOfLine: { LF: 1, CRLF: 2 },
  workspace: {
    textDocuments: [] as unknown[],
    onDidChangeTextDocument: nada,
    openTextDocument: async (uri: { toString(): string }) =>
      (api.workspace.textDocuments as { uri: { toString(): string } }[]).find((d) => d.uri.toString() === uri.toString()),
    getConfiguration: (secao: string) => ({
      get: <T>(chave: string, padrao: T): T => {
        const k = `${secao}.${chave}`;
        return (k in configuracao ? configuracao[k] : padrao) as T;
      },
    }),
  },
  window: {
    visibleTextEditors: [] as unknown[],
    activeTextEditor: undefined as unknown,
    onDidChangeVisibleTextEditors: nada,
    registerTerminalLinkProvider: nada,
    createTextEditorDecorationType: () => ({ dispose() {} }),
    createTerminal: (op: { name: string; pty: any }) => {
      const t = { name: op.name, pty: op.pty, exitStatus: undefined, show() {}, dispose() {} };
      registro.terminais.push(t);
      return t;
    },
    showErrorMessage: async (m: string) => {
      registro.mensagensErro.push(m);
      return undefined;
    },
    showWarningMessage: async (m: string) => {
      registro.mensagensAviso.push(m);
      return undefined;
    },
    showInformationMessage: async (m: string) => {
      registro.mensagensInfo.push(m);
      return undefined;
    },
    showInputBox: async (op: (typeof registro.inputBoxes)[number]) => {
      registro.inputBoxes.push(op);
      return registro.respostasInputBox.shift();
    },
    showTextDocument: async (doc: { uri: unknown }, op?: { selection?: Range }) => {
      registro.documentosMostrados.push({ uri: doc.uri, selection: op?.selection });
      return { document: doc, setDecorations() {} };
    },
    createWebviewPanel: (_id: string, titulo: string) => {
      let receber: (m: unknown) => unknown = () => undefined;
      let aoFechar = () => {};
      const painel = {
        titulo,
        revelado: 0,
        set title(t: string) {
          painel.titulo = t;
        },
        webview: {
          html: '',
          cspSource: 'vscode-falso:',
          onDidReceiveMessage: (f: (m: unknown) => unknown) => {
            receber = f;
            return { dispose() {} };
          },
          enviar: async (m: unknown) => {
            await receber(m);
          },
        },
        onDidDispose: (f: () => void) => {
          aoFechar = f;
          return { dispose() {} };
        },
        reveal() {
          painel.revelado++;
        },
        dispose() {
          aoFechar();
        },
      };
      registro.paineis.push(painel);
      return painel;
    },
  },
};

// Intercepta require('vscode')
const original = (Module as any)._load;
(Module as any)._load = function (pedido: string, ...resto: unknown[]) {
  if (pedido === 'vscode') return api;
  return original.call(this, pedido, ...resto);
};

let versao = 0;
/** Documento falso com a mesma interface usada pelos providers. */
export function documento(texto: string): any {
  const linhas = texto.split(/\r\n|\n/);
  const id = ++versao;
  const uri = { toString: () => `falso://doc${id}`, fsPath: '' };
  return {
    uri,
    version: 1,
    languageId: 'pseudocodigo',
    eol: texto.includes('\r\n') ? 2 : 1,
    lineCount: linhas.length,
    getText: () => texto,
    isDirty: false,
    isUntitled: true,
    save: async () => true,
    lineAt: (n: number) => ({
      firstNonWhitespaceCharacterIndex: /^\s*/.exec(linhas[n])![0].length,
      text: linhas[n],
      range: new Range(n, 0, n, linhas[n].length),
      isEmptyOrWhitespace: linhas[n].trim() === '',
    }),
  };
}

export { Position, Range };
