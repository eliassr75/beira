import GLib from 'gi://GLib';
import {destaqueDoTom, tomDosPixels, tingir, tingirCss} from '../extension/cores.js';
let falhas = 0;
function igual(nome, obtido, esperado) {
    const ok = obtido === esperado;
    if (!ok) falhas++;
    print(`${ok ? 'ok   ' : 'FALHA'} ${nome}${ok ? '' : `: obtido ${obtido}, esperado ${esperado}`}`);
}
// Imagem de teste: cada cor repetida n vezes.
const imagem = (...partes) => partes.flatMap(([cor, n]) => Array(n).fill(cor)).flat();
const tom = (...partes) => tomDosPixels(imagem(...partes), 3);
const AZUL = [20, 60, 200], LARANJA = [230, 120, 20], VERDE = [30, 140, 50], CINZA = [90, 90, 90];
const perto = (a, b) => a !== null && Math.abs((a - b + 540) % 360 - 180) < 15;
const azul = tom([AZUL, 100]), laranja = tom([LARANJA, 100]);
igual('cinza nao tem tom', tom([CINZA, 100]), null);
igual('preto e branco nao tem tom', tom([[0, 0, 0], 50], [[255, 255, 255], 50]), null);
igual('imagem vazia', tomDosPixels([], 3), null);
igual('tons diferentes', perto(azul, laranja), false);
igual('vale o tom que mais aparece', perto(tom([AZUL, 70], [LARANJA, 20], [CINZA, 200]), azul), true);
igual('um detalhe colorido numa foto cinza nao manda', tom([LARANJA, 1], [CINZA, 200]), null);
igual('vermelhos dos dois lados do zero se somam', perto(tom([[200, 20, 40], 40], [[200, 40, 20], 40], [VERDE, 50]), tom([[200, 30, 30], 1])), true);
igual('le imagens com transparencia', perto(tomDosPixels(imagem([[...AZUL, 255], 100]), 4), azul), true);

const canais = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const luz = c => canais(c).map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => (Math.max(luz(a), luz(b)) + 0.05) / (Math.min(luz(a), luz(b)) + 0.05);
const tons = Array.from({length: 36}, (_, i) => i * 10);
const pior = (texto, fundo) => Math.min(...tons.map(t => contraste(tingir(texto, t), tingir(fundo, t))));
igual('escuro: texto legivel em qualquer tom', pior('#e3e2e6', '#3a3b41') > 7, true);
igual('escuro: texto secundario legivel', pior('#a9abb3', '#26272b') > 4.5, true);
igual('claro: texto legivel em qualquer tom', pior('#1b1b1f', '#dfe6f3') > 7, true);
igual('claro: texto secundario legivel', pior('#5b5e66', '#e9edf6') > 4.5, true);
igual('o tom aparece', (([r, , b]) => r > b + 8)(canais(tingir('#26272b', laranja))), true);
igual('sai sempre uma cor valida', tons.every(t => ['#ffffff', '#000000', '#e9edf6'].every(c => /^#[0-9a-f]{6}$/.test(tingir(c, t)))), true);

const css = tingirCss('/* a, b { */\n.um, #dois .tres:hover {\n  color: #e3e2e6; background: rgba(27, 27, 31, 0.92);\n}\n.x { color: #d93025; box-shadow: 0 0 1px rgba(0, 0, 0, 0.25); }', azul);
igual('css: regra vale mais que a original', css.includes('#uiGroup .um, #uiGroup #dois .tres:hover {'), true);
igual('css: cores tingidas, transparencia mantida', !css.includes('#e3e2e6') && /rgba\(\d+, \d+, \d+, 0\.92\)/.test(css) && !css.includes('27, 27, 31'), true);
igual('css: vermelho do contador e sombras ficam', css.includes('#d93025') && css.includes('rgba(0, 0, 0, 0.25)'), true);
igual('css: so leva cores', tingirCss('.a { padding: 3px; color: #e3e2e6 } .b { margin: 2px; border-radius: 4px; }', azul).match(/padding|margin|radius|\.b/), null);
igual('css: estados sem cinza tambem vao', tingirCss('.a:focus { background-color: -st-accent-color; }', azul), '#uiGroup .a:focus { background-color: -st-accent-color; }');
for (const tema of ['dark', 'light']) {
    const original = new TextDecoder().decode(GLib.file_get_contents(`../extension/stylesheet-${tema}.css`)[1]);
    const accent = t => t.match(/-st-accent-color/g).length;
    igual(`css ${tema}: nada se perde`, accent(tingirCss(original, azul)), accent(original));
}
igual('css: classe do papel fica no proprio uiGroup', tingirCss('.beira-fundo-claro #a { color: #e3e2e6; }', azul).startsWith('#uiGroup.beira-fundo-claro #a {'), true);
igual('css: o degrade vai inteiro', (tingirCss('.a { background-gradient-start: #51b7ff; background-gradient-end: #405de6; background-gradient-direction: vertical; }', azul).match(/gradient/g) ?? []).length, 3);
igual('destaque mais proximo', [azul, laranja, tom([VERDE, 1]), tom([[200, 25, 60], 1])].map(destaqueDoTom).join(), 'blue,orange,green,red');
igual('destaque: verde-agua nao vira verde-limao', destaqueDoTom(177), 'teal');
if (falhas) imports.system.exit(1);
