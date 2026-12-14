// Testes de integração: abre uma instância do VS Code com a extensão carregada.
import { defineConfig } from '@vscode/test-cli';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export default defineConfig({
  files: 'out-test/test/integration/**/*.test.js',
  workspaceFolder: './test/fixtures',
  mocha: { ui: 'bdd', timeout: 20000 },
  // Pasta de dados do VS Code de teste num caminho curto: no macOS, o socket que o
  // VS Code cria nela não pode passar de 103 caracteres, e o padrão
  // (.vscode-test/user-data dentro do projeto) estoura esse limite no GitHub Actions.
  launchArgs: [`--user-data-dir=${join(tmpdir(), 'fimse-vscode-test')}`],
});
