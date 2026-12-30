import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk?version=4.0';

const app = new Gtk.Application({application_id: 'org.cros.Menus'});
function acao(dono, name, executar, tipo = null) {
    const comando = new Gio.SimpleAction({name, parameter_type: tipo});
    comando.connect('activate', executar);
    dono.add_action(comando);
    return comando;
}
function abrir(titulo) {
    const janela = new Gtk.ApplicationWindow({application: app, title: titulo, default_width: 480, default_height: 300});
    acao(janela, 'editar', () => janela.set_title(titulo + ' editada'));
    acao(janela, 'ir', () => janela.set_title('Destino'));
    acao(janela, 'desativada', () => janela.set_title('Erro')).set_enabled(false);
    janela.present();
}
app.connect('startup', () => {
    const barra = new Gio.Menu();
    const arquivo = new Gio.Menu();
    const salvar = Gio.MenuItem.new('_Salvar', 'app.salvar');
    salvar.set_attribute_value('accel', new GLib.Variant('s', '<Primary>s'));
    arquivo.append_item(salvar);
    app.set_accels_for_action('app.salvar', ['<Primary>s']);
    arquivo.append('Indisponível', 'win.desativada');
    arquivo.append('Inexistente', 'app.inexistente');
    const recentes = new Gio.Menu();
    recentes.append('Projetos', 'app.abrir::projetos');
    arquivo.append_submenu('Abrir recentes', recentes);
    barra.append_submenu('_Arquivo', arquivo);
    for (const [nome, rotulo, destino] of [['_Editar', 'Selecionar tudo', 'win.editar'],
        ['_Visualizar', 'Ampliar', 'app.ampliar'], ['_Ir', 'Pasta pessoal', 'win.ir'],
        ['_Janela', 'Nova janela', 'app.nova'], ['A_juda', 'Sobre', 'app.sobre']]) {
        const grupo = new Gio.Menu();
        grupo.append(rotulo, destino);
        if (destino === 'win.editar') {
            const opcoes = new Gio.Menu();
            opcoes.append('Mostrar régua', 'app.regua');
            opcoes.append('Lista', 'app.modo::lista');
            opcoes.append('Grade', 'app.modo::grade');
            grupo.append_section(null, opcoes);
        }
        barra.append_submenu(nome, grupo);
    }
    app.add_action(Gio.SimpleAction.new_stateful('regua', null, new GLib.Variant('b', true)));
    app.add_action(Gio.SimpleAction.new_stateful('modo', new GLib.VariantType('s'), new GLib.Variant('s', 'lista')));
    acao(app, 'salvar', () => app.active_window.set_title('Salvo'));
    acao(app, 'abrir', (_a, alvo) => app.active_window.set_title(alvo.unpack()), new GLib.VariantType('s'));
    acao(app, 'nova', () => abrir('Segunda'));
    acao(app, 'sobre', () => app.active_window.set_title('Sobre'));
    acao(app, 'ampliar', comando => comando.set_enabled(false));
    app.set_menubar(barra);
});
app.connect('activate', () => abrir('Primeira'));
app.run([]);
