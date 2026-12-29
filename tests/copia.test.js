// A cópia das configurações: ida e volta, e arquivos estragados. Usa um esquema temporário e nada gravado.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import System from 'system';

import {copiar, lerCopia, restaurar} from '../extension/copia.js';

let falhas = 0;
function igual(nome, obtido, esperado) {
    print(obtido === esperado ? `ok    ${nome}` : `FALHA ${nome}: obtido ${obtido}, esperado ${esperado}`);
    falhas += obtido === esperado ? 0 : 1;
}
const pasta = GLib.dir_make_tmp('beira-XXXXXX');
const origem = Gio.File.new_for_uri(import.meta.url).get_parent().get_parent().get_child('extension/schemas').get_path();
GLib.spawn_sync(null, ['glib-compile-schemas', `--targetdir=${pasta}`, origem], null, GLib.SpawnFlags.SEARCH_PATH, null);
const fonte = Gio.SettingsSchemaSource.new_from_directory(pasta, null, false);
const s = new Gio.Settings({settings_schema: fonte.lookup('org.gnome.shell.extensions.chromeos-shelf', false)});
s.set_int('shelf-height', 60);
s.set_string('web-search', 'bing');
s.set_value('task-items', new GLib.Variant('a(bsx)', [[false, 'Pão "doce" é bom', 5000000000]]));
s.set_string('saved-desks', '[{"nome":"A"}]');
s.set_string('desks-before', 'daqui');
const texto = copiar(s, '9.9');
igual('so o que mudou, sem o que e deste computador', Object.keys(JSON.parse(texto).opcoes).join(), 'saved-desks,shelf-height,task-items,web-search');
s.reset('shelf-height');
s.reset('task-items');
s.set_boolean('autohide', true);
restaurar(s, lerCopia(texto, s));
igual('ida e volta', [s.get_int('shelf-height'), s.get_string('web-search'), s.get_value('task-items').deepUnpack()[0].map(String).join(':')].join(), '60,bing,false:Pão "doce" é bom:5000000000');
igual('o que nao estava na copia volta ao padrao', s.get_boolean('autohide'), false);
igual('o que e deste computador fica', s.get_string('desks-before'), 'daqui');
const erro = t => {
    try {
        lerCopia(t, s);
        return 'aceitou';
    } catch (e) {
        return e.message;
    }
};
const com = opcoes => JSON.stringify({beira: 1, opcoes});
for (const [nome, t, trecho] of [['nao e json', 'oi', 'não é uma cópia'], ['outro json', '{"a":1}', 'não é uma cópia'], ['nulo', 'null', 'não é uma cópia'],
    ['lista no lugar das opcoes', '{"beira":1,"opcoes":[]}', 'não é uma cópia'], ['versao futura', '{"beira":2,"opcoes":{}}', 'mais nova'],
    ['fora da faixa', com({'shelf-height': '900'}), 'shelf-height'], ['escolha que nao existe', com({'web-search': "'x'"}), 'web-search'],
    ['tipo errado', com({'autohide': '3'}), 'autohide']])
    igual(`recusa: ${nome}`, erro(t).includes(trecho), true);
igual('opcao desconhecida e ignorada', lerCopia(com({'nao-existe': '1', 'autohide': 'true'}), s).size, 1);
igual('nada mudou com os recusados', s.get_int('shelf-height'), 60);
GLib.unlink(`${pasta}/gschemas.compiled`);
GLib.rmdir(pasta);
print(`falhas: ${falhas}`);
System.exit(falhas ? 1 : 0);
