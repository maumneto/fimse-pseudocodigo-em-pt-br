import * as assert from 'assert';
import { EditorDeLinha } from '../../src/execucao/editorDeLinha';

describe('editor de linha do terminal (RF18)', () => {
  it('digitar e confirmar com Enter', () => {
    const e = new EditorDeLinha();
    assert.strictEqual(e.processar('4').eco, '4');
    const r = e.processar('2\r');
    assert.strictEqual(r.linha, '42');
    assert.strictEqual(r.eco, '2\r\n');
  });

  it('Backspace apaga o último caractere', () => {
    const e = new EditorDeLinha();
    e.processar('123');
    const r = e.processar('\x7f');
    assert.strictEqual(e.texto, '12');
    assert.strictEqual(r.eco, '\b \x1b[1D');
    assert.strictEqual(e.processar('\r').linha, '12');
  });

  it('setas movem o cursor e o texto é inserido no meio', () => {
    const e = new EditorDeLinha();
    e.processar('ac');
    e.processar('\x1b[D');
    const r = e.processar('b');
    assert.strictEqual(e.texto, 'abc');
    assert.strictEqual(r.eco, 'bc\x1b[1D');
    e.processar('\x1b[H');
    e.processar('>');
    e.processar('\x1b[F');
    e.processar('<');
    assert.strictEqual(e.texto, '>abc<');
  });

  it('Delete apaga o caractere sob o cursor', () => {
    const e = new EditorDeLinha();
    e.processar('abc\x1b[D\x1b[D\x1b[3~');
    assert.strictEqual(e.texto, 'ac');
  });

  it('colar várias linhas: a primeira confirma e o resto fica para o próximo leia', () => {
    const e = new EditorDeLinha();
    const r = e.processar('5\r\n7\r\n');
    assert.strictEqual(r.linha, '5');
    assert.strictEqual(r.resto, '7\r\n');
    assert.strictEqual(e.processar(r.resto).linha, '7');
  });

  it('acentos e emojis contam como um caractere', () => {
    const e = new EditorDeLinha();
    e.processar('São😀');
    e.processar('\x7f');
    assert.strictEqual(e.texto, 'São');
  });

  it('Ctrl+C interrompe; setas para cima/baixo são ignoradas', () => {
    const e = new EditorDeLinha();
    assert.strictEqual(e.processar('\x1b[A').eco, '');
    assert.ok(e.processar('12\x03').interromper);
  });
});
