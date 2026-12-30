// Os sons, gravados numa pasta e num registro só deste teste.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import System from 'system';

if (GLib.getenv('GSETTINGS_BACKEND') !== 'memory')
    throw new Error('Rode com GSETTINGS_BACKEND=memory');
const raiz = GLib.dir_make_tmp('beira-sons-XXXXXX');
GLib.setenv('XDG_DATA_HOME', raiz, true);
const {sintetizar, ligarSons, desligarSons, sonsLigados} = await import('../extension/sons.js');
let falhas = 0;
const igual = (nome, obtido, esperado) => {
    const certo = obtido === esperado;
    falhas += !certo;
    print(`${certo ? 'ok   ' : 'FALHA'} ${nome}${certo ? '' : `: obtido [${obtido}], esperado [${esperado}]`}`);
};
const ler = nome => GLib.file_get_contents(`${raiz}/sounds/Beira/${nome}`)[1];
const existe = nome => GLib.file_test(`${raiz}/sounds/Beira/${nome}`, GLib.FileTest.EXISTS);
const wav = sintetizar([[440, 0]]);
const v = new DataView(wav.buffer);
const texto = (a, b) => new TextDecoder().decode(wav.slice(a, b));
igual('cabecalho', texto(0, 4) + texto(8, 12), 'RIFFWAVE');
igual('tamanhos', v.getUint32(4, true) + 8 === wav.length && v.getUint32(40, true) + 44 === wav.length, true);
const amostras = new Int16Array(wav.buffer, 44);
const pico = Math.max(...amostras);
igual('volume sem estourar', pico < 20000 && pico > 4000, true);
igual('termina em silencio', Math.abs(amostras.at(-1)) < 50, true);
const guardado = {v: '', get_string() { return this.v; }, set_string(_c, x) { this.v = x; }, reset() { this.v = ''; }};
const som = new Gio.Settings({schema_id: 'org.gnome.desktop.sound'});
som.set_string('theme-name', 'Yaru');
ligarSons(guardado);
igual('liga e lembra', [sonsLigados(), guardado.v].join(), 'true,Yaru');
ligarSons(guardado);
igual('ligar de novo nao perde o de antes', guardado.v, 'Yaru');
igual('herda o que falta', new TextDecoder().decode(ler('index.theme')).includes('Inherits=Yaru'), true);
GLib.file_set_contents(`${raiz}/sounds/Beira/stereo/meu.wav`, 'x');
desligarSons(guardado);
igual('desliga e devolve', [som.get_string('theme-name'), guardado.v].join(), 'Yaru,');
igual('so apaga o que criou', [existe('stereo/meu.wav'), existe('stereo/bell.wav')].join(), 'true,false');
GLib.unlink(`${raiz}/sounds/Beira/stereo/meu.wav`);
for (const p of ['sounds/Beira/stereo', 'sounds/Beira', 'sounds', ''])
    GLib.rmdir(`${raiz}/${p}`);
print(`falhas: ${falhas}`);
System.exit(falhas ? 1 : 0);
