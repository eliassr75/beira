import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as ModalDialog from 'resource:///org/gnome/shell/ui/modalDialog.js';

import {atalhoPrincipal, combina, teclasDoAtalho} from './logica.js';

const ATALHO = 'keys-shortcut';
const JANELAS = 'org.gnome.desktop.wm.keybindings';
const SHELL = 'org.gnome.shell.keybindings';
const MUTTER = 'org.gnome.mutter.keybindings';
const TECLAS = 'org.gnome.settings-daemon.plugins.media-keys';
const PASSO = 60;

// Lê as combinações em uso: as que a pessoa mudou aparecem como estão, e as
// que ela desligou não aparecem.
function listar(settings) {
    const fontes = new Map();
    const fonte = id => {
        if (!fontes.has(id)) {
            const esquema = Gio.SettingsSchemaSource.get_default().lookup(id, true);
            fontes.set(id, esquema && new Gio.Settings({settings_schema: esquema}));
        }
        return fontes.get(id);
    };
    const ler = (id, chave) => {
        const s = id ? fonte(id) : settings;
        return s?.settings_schema.has_key(chave) ? atalhoPrincipal(s.get_strv(chave)) : null;
    };
    const item = (nome, id, chave) => ({nome, teclas: teclasDoAtalho(ler(id, chave) ?? '')});
    // Os nove primeiros apps são nove atalhos iguais, menos no número.
    const numerado = (nome, chave) => {
        const {teclas} = item(nome, SHELL, chave);
        return {nome, teclas: teclas.at(-1) === '1' ? [...teclas.slice(0, -1), '1 a 9'] : teclas};
    };
    const launcher = settings.get_boolean('super-launcher');
    const historico = settings.get_boolean('clipboard-history');

    const grupos = [
        ['Barra e launcher', [
            {nome: launcher ? 'Abrir o launcher' : 'Ver todas as janelas', teclas: ['Super']},
            item('Ver todos os atalhos', null, ATALHO),
            item(historico ? 'Histórico de cópias e emojis' : 'Notificações e calendário', SHELL, 'toggle-message-tray'),
            ...settings.get_boolean('quick-note') ? [item('Nota rápida', null, 'note-shortcut')] : [],
            item('Copiar texto da tela', null, 'text-shortcut'),
            numerado('Abrir um app fixado na barra', 'switch-to-application-1'),
            numerado('Abrir outra janela de um app fixado', 'open-new-window-application-1'),
            item('Configurações rápidas', SHELL, 'toggle-quick-settings'),
            item('Todos os apps em tela cheia', SHELL, 'toggle-application-view'),
            item('Ir para a notificação aberta', SHELL, 'focus-active-notification'),
        ]],
        ['Janelas', [
            ...settings.get_boolean('snap-layouts') ? [item('Escolher o encaixe da janela', null, 'snap-shortcut')] : [],
            item('Encaixar à esquerda', MUTTER, 'toggle-tiled-left'),
            item('Encaixar à direita', MUTTER, 'toggle-tiled-right'),
            item('Maximizar', JANELAS, 'maximize'),
            item('Maximizar ou restaurar', JANELAS, 'toggle-maximized'),
            item('Restaurar o tamanho', JANELAS, 'unmaximize'),
            item('Minimizar', JANELAS, 'minimize'),
            item('Fechar', JANELAS, 'close'),
            item('Mostrar a área de trabalho', JANELAS, 'show-desktop'),
            item('Alternar entre janelas', JANELAS, 'switch-windows'),
            item('Alternar entre apps', JANELAS, 'switch-applications'),
            item('Alternar entre janelas do mesmo app', JANELAS, 'switch-group'),
            item('Mover com o teclado', JANELAS, 'begin-move'),
            item('Redimensionar com o teclado', JANELAS, 'begin-resize'),
            item('Menu da janela', JANELAS, 'activate-window-menu'),
        ]],
        ['Áreas de trabalho e monitores', [
            item('Área anterior', JANELAS, 'switch-to-workspace-left'),
            item('Próxima área', JANELAS, 'switch-to-workspace-right'),
            item('Levar a janela para a área anterior', JANELAS, 'move-to-workspace-left'),
            item('Levar a janela para a próxima área', JANELAS, 'move-to-workspace-right'),
            item('Levar a janela para o monitor à esquerda', JANELAS, 'move-to-monitor-left'),
            item('Levar a janela para o monitor à direita', JANELAS, 'move-to-monitor-right'),
            item('Trocar o modo dos monitores', MUTTER, 'switch-monitor'),
        ]],
        ['Captura de tela', [
            item('Capturar ou gravar', SHELL, 'show-screenshot-ui'),
            item('Gravar a tela', SHELL, 'show-screen-recording-ui'),
            item('Fotografar a tela inteira', SHELL, 'screenshot'),
            item('Fotografar a janela', SHELL, 'screenshot-window'),
        ]],
        ['Sistema', [
            item('Bloquear a tela', TECLAS, 'screensaver'),
            item('Sair da sessão', TECLAS, 'logout'),
            item('Abrir o terminal', TECLAS, 'terminal'),
            item('Abrir a pasta pessoal', TECLAS, 'home'),
            item('Executar um comando', JANELAS, 'panel-run-dialog'),
            item('Trocar o idioma do teclado', JANELAS, 'switch-input-source'),
            item('Lupa', TECLAS, 'magnifier'),
            item('Leitor de tela', TECLAS, 'screenreader'),
            item('Ajuda', TECLAS, 'help'),
        ]],
        ['Criados por você', (fonte(TECLAS)?.get_strv('custom-keybindings') ?? []).map(path => {
            const s = new Gio.Settings({schema_id: `${TECLAS}.custom-keybinding`, path});
            return {nome: s.get_string('name'), teclas: teclasDoAtalho(s.get_string('binding'))};
        })],
    ];
    return grupos.map(([titulo, itens]) => ({titulo, itens: itens.filter(i => i.nome && i.teclas.length)}))
        .filter(g => g.itens.length);
}

// Todos os atalhos numa tela só, com busca.
export class Atalhos {
    constructor(settings) {
        this._settings = settings;
        this._dialogo = null;
    }

    enable() {
        Main.wm.addKeybinding(ATALHO, this._settings, Meta.KeyBindingFlags.IGNORE_AUTOREPEAT,
            Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW, () => this.abrir());
    }

    disable() {
        Main.wm.removeKeybinding(ATALHO);
        this._dialogo?.destroy();
    }

    abrir() {
        if (this._dialogo)
            return;
        const dialogo = new ModalDialog.ModalDialog({styleClass: 'chromeos-atalhos', destroyOnClose: true});
        this._dialogo = dialogo;
        dialogo.connect('destroy', () => (this._dialogo = null));

        this._busca = new St.Entry({
            style_class: 'chromeos-busca', hint_text: 'Buscar atalhos', can_focus: true, x_expand: true,
            primary_icon: new St.Icon({icon_name: 'edit-find-symbolic', icon_size: 16}),
        });
        this._lista = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL, x_expand: true});
        this._rolagem = new St.ScrollView({
            style_class: 'chromeos-atalhos-rolagem vfade', overlay_scrollbars: true,
            x_expand: true, y_expand: true, child: this._lista,
        });
        dialogo.contentLayout.add_child(this._busca);
        dialogo.contentLayout.add_child(this._rolagem);
        dialogo.addButton({label: 'Fechar', action: () => dialogo.close(), key: Clutter.KEY_Escape});
        dialogo.setInitialKeyFocus(this._busca.clutter_text);

        this._grupos = listar(this._settings);
        this._busca.clutter_text.connect('text-changed', () => this._mostrar());
        this._busca.clutter_text.connect('key-press-event', (_a, evento) => this._rolar(evento));
        this._mostrar();
        dialogo.open();
    }

    _rolar(evento) {
        const passos = {
            [Clutter.KEY_Up]: -PASSO, [Clutter.KEY_Down]: PASSO,
            [Clutter.KEY_Page_Up]: -this._rolagem.height, [Clutter.KEY_Page_Down]: this._rolagem.height,
        };
        const passo = passos[evento.get_key_symbol()];
        if (!passo)
            return Clutter.EVENT_PROPAGATE;
        this._rolagem.vadjustment.value += passo;
        return Clutter.EVENT_STOP;
    }

    _mostrar() {
        const busca = this._busca.text.trim();
        this._lista.destroy_all_children();
        for (const {titulo, itens} of this._grupos) {
            const achados = busca
                ? itens.filter(i => combina(`${titulo} ${i.nome} ${i.teclas.join(' ')}`, busca)) : itens;
            if (!achados.length)
                continue;
            this._lista.add_child(new St.Label({style_class: 'chromeos-painel-titulo', text: titulo}));
            achados.forEach(i => this._lista.add_child(this._linha(i)));
        }
        if (!this._lista.get_n_children()) {
            this._lista.add_child(new St.Label({
                style_class: 'chromeos-tote-vazio', text: 'Nenhum atalho encontrado.', x_expand: true,
            }));
        }
        this._rolagem.vadjustment.value = 0;
    }

    _linha({nome, teclas}) {
        const linha = new St.BoxLayout({style_class: 'chromeos-atalho', x_expand: true});
        linha.add_child(new St.Label({text: nome, x_expand: true, y_align: Clutter.ActorAlign.CENTER}));
        teclas.forEach(t => linha.add_child(new St.Label({
            style_class: 'chromeos-tecla', text: t, y_align: Clutter.ActorAlign.CENTER,
        })));
        return linha;
    }
}
