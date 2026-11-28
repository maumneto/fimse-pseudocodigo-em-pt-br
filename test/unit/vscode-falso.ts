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

const api = {
  Position,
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
    getConfiguration: (secao: string) => ({
      get: <T>(chave: string, padrao: T): T => {
        const k = `${secao}.${chave}`;
        return (k in configuracao ? configuracao[k] : padrao) as T;
      },
    }),
  },
  window: { visibleTextEditors: [] as unknown[] },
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
  const uri = { toString: () => `falso://doc${++versao}`, fsPath: '' };
  return {
    uri,
    version: 1,
    languageId: 'pseudocodigo',
    eol: texto.includes('\r\n') ? 2 : 1,
    lineCount: linhas.length,
    getText: () => texto,
    lineAt: (n: number) => ({
      text: linhas[n],
      range: new Range(n, 0, n, linhas[n].length),
      isEmptyOrWhitespace: linhas[n].trim() === '',
    }),
  };
}

export { Position, Range };
