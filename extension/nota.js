import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';

import {tr} from './textos.js';

const PAPEL = 'chromeos-nota';
const ATALHO = 'note-shortcut';
const ESPERA_GRAVAR = 800;
const MAXIMO = 256 * 1024;

// Um bloco de texto só, que salva sozinho num arquivo comum.
export class Nota {
    constructor(settings, {aoMudar, aoAbrir}) {
        this._settings = settings;
        this._aoMudar = aoMudar;
        this._aoAbrir = aoAbrir;
        this._botao = null;
        this._gravarId = 0;
        this._arquivo = Gio.File.new_for_path(
            GLib.build_filenamev([GLib.get_user_data_dir(), 'chromeos-shelf', 'nota.txt']));
    }

    enable() {
        this._settings.connectObject('changed::quick-note', () => this._aplicar(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._desligar();
    }

    _aplicar() {
        if (!this._settings.get_boolean('quick-note'))
            this._desligar();
        else if (!this._botao)
            this._ligar();
    }

    _ligar() {
        this._botao = new PanelMenu.Button(0.5, tr('Nota rápida'));
        this._botao.add_child(new St.Icon({icon_name: 'document-edit-symbolic', style_class: 'system-status-icon'}));

        const topo = new St.BoxLayout({style_class: 'chromeos-tote-titulo', x_expand: true});
        topo.add_child(new St.Label({text: tr('Nota rápida'), y_align: Clutter.ActorAlign.CENTER}));
        this._estado = new St.Label({
            style_class: 'chromeos-tote-detalhe', x_expand: true, y_align: Clutter.ActorAlign.CENTER,
        });
        topo.add_child(this._estado);
        const copiar = new St.Button({style_class: 'chromeos-tote-pasta', label: tr('Copiar tudo'), can_focus: true});
        copiar.connect('clicked', () => {
            St.Clipboard.get_default().set_text(St.ClipboardType.CLIPBOARD, this._campo.text);
            this._estado.text = tr('Copiada');
        });
        topo.add_child(copiar);

        this._campo = new St.Entry({
            style_class: 'chromeos-nota-campo', hint_text: tr('Escreva aqui. Salva sozinho.'),
            can_focus: true, x_expand: true,
        });
        const texto = this._campo.clutter_text;
        texto.set({
            single_line_mode: false, activatable: false, line_wrap: true, max_length: MAXIMO / 4,
        });
        texto.connect('text-changed', () => this._aoEscrever());
        texto.connect('cursor-changed', () => this._acompanhar());
        // O campo tem a altura do texto: clicar no vazio abaixo dele também escreve.
        const caixa = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL, x_expand: true, y_expand: true, reactive: true,
        });
        caixa.connect('button-press-event', () => {
            texto.grab_key_focus();
            texto.set_cursor_position(-1);
            return Clutter.EVENT_STOP;
        });
        caixa.add_child(this._campo);
        this._rolagem = new St.ScrollView({
            style_class: 'chromeos-nota-rolagem', overlay_scrollbars: true, x_expand: true, child: caixa,
        });
        const conteudo = new St.BoxLayout({
            style_class: 'chromeos-tote', orientation: Clutter.Orientation.VERTICAL,
        });
        conteudo.add_child(topo);
        conteudo.add_child(this._rolagem);

        const {menu} = this._botao;
        menu.box.add_child(conteudo);
        Main.panel.addToStatusArea(PAPEL, this._botao, 0, 'right');
        menu.connect('open-state-changed', (_m, aberto) => {
            if (aberto)
                this._abrir();
            else
                this._gravar();
        });
        Main.wm.addKeybinding(ATALHO, this._settings, Meta.KeyBindingFlags.IGNORE_AUTOREPEAT,
            Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW | Shell.ActionMode.POPUP, () => {
                if (!menu.isOpen)
                    this._aoAbrir();
                menu.toggle();
            });
        this._ler();
        this._aoMudar();
    }

    _desligar() {
        if (!this._botao)
            return;
        Main.wm.removeKeybinding(ATALHO);
        this._gravar();
        this._botao.menu.close(false);
        // Conclui o layout pendente antes de destruir o menu.
        this._botao.menu.actor.get_allocation_box();
        this._botao.destroy();
        this._botao = null;
    }

    _abrir() {
        // Outro programa pode ter mudado o arquivo.
        this._ler();
        const texto = this._campo.clutter_text;
        texto.grab_key_focus();
        texto.set_cursor_position(-1);
    }

    // Se o arquivo não pôde ser lido, a nota não é editável: escrever por cima
    // apagaria o que está nele.
    _ler() {
        let texto = '';
        let erro = '';
        try {
            const info = this._arquivo.query_info('standard::size', Gio.FileQueryInfoFlags.NONE, null);
            if (info.get_size() > MAXIMO)
                throw new Error('O arquivo nota.txt é grande demais');
            const [, conteudo] = this._arquivo.load_contents(null);
            texto = new TextDecoder('utf-8', {fatal: true}).decode(conteudo);
        } catch (e) {
            if (!e.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.NOT_FOUND)) {
                erro = tr('Não foi possível ler a nota');
                console.warn(`${erro}: ${e.message}`);
            }
        }
        this._campo.clutter_text.editable = !erro;
        this._gravado = texto;
        if (this._campo.text !== texto)
            this._campo.text = texto;
        this._estado.text = erro;
    }

    _aoEscrever() {
        if (this._campo.text === this._gravado)
            return;
        this._estado.text = '';
        this._cancelar();
        this._gravarId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, ESPERA_GRAVAR, () => {
            this._gravarId = 0;
            this._gravar();
            return GLib.SOURCE_REMOVE;
        });
    }

    _cancelar() {
        if (this._gravarId)
            GLib.source_remove(this._gravarId);
        this._gravarId = 0;
    }

    // O texto é pequeno: gravar na hora garante que nada se perde ao sair.
    _gravar() {
        this._cancelar();
        const {text} = this._campo;
        if (text === this._gravado || !this._campo.clutter_text.editable)
            return;
        try {
            GLib.mkdir_with_parents(this._arquivo.get_parent().get_path(), 0o700);
            this._arquivo.replace_contents(new TextEncoder().encode(text), null, false,
                Gio.FileCreateFlags.PRIVATE | Gio.FileCreateFlags.REPLACE_DESTINATION, null);
            this._gravado = text;
            this._estado.text = tr('Salva');
        } catch (e) {
            this._estado.text = tr('Não foi possível salvar');
            console.warn(`Nota rápida: ${e.message}`);
        }
    }

    // Mantém à vista a linha em que se escreve.
    _acompanhar() {
        const texto = this._campo.clutter_text;
        const [certo, , y, altura] = texto.position_to_coords(texto.cursor_position);
        if (!certo || !texto.mapped)
            return;
        const ajuste = this._rolagem.vadjustment;
        const topo = y + texto.get_allocation_box().y1;
        if (topo < ajuste.value)
            ajuste.value = Math.max(0, topo - altura);
        else if (topo + 2 * altura > ajuste.value + ajuste.page_size)
            ajuste.value = topo + 2 * altura - ajuste.page_size;
    }
}
