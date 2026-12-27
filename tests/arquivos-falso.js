// Faz o papel do serviço de busca do app Arquivos. Como o de verdade, a
// primeira consulta, que o acorda, volta vazia.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
const XML = `<node><interface name="org.gnome.Shell.SearchProvider2">
<method name="GetInitialResultSet"><arg type="as" direction="in"/><arg type="as" direction="out"/></method>
<method name="GetResultMetas"><arg type="as" direction="in"/><arg type="aa{sv}" direction="out"/></method>
</interface></node>`;
const TODOS = ['relatorio de vendas.pdf', '.oculto/relatorio.txt', 'node_modules/relatorio/index.js',
    ...[1, 2, 3, 4, 5, 6, 7].map(n => `relatorio ${n}.txt`), 'lento.txt'].map(n => GLib.filename_to_uri(`${GLib.get_home_dir()}/Fictícia/${n}`, null));
let consultas = 0;
const servico = {
    GetInitialResultSetAsync([termos], chamada) {
        print(termos.join(' '));
        const achados = consultas++ ? TODOS.filter(u => termos.every(t => GLib.uri_unescape_string(u, null).toLowerCase().includes(t.toLowerCase()))) : [];
        GLib.timeout_add(0, termos[0] === 'lento' ? 1500 : 10, () => {
            chamada.return_value(new GLib.Variant('(as)', [achados]));
            return GLib.SOURCE_REMOVE;
        });
    },
    GetResultMetas(ids) {
        return ids.map(id => {
            const f = Gio.File.new_for_uri(id);
            return {
                id: new GLib.Variant('s', id), name: new GLib.Variant('s', f.get_basename()),
                description: new GLib.Variant('s', f.get_parent().get_path()),
                icon: new Gio.ThemedIcon({name: 'text-x-generic'}).serialize(),
            };
        });
    },
};
// Guardado em globalThis para o coletor de lixo não levar o objeto.
globalThis.objeto = Gio.DBusExportedObject.wrapJSObject(XML, servico);
globalThis.objeto.export(Gio.DBus.session, '/org/gnome/Nautilus/SearchProvider');
Gio.bus_own_name(Gio.BusType.SESSION, 'org.gnome.Nautilus', Gio.BusNameOwnerFlags.NONE, null, null, null);
new GLib.MainLoop(null, false).run();
