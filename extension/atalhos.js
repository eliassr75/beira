import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {getInputSourceManager} from 'resource:///org/gnome/shell/ui/status/keyboard.js';
import * as ModalDialog from 'resource:///org/gnome/shell/ui/modalDialog.js';

import {atalhoPrincipal, combina, teclasDoAtalho} from './logica.js';
import {tr} from './textos.js';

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
        return {nome, teclas: teclas.at(-1) === '1' ? [...teclas.slice(0, -1), tr('1 a 9')] : teclas};
    };
    const launcher = settings.get_boolean('super-launcher');
    const historico = settings.get_boolean('clipboard-history');

    const busca = settings.get_string('shelf-layout') === 'macos' &&
        ler(JANELAS, 'switch-input-source') === '<Super>space' && getInputSourceManager()._mruSources.length < 2;
    const grupos = [
        [tr('Barra e launcher'), [
            {nome: launcher ? tr('Abrir o launcher') : tr('Ver todas as janelas'), teclas: ['Super']},
            item(tr('Ver todos os atalhos'), null, ATALHO),
            item(historico ? tr('Histórico de cópias e emojis') : tr('Notificações e calendário'), SHELL, 'toggle-message-tray'),
            ...settings.get_boolean('quick-note') ? [item(tr('Nota rápida'), null, 'note-shortcut')] : [],
            item(tr('Copiar texto da tela'), null, 'text-shortcut'),
            numerado(tr('Abrir um app fixado na barra'), 'switch-to-application-1'),
            numerado(tr('Abrir outra janela de um app fixado'), 'open-new-window-application-1'),
            item(tr('Configurações rápidas'), SHELL, 'toggle-quick-settings'),
            item(tr('Todos os apps em tela cheia'), SHELL, 'toggle-application-view'),
            item(tr('Ir para a notificação aberta'), SHELL, 'focus-active-notification'),
        ]],
        [tr('Janelas'), [
            ...settings.get_boolean('snap-layouts') ? [item(tr('Escolher o encaixe da janela'), null, 'snap-shortcut')] : [],
            item(tr('Encaixar à esquerda'), MUTTER, 'toggle-tiled-left'),
            item(tr('Encaixar à direita'), MUTTER, 'toggle-tiled-right'),
            item(tr('Maximizar'), JANELAS, 'maximize'),
            item(tr('Maximizar ou restaurar'), JANELAS, 'toggle-maximized'),
            item(tr('Restaurar o tamanho'), JANELAS, 'unmaximize'),
            item(tr('Minimizar'), JANELAS, 'minimize'),
            item(tr('Fechar'), JANELAS, 'close'),
            ...settings.get_string('shelf-layout') === 'macos' ? [
                item(tr('Ocultar aplicativo'), null, 'mac-hide-app'),
                item(tr('Encerrar aplicativo'), null, 'mac-quit-app'),
            ] : [],
            item(tr('Mostrar a área de trabalho'), JANELAS, 'show-desktop'),
            item(tr('Alternar entre janelas'), JANELAS, 'switch-windows'),
            item(tr('Alternar entre apps'), JANELAS, 'switch-applications'),
            item(tr('Alternar entre janelas do mesmo app'), JANELAS, 'switch-group'),
            item(tr('Mover com o teclado'), JANELAS, 'begin-move'),
            item(tr('Redimensionar com o teclado'), JANELAS, 'begin-resize'),
            item(tr('Menu da janela'), JANELAS, 'activate-window-menu'),
        ]],
        [tr('Áreas de trabalho e monitores'), [
            item(tr('Área anterior'), JANELAS, 'switch-to-workspace-left'),
            item(tr('Próxima área'), JANELAS, 'switch-to-workspace-right'),
            item(tr('Levar a janela para a área anterior'), JANELAS, 'move-to-workspace-left'),
            item(tr('Levar a janela para a próxima área'), JANELAS, 'move-to-workspace-right'),
            item(tr('Levar a janela para o monitor à esquerda'), JANELAS, 'move-to-monitor-left'),
            item(tr('Levar a janela para o monitor à direita'), JANELAS, 'move-to-monitor-right'),
            item(tr('Trocar o modo dos monitores'), MUTTER, 'switch-monitor'),
        ]],
        [tr('Captura de tela'), [
            item(tr('Capturar ou gravar'), SHELL, 'show-screenshot-ui'),
            item(tr('Gravar a tela'), SHELL, 'show-screen-recording-ui'),
            item(tr('Fotografar a tela inteira'), SHELL, 'screenshot'),
            item(tr('Fotografar a janela'), SHELL, 'screenshot-window'),
        ]],
        [tr('Sistema'), [
            item(tr('Bloquear a tela'), TECLAS, 'screensaver'),
            item(tr('Sair da sessão'), TECLAS, 'logout'),
            item(tr('Abrir o terminal'), TECLAS, 'terminal'),
            item(tr('Abrir a pasta pessoal'), TECLAS, 'home'),
            item(tr('Executar um comando'), JANELAS, 'panel-run-dialog'),
            item(busca ? tr('Busca rápida') : tr('Trocar o idioma do teclado'), JANELAS, 'switch-input-source'),
            item(tr('Lupa'), TECLAS, 'magnifier'),
            item(tr('Leitor de tela'), TECLAS, 'screenreader'),
            item(tr('Ajuda'), TECLAS, 'help'),
        ]],
        [tr('Criados por você'), (fonte(TECLAS)?.get_strv('custom-keybindings') ?? []).map(path => {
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
            style_class: 'chromeos-busca', hint_text: tr('Buscar atalhos'), can_focus: true, x_expand: true,
            primary_icon: new St.Icon({icon_name: 'edit-find-symbolic', icon_size: 16}),
        });
        this._lista = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL, x_expand: true});
        this._rolagem = new St.ScrollView({
            style_class: 'chromeos-atalhos-rolagem vfade', overlay_scrollbars: true,
            x_expand: true, y_expand: true, child: this._lista,
        });
        dialogo.contentLayout.add_child(this._busca);
        dialogo.contentLayout.add_child(this._rolagem);
        dialogo.addButton({label: tr('Fechar'), action: () => dialogo.close(), key: Clutter.KEY_Escape});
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
                style_class: 'chromeos-tote-vazio', text: tr('Nenhum atalho encontrado.'), x_expand: true,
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
