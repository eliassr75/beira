import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';

import {desligarSons, ligarSons, sonsLigados} from './sons.js';
import {tr} from './textos.js';
import {DO_TEMA, escolher, fonteEmUso, iconesEmUso, temasDeIcones} from './visual.js';

const FONTES = ['Ubuntu Sans', 'Ubuntu', 'Inter', 'Adwaita Sans', 'Cantarell', 'Google Sans Flex'];
const NOMES = {chromeos: 'ChromeOS', macos: 'macOS'};
const FUNDOS = ['beira-claro.svg', 'beira-escuro.svg'];

function lista(title, subtitle, opcoes, ler, gravar) {
    const linha = new Adw.ComboRow({title, subtitle, model: Gtk.StringList.new(opcoes)});
    let lendo = false;
    const mostrar = () => {
        lendo = true;
        const i = opcoes.indexOf(ler());
        linha.selected = i < 0 ? Gtk.INVALID_LIST_POSITION : i;
        lendo = false;
    };
    linha.connect('notify::selected', () => {
        if (!lendo && opcoes[linha.selected])
            gravar(opcoes[linha.selected]);
    });
    mostrar();
    return [linha, mostrar];
}

function cursores() {
    const pastas = [GLib.build_filenamev([GLib.get_user_data_dir(), 'icons']),
        GLib.build_filenamev([GLib.get_home_dir(), '.icons']),
        ...GLib.get_system_data_dirs().map(d => `${d}/icons`)];
    const nomes = new Set();
    for (const pasta of pastas) {
        let itens;
        try {
            itens = Gio.File.new_for_path(pasta).enumerate_children('standard::name', Gio.FileQueryInfoFlags.NONE, null);
        } catch {
            // Nem todas existem.
            continue;
        }
        for (const info of itens) {
            if (GLib.file_test(`${pasta}/${info.get_name()}/cursors`, GLib.FileTest.IS_DIR))
                nomes.add(info.get_name());
        }
    }
    return [...nomes].sort();
}

// Os fundos vão para a pasta da pessoa: continuam lá se a Beira sair.
function usarFundos(origem) {
    const destino = GLib.build_filenamev([GLib.get_user_data_dir(), 'backgrounds', 'beira']);
    GLib.mkdir_with_parents(destino, 0o755);
    const uris = FUNDOS.map(nome => {
        const para = Gio.File.new_for_path(`${destino}/${nome}`);
        origem.get_child('fundos').get_child(nome).copy(para, Gio.FileCopyFlags.OVERWRITE, null, null);
        return para.get_uri();
    });
    const fundo = new Gio.Settings({schema_id: 'org.gnome.desktop.background'});
    const antes = ['picture-uri', 'picture-uri-dark'].map(c => fundo.get_string(c));
    fundo.set_string('picture-uri', uris[0]);
    fundo.set_string('picture-uri-dark', uris[1]);
    return () => ['picture-uri', 'picture-uri-dark'].forEach((c, i) => fundo.set_string(c, antes[i]));
}

// Fonte ou ícones do tema em uso. O que combina com ele vem primeiro, mesmo que ainda precise ser baixado.
function escolhaDoTema(settings, window, extras, {tipo, title, instalados, emUso, tamanho}) {
    const linha = new Adw.ComboRow({title});
    let opcoes = [], mostrando = false;
    const mostrar = () => {
        const doTema = DO_TEMA[settings.get_string('shelf-layout')][tipo];
        const tem = instalados();
        const atual = emUso();
        opcoes = [...new Set([...tem.includes(doTema) || extras.baixarVisual ? [doTema] : [],
            ...tem.includes(atual) || !atual ? [] : [atual], ...tem])];
        mostrando = true;
        linha.model = Gtk.StringList.new(opcoes.map(nome => nome !== doTema ? nome
            : tem.includes(nome) ? tr('{} (combina)', nome) : tr('{} (baixar)', nome)));
        linha.selected = opcoes.indexOf(atual);
        mostrando = false;
        linha.subtitle = atual === doTema ? tr('Combina com o tema {}.', NOMES[settings.get_string('shelf-layout')])
            : tem.includes(doTema) ? tr('{} é a que combina com este tema.', doTema)
                : extras.baixarVisual ? tr('{} combina com este tema. Na primeira vez, baixa {}.', doTema, tamanho[settings.get_string('shelf-layout')])
                    : tr('Para combinar com este tema, instale {}.', doTema);
    };
    linha.connect('notify::selected', () => {
        const nome = opcoes[linha.selected];
        if (mostrando || !nome || nome === emUso())
            return;
        if (instalados().includes(nome)) {
            escolher(settings, tipo, nome);
            mostrar();
            return;
        }
        linha.sensitive = false;
        linha.subtitle = tr('Baixando…');
        extras.baixarVisual(tipo, settings.get_string('shelf-layout'), erro => {
            linha.sensitive = true;
            if (erro === null)
                escolher(settings, tipo, nome);
            mostrar();
            if (erro !== null)
                window.add_toast(new Adw.Toast({title: tr('Não deu certo: {}', erro), use_markup: false}));
        });
    });
    mostrar();
    return [linha, mostrar];
}

export function grupoDoTema(settings, window, extras) {
    const grupo = new Adw.PreferencesGroup({title: tr('Fonte e ícones')});
    const desktop = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
    const familias = () => {
        const todas = window.get_pango_context().list_families().map(f => f.get_name());
        return FONTES.filter(f => todas.includes(f));
    };
    const linhas = [
        escolhaDoTema(settings, window, extras, {
            tipo: 'fonte', title: tr('Fonte'), instalados: familias, emUso: () => fonteEmUso(desktop),
            tamanho: {chromeos: '4 MB', macos: '1 MB'},
        }),
        escolhaDoTema(settings, window, extras, {
            tipo: 'icones', title: tr('Ícones'), instalados: temasDeIcones, emUso: () => iconesEmUso(desktop),
            tamanho: {chromeos: '12 MB', macos: '8 MB'},
        }),
    ];
    linhas.forEach(([linha]) => grupo.add(linha));
    const uniformes = new Adw.SwitchRow({
        title: tr('Ícones uniformes'),
        subtitle: tr('Mesmo tamanho e contorno na dock e no launcher. Apps sem ícone ganham a inicial do nome.'),
    });
    settings.bind('uniform-icons', uniformes, 'active', Gio.SettingsBindFlags.DEFAULT);
    grupo.add(uniformes);
    const atualizar = () => {
        grupo.description = tr('Mudam o sistema todo. Cada tema da Beira guarda os seus; estes são os do {}.',
            NOMES[settings.get_string('shelf-layout')]);
        linhas.forEach(([, mostrar]) => mostrar());
    };
    settings.connect('changed::shelf-layout', atualizar);
    desktop.connect('changed::font-name', atualizar);
    desktop.connect('changed::icon-theme', atualizar);
    window._doTema = desktop;
    atualizar();
    return grupo;
}

export function grupoDeAparencia(settings, window, origem) {
    const grupo = new Adw.PreferencesGroup({
        title: tr('Cursor, sons e papel de parede'),
        description: tr('Mudam o sistema todo, não só a Beira.'),
    });
    const interfaceDoGnome = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
    window._aparencia = interfaceDoGnome;

    const [cursor, mostrarCursor] = lista(tr('Cursor'), '', cursores(),
        () => interfaceDoGnome.get_string('cursor-theme'), nome => interfaceDoGnome.set_string('cursor-theme', nome));
    interfaceDoGnome.connect('changed::cursor-theme', mostrarCursor);
    grupo.add(cursor);

    const sons = new Adw.SwitchRow({
        title: tr('Sons da Beira'), subtitle: tr('Desligar devolve os sons de antes.'), active: sonsLigados(),
    });
    sons.connect('notify::active', () => (sons.active ? ligarSons : desligarSons)(settings));
    grupo.add(sons);

    const fundo = new Adw.ActionRow({
        title: tr('Papel de parede da Beira'), subtitle: tr('Um para o estilo claro e outro para o escuro.'),
    });
    const usar = new Gtk.Button({label: tr('Usar'), valign: Gtk.Align.CENTER});
    usar.connect('clicked', () => {
        const desfazer = usarFundos(origem);
        const aviso = new Adw.Toast({title: tr('Papel de parede trocado'), button_label: tr('Desfazer')});
        aviso.connect('button-clicked', desfazer);
        window.add_toast(aviso);
    });
    fundo.add_suffix(usar);
    grupo.add(fundo);
    return grupo;
}
