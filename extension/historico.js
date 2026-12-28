import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Pango from 'gi://Pango';
import Shell from 'gi://Shell';
import St from 'gi://St';

import {ensureActorVisibleInScrollView} from 'resource:///org/gnome/shell/misc/animationUtils.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';

import {Emojis} from './emojis.js';
import {Fixados} from './fixados.js';
import {comNovoItem, resumoDoTexto} from './logica.js';
import {desenhar} from './miniatura.js';
import {tr} from './textos.js';

const PAPEL = 'chromeos-historico';
const ATALHO = 'toggle-message-tray';
const MAXIMO = 20;
const MAXIMO_IMAGENS = 5;
const TEXTO_MAXIMO = 256 * 1024;
const IMAGEM_MAXIMA = 8 * 1024 * 1024;
// Os gerenciadores de senha marcam assim o que não deve ser guardado.
const SECRETO = 'x-kde-passwordManagerHint';
const TIPOS_DE_TEXTO = ['text/plain;charset=utf-8', 'UTF8_STRING', 'text/plain', 'STRING'];
const TERMINAL = /term|ptyxis|kgx|console|konsole|alacritty|kitty|tilix|ghostty|foot/i;
const ESPERA_COLAR = 120;
const {CLIPBOARD} = St.ClipboardType;

// O bloqueio de tela desativa a extensão; o histórico espera aqui, só na memória.
let guardados = [];

const decodificar = bytes => new TextDecoder().decode(bytes.toArray());

// Histórico da área de transferência. Só o que for fixado é gravado em disco.
export class Historico {
    constructor(settings, {aoMudar, aoAbrir}) {
        this._settings = settings;
        this._aoMudar = aoMudar;
        this._aoAbrir = aoAbrir;
        this._botao = null;
        this._itens = [];
        this._fixados = new Fixados();
        this._linhas = [];
        this._colarId = 0;
    }

    enable() {
        this._settings.connectObject('changed::clipboard-history', () => this._aplicar(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        guardados = Main.sessionMode.isLocked ? this._itens : [];
        this._desligar();
    }

    _aplicar() {
        if (!this._settings.get_boolean('clipboard-history'))
            this._desligar();
        else if (!this._botao)
            this._ligar();
    }

    _ligar() {
        this._itens = guardados;
        guardados = [];
        const fixados = this._fixados = new Fixados();
        fixados.carregar().then(() => {
            if (this._fixados === fixados && this._botao?.menu.isOpen)
                this._mostrar();
        }).catch(e => console.warn(`Itens fixados: ${e.message}`));
        this._leitura = new Gio.Cancellable();
        this._imagens = new Gio.Cancellable();
        this._criarBotao();
        global.display.get_selection().connectObject('owner-changed', (_s, tipo) => {
            if (tipo === Meta.SelectionType.SELECTION_CLIPBOARD)
                this._ler();
        }, this);
        this._trocarAtalho((_display, _janela, evento) => this._aoAtalho(evento));
    }

    _desligar() {
        if (!this._botao)
            return;
        global.display.get_selection().disconnectObject(this);
        this._trocarAtalho(() => Main.wm._toggleCalendar());
        this._leitura.cancel();
        this._imagens.cancel();
        if (this._colarId)
            GLib.source_remove(this._colarId);
        this._colarId = 0;
        this._teclado = null;
        this._botao.menu.close(false);
        // Conclui o layout pendente antes de destruir o menu.
        this._botao.menu.actor.get_allocation_box();
        this._emojis.fechar();
        this._botao.destroy();
        this._botao = null;
        this._emojis = null;
        this._itens = [];
        this._linhas = [];
    }

    // Super+V e Super+M são o mesmo atalho no GNOME: só o V muda.
    _trocarAtalho(acao) {
        Main.wm.removeKeybinding(ATALHO);
        Main.wm.addKeybinding(ATALHO,
            new Gio.Settings({schema_id: 'org.gnome.shell.keybindings'}),
            Meta.KeyBindingFlags.IGNORE_AUTOREPEAT,
            Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW | Shell.ActionMode.POPUP,
            acao);
    }

    _aoAtalho(evento) {
        const tecla = evento?.get_key_symbol();
        if (tecla !== Clutter.KEY_v && tecla !== Clutter.KEY_V) {
            Main.wm._toggleCalendar();
            return;
        }
        if (!this._botao.menu.isOpen)
            this._aoAbrir();
        this._botao.menu.toggle();
    }

    _tipos() {
        return global.display.get_selection().get_mimetypes(Meta.SelectionType.SELECTION_CLIPBOARD);
    }

    async _ler() {
        // Uma cópia nova torna a leitura anterior inútil.
        this._leitura.cancel();
        const leitura = this._leitura = new Gio.Cancellable();
        const tipos = this._tipos();
        if (tipos.includes(SECRETO))
            return;
        try {
            const item = await this._lerItem(tipos, leitura);
            // Um emoji recém-colado só passa pela área de transferência.
            const emoji = item?.tipo === 'texto' && item.texto === this._emojiColado;
            if (item && !emoji && !leitura.is_cancelled())
                this._acrescentar(item);
        } catch (e) {
            if (!leitura.is_cancelled())
                console.warn(`Cópia fora do histórico: ${e.message}`);
        }
    }

    async _lerItem(tipos, leitura) {
        if (tipos.includes('text/uri-list')) {
            const bytes = await this._receber('text/uri-list', TEXTO_MAXIMO, leitura);
            const lista = bytes ? decodificar(bytes) : '';
            const enderecos = lista.split(/\r?\n/).filter(l => l && !l.startsWith('#'));
            // De um arquivo, a cópia traz só o endereço, nunca o conteúdo.
            if (enderecos.length && enderecos.every(e => e.startsWith('file://'))) {
                const nomes = enderecos.map(e => Gio.File.new_for_uri(e).get_basename());
                return {tipo: 'arquivo', texto: nomes.join(', '), bytes, mime: 'text/uri-list', chave: lista};
            }
        }
        const deTexto = TIPOS_DE_TEXTO.find(t => tipos.includes(t));
        if (deTexto) {
            const bytes = await this._receber(deTexto, TEXTO_MAXIMO, leitura);
            const texto = bytes ? decodificar(bytes) : '';
            return texto.trim() ? {tipo: 'texto', texto, chave: texto} : null;
        }
        if (tipos.includes('image/png')) {
            const bytes = await this._receber('image/png', IMAGEM_MAXIMA, leitura);
            if (bytes) {
                const chave = GLib.compute_checksum_for_bytes(GLib.ChecksumType.SHA256, bytes);
                return {tipo: 'imagem', bytes, mime: 'image/png', chave};
            }
        }
        return null;
    }

    // Lê no máximo um byte além do limite, por maior que seja a cópia, e devolve
    // null se passar dele. O St.Clipboard leria tudo, e os dados que ele entrega
    // não podem ser guardados: são liberados logo depois.
    _receber(tipo, limite, leitura) {
        const saida = Gio.MemoryOutputStream.new_resizable();
        const selecao = global.display.get_selection();
        return new Promise((resolve, reject) => {
            selecao.transfer_async(Meta.SelectionType.SELECTION_CLIPBOARD, tipo, limite + 1,
                saida, leitura, (_origem, res) => {
                    try {
                        selecao.transfer_finish(res);
                        saida.close(null);
                        const tamanho = saida.get_data_size();
                        resolve(tamanho > 0 && tamanho <= limite ? saida.steal_as_bytes() : null);
                    } catch (e) {
                        reject(e);
                    }
                });
        });
    }

    _acrescentar(item) {
        if (this._fixados.tem(item))
            return;
        this._itens = comNovoItem(this._itens, item, MAXIMO, MAXIMO_IMAGENS);
        if (this._botao?.menu.isOpen)
            this._mostrar();
    }

    _criarBotao() {
        this._botao = new PanelMenu.Button(0.5, tr('Histórico de cópias'));
        this._botao.add_child(new St.Icon({
            icon_name: 'edit-paste-symbolic', style_class: 'system-status-icon',
        }));

        const topo = new St.BoxLayout({style_class: 'chromeos-tote-titulo', x_expand: true});
        this._abas = [tr('Copiados'), 'Emojis'].map((label, i) => {
            const aba = new St.Button({
                style_class: 'chromeos-tote-pasta chromeos-aba', label, can_focus: true, toggle_mode: true,
            });
            aba.connect('clicked', () => this._irPara(i));
            topo.add_child(aba);
            return aba;
        });
        topo.add_child(new St.Widget({x_expand: true}));
        this._limparBotao = new St.Button({
            style_class: 'chromeos-tote-pasta', label: tr('Limpar'), can_focus: true,
        });
        this._limparBotao.connect('clicked', () => {
            this._itens = [];
            this._mostrar();
        });
        topo.add_child(this._limparBotao);

        this._vazio = new St.Label({
            style_class: 'chromeos-tote-vazio', text: tr('O que você copiar aparece aqui.'),
        });
        this._lista = new St.BoxLayout({
            style_class: 'chromeos-tote-lista', orientation: Clutter.Orientation.VERTICAL, x_expand: true,
        });
        this._rolagem = new St.ScrollView({
            style_class: 'chromeos-historico-rolagem', overlay_scrollbars: true, child: this._lista,
        });
        const conteudo = new St.BoxLayout({
            style_class: 'chromeos-tote', orientation: Clutter.Orientation.VERTICAL,
        });
        conteudo.add_child(topo);
        conteudo.add_child(this._vazio);
        conteudo.add_child(this._rolagem);
        this._emojis = new Emojis(this._settings, emoji => {
            this._emojiColado = emoji;
            this._usar({tipo: 'texto', texto: emoji});
        });
        conteudo.add_child(this._emojis.ator);

        const {menu} = this._botao;
        menu.box.add_child(conteudo);
        menu.actor.connect('captured-event', (_a, evento) => this._aoTeclar(evento));
        Main.panel.addToStatusArea(PAPEL, this._botao, 0, 'right');
        menu.connect('open-state-changed', (_menu, aberto) => {
            if (!aberto) {
                this._emojis.fechar();
                return;
            }
            this._irPara(0);
            this._rolagem.vadjustment.value = 0;
        });
        this._aoMudar();
    }

    _irPara(aba) {
        this._aba = aba;
        this._abas.forEach((botao, i) => (botao.checked = i === aba));
        if (aba === 0) {
            this._emojis.fechar();
            this._mostrar();
        } else {
            this._vazio.hide();
            this._rolagem.hide();
            this._limparBotao.hide();
            this._emojis.abrir();
        }
    }

    _mostrar(selecionado = 0) {
        if (this._aba !== 0)
            return;
        this._lista.destroy_all_children();
        const fixados = this._fixados.itens;
        this._linhas = [...fixados, ...this._itens].map(item => this._linha(item));
        this._linhas.forEach(({ator}, i) => {
            const titulo = fixados.length ? {0: tr('Fixados'), [fixados.length]: tr('Recentes')}[i] : null;
            if (titulo)
                this._lista.add_child(new St.Label({style_class: 'chromeos-tote-titulo', text: titulo}));
            this._lista.add_child(ator);
        });
        const vazio = this._linhas.length === 0;
        this._vazio.visible = vazio;
        this._rolagem.visible = !vazio;
        this._limparBotao.visible = this._itens.length > 0;
        const linha = this._linhas[Math.min(selecionado, this._linhas.length - 1)];
        (linha?.abrir ?? this._botao.menu.actor).grab_key_focus();
    }

    _linha(item) {
        const abrir = new St.Button({
            style_class: 'chromeos-tote-arquivo', can_focus: true, x_expand: true,
        });
        if (item.tipo === 'imagem') {
            const imagem = new Clutter.Actor({x_align: Clutter.ActorAlign.START, x_expand: true});
            abrir.child = imagem;
            abrir.accessible_name = tr('Imagem');
            desenhar(imagem, Gio.MemoryInputStream.new_from_bytes(item.bytes), 200, 90, this._imagens)
                .catch(e => {
                    if (!e.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                        console.warn(`Miniatura da cópia indisponível: ${e.message}`);
                });
        } else {
            const texto = new St.Label({
                text: resumoDoTexto(item.texto), x_expand: true, y_align: Clutter.ActorAlign.CENTER,
            });
            texto.clutter_text.set({
                line_wrap: item.tipo === 'texto',
                line_wrap_mode: Pango.WrapMode.WORD_CHAR,
                ellipsize: Pango.EllipsizeMode.END,
            });
            const linha = new St.BoxLayout({style_class: 'chromeos-tote-linha', x_expand: true});
            if (item.tipo === 'arquivo')
                linha.add_child(new St.Icon({icon_name: 'text-x-generic-symbolic', icon_size: 16}));
            linha.add_child(texto);
            abrir.child = linha;
            abrir.label_actor = texto;
        }
        abrir.connect('clicked', () => this._usar(item));
        abrir.connect('key-focus-in', () => ensureActorVisibleInScrollView(this._rolagem, abrir));

        const remover = new St.Button({
            style_class: 'chromeos-tote-acao', accessible_name: tr('Remover do histórico'),
            y_align: Clutter.ActorAlign.CENTER,
            child: new St.Icon({icon_name: 'window-close-symbolic', icon_size: 14}),
        });
        remover.connect('clicked', () => this._remover(item));
        const ator = new St.BoxLayout({style_class: 'chromeos-tote-item', x_expand: true});
        ator.add_child(abrir);
        const fixar = item.tipo === 'imagem' ? null : this._botaoFixar(item);
        if (fixar)
            ator.add_child(fixar);
        ator.add_child(remover);
        return {ator, abrir, fixar, remover, item};
    }

    _botaoFixar(item) {
        const fixado = this._fixados.itens.includes(item);
        const botao = new St.Button({
            style_class: 'chromeos-tote-acao', accessible_name: fixado ? tr('Desafixar') : tr('Fixar'),
            y_align: Clutter.ActorAlign.CENTER,
            child: new St.Icon({icon_name: 'view-pin-symbolic', icon_size: 14}),
        });
        if (fixado)
            botao.add_style_class_name('fixado');
        botao.connect('clicked', () => this._fixar(item));
        return botao;
    }

    _fixar(item) {
        if (item.tipo === 'imagem')
            return;
        if (this._fixados.itens.includes(item)) {
            this._fixados.remover(item);
            this._itens = comNovoItem(this._itens, item, MAXIMO, MAXIMO_IMAGENS);
        } else {
            this._itens = this._itens.filter(i => i !== item);
            this._fixados.adicionar(item);
        }
        if (this._botao.menu.isOpen) {
            const linhas = [...this._fixados.itens, ...this._itens];
            this._mostrar(linhas.findIndex(i => i.tipo === item.tipo && i.chave === item.chave));
        }
    }

    _remover(item) {
        const posicao = [...this._fixados.itens, ...this._itens].indexOf(item);
        if (this._fixados.itens.includes(item))
            this._fixados.remover(item);
        else
            this._itens = this._itens.filter(i => i !== item);
        this._mostrar(posicao);
    }

    _aoTeclar(evento) {
        if (evento.type() !== Clutter.EventType.KEY_PRESS)
            return Clutter.EVENT_PROPAGATE;
        if (this._aba === 1)
            return this._emojis.aoTeclar(evento);
        if (!this._linhas.length)
            return Clutter.EVENT_PROPAGATE;
        const foco = global.stage.get_key_focus();
        const atual = this._linhas.findIndex(l => l.abrir === foco);
        switch (evento.get_key_symbol()) {
        case Clutter.KEY_Down:
            this._linhas[Math.min(atual + 1, this._linhas.length - 1)].abrir.grab_key_focus();
            return Clutter.EVENT_STOP;
        case Clutter.KEY_Up:
            this._linhas[Math.max(atual - 1, 0)].abrir.grab_key_focus();
            return Clutter.EVENT_STOP;
        case Clutter.KEY_Delete:
            if (atual >= 0)
                this._remover(this._linhas[atual].item);
            return Clutter.EVENT_STOP;
        case Clutter.KEY_p:
        case Clutter.KEY_P:
            if (atual >= 0)
                this._fixar(this._linhas[atual].item);
            return Clutter.EVENT_STOP;
        default:
            return Clutter.EVENT_PROPAGATE;
        }
    }

    _usar(item) {
        const area = St.Clipboard.get_default();
        if (item.tipo === 'texto')
            area.set_text(CLIPBOARD, item.texto);
        else
            area.set_content(CLIPBOARD, item.mime ?? 'text/uri-list',
                item.bytes ?? new GLib.Bytes(new TextEncoder().encode(item.chave)));
        this._botao.menu.close();

        // Espera o foco voltar ao app para colar nele.
        if (this._colarId)
            GLib.source_remove(this._colarId);
        this._colarId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, ESPERA_COLAR, () => {
            this._colarId = 0;
            this._colar();
            return GLib.SOURCE_REMOVE;
        });
    }

    _colar() {
        const janela = global.display.focus_window;
        if (!janela || Main.overview.visible || Main.modalCount > 0)
            return;
        this._teclado ??= global.stage.context.get_backend().get_default_seat()
            .create_virtual_device(Clutter.InputDeviceType.KEYBOARD_DEVICE);
        const teclas = [Clutter.KEY_Control_L];
        if (TERMINAL.test(janela.get_wm_class() ?? ''))
            teclas.push(Clutter.KEY_Shift_L);
        teclas.push(Clutter.KEY_v);
        const enviar = (tecla, estado) =>
            this._teclado.notify_keyval(GLib.get_monotonic_time(), tecla, estado);
        teclas.forEach(t => enviar(t, Clutter.KeyState.PRESSED));
        teclas.reverse().forEach(t => enviar(t, Clutter.KeyState.RELEASED));
    }
}
