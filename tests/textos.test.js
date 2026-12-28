// Confere se nenhum texto da interface ficou sem tradução.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import System from 'system';

import {semTraducao, traduzidos} from '../extension/textos.js';

let falhas = 0;
function igual(nome, obtido, esperado) {
    const certo = obtido === esperado;
    print(certo ? `ok    ${nome}` : `FALHA ${nome}: ${obtido}`);
    falhas += certo ? 0 : 1;
}

const raiz = Gio.File.new_for_uri(import.meta.url).get_parent().get_parent();
// loja/ tem o que muda no pacote do site de extensões.
const arquivos = ['extension', 'loja'].flatMap(p => [...raiz.get_child(p).enumerate_children('standard::name', 0, null)]
    .map(info => raiz.get_child(p).get_child(info.get_name())));
const usados = new Set();
const soltos = [];
for (const arquivo of arquivos) {
    const nome = arquivo.get_basename();
    if (!nome.endsWith('.js') || nome === 'textos.js')
        continue;
    const codigo = new TextDecoder().decode(GLib.file_get_contents(arquivo.get_path())[1]);
    for (const [, texto] of codigo.matchAll(/\btr\('((?:[^'\\]|\\.)*)'/g))
        usados.add(texto);
    if (/\btr\(/.test(codigo) && !/import \{[^}]*\btr\b[^}]*\} from '\.\/textos\.js'/.test(codigo))
        soltos.push(`${nome} sem import`);
    // Fora de tr(), um texto com acento ou reticências é quase sempre da interface.
    codigo.split('\n').forEach((linha, i) => {
        if (/^\s*\/\/|console\.|logError|new Error\('O arquivo nota|SyntaxError|normalize|_aceita|÷|'(?:pés²?|°C|°F)'/.test(linha))
            return;
        const resto = linha.replace(/\btr\('(?:[^'\\]|\\.)*'/g, '').replace(/\/\/ .*/, '');
        if (/(['`])[^'`]*[à-úÀ-Ú…][^'`]*\1/.test(resto))
            soltos.push(`${nome}:${i + 1}`);
    });
}
igual('todo texto tem tradução', semTraducao([...usados]).join(' | '), '');
igual('nenhuma tradução sobrando', traduzidos().filter(t => !usados.has(t)).join(' | '), '');
igual('nenhum texto fora da tradução', soltos.join(', '), '');
print(`falhas: ${falhas}`);
System.exit(falhas ? 1 : 0);
