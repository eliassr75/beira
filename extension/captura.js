import Clutter from 'gi://Clutter';
import Gettext from 'gettext';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {desenhar} from './miniatura.js';
import {tr} from './textos.js';

const LARGURA = 240;
const ALTURA = 150;
const DURACAO = 7000;
const ANIMACAO = 150;
const FOLGA = 16;

// Depois de capturar a tela, mostra a imagem no canto com o que dá para fazer.
export class Captura {
    constructor(settings, texto) {
        this._settings = settings;
        this._texto = texto;
        this._caixa = null;
        this._id = 0;
    }

    enable() {
        Main.screenshotUI.connectObject('screenshot-taken', (_ui, arquivo) => {
            if (!this._settings.get_boolean('capture-thumbnail'))
                return;
            this._tirarAvisoDoGnome();
            this.mostrar(arquivo).catch(e => logError(e, 'Beira: não foi possível mostrar a captura'));
        }, this);
        Main.layoutManager.connectObject('monitors-changed', () => this.fechar(), this);
    }

    disable() {
        Main.screenshotUI.disconnectObject(this);
        Main.layoutManager.disconnectObject(this);
        this.fechar();
    }

    // A miniatura diz o mesmo que ele.
    _tirarAvisoDoGnome() {
        const titulo = Gettext.dgettext('gnome-shell', 'Screenshot captured');
        Main.messageTray.getSources().flatMap(fonte => fonte.notifications)
            .filter(aviso => aviso.title === titulo && aviso.gicon instanceof St.ImageContent)
            .forEach(aviso => aviso.destroy());
    }

    async mostrar(arquivo) {
        this.fechar();
        const leitura = new Gio.Cancellable();
        this._leitura = leitura;
        const imagem = new St.Widget();
        const fluxo = arquivo.read(leitura);
        try {
            await desenhar(imagem, fluxo, LARGURA, ALTURA, leitura);
        } catch (e) {
            if (!leitura.is_cancelled())
                throw e;
        } finally {
            fluxo.close(null);
        }
        if (leitura.is_cancelled()) {
            imagem.destroy();
            return;
        }
        this._montar(arquivo, imagem);
    }

    _montar(arquivo, imagem) {
        const caixa = new St.BoxLayout({
            style_class: 'chromeos-captura', orientation: Clutter.Orientation.VERTICAL,
            reactive: true, track_hover: true,
        });
        const topo = new St.BoxLayout({style_class: 'chromeos-captura-topo'});
        topo.add_child(new St.Label({
            text: tr('Captura copiada'), x_expand: true, y_align: Clutter.ActorAlign.CENTER,
        }));
        topo.add_child(this._botao('window-close-symbolic', tr('Fechar'), () => {}));
        caixa.add_child(topo);

        imagem.set({x_align: Clutter.ActorAlign.CENTER});
        const abrir = () => Gio.AppInfo.launch_default_for_uri(arquivo.get_uri(), global.create_app_launch_context(0, -1));
        const quadro = new St.Button({
            style_class: 'chromeos-captura-imagem', child: imagem, accessible_name: tr('Abrir captura'), can_focus: true,
        });
        quadro.connect('clicked', () => this._fazer(abrir));
        caixa.add_child(quadro);

        const acoes = new St.BoxLayout({
            style_class: 'chromeos-captura-acoes', x_align: Clutter.ActorAlign.CENTER,
        });
        [
            ['document-open-symbolic', tr('Abrir'), abrir],
            ['insert-text-symbolic', tr('Copiar o texto'), () => this._texto.copiarDaImagem(arquivo)],
            ['folder-symbolic', tr('Mostrar na pasta'), () => this._naPasta(arquivo)],
            ['user-trash-symbolic', tr('Mover para a lixeira'), () => arquivo.trash(null)],
        ].forEach(acao => acoes.add_child(this._botao(...acao)));
        caixa.add_child(acoes);

        this._dica = new St.Label({style_class: 'chromeos-captura-dica', x_align: Clutter.ActorAlign.CENTER});
        caixa.add_child(this._dica);

        this._caixa = caixa;
        // Abaixo dos menus: o launcher abre por cima.
        Main.layoutManager.addChrome(caixa);
        const {x, y, height} = Main.layoutManager.primaryMonitor;
        const {scaleFactor} = St.ThemeContext.get_for_stage(global.stage);
        const folga = FOLGA * scaleFactor;
        const [, , , altura] = caixa.get_preferred_size();
        const barra = this._settings.get_int('shelf-height') * scaleFactor;
        caixa.set({x: x + folga, y: y + height - barra - folga - altura, opacity: 0, translation_x: -folga});
        caixa.ease({opacity: 255, translation_x: 0, duration: ANIMACAO, mode: Clutter.AnimationMode.EASE_OUT_QUAD});
        caixa.connect('notify::hover', () => this._contar());
        this._contar();
    }

    _botao(icone, nome, acao) {
        const botao = new St.Button({
            style_class: 'chromeos-tote-acao', accessible_name: nome, can_focus: true, track_hover: true,
            y_align: Clutter.ActorAlign.CENTER, child: new St.Icon({icon_name: icone, icon_size: 16}),
        });
        botao.connect('clicked', () => this._fazer(acao));
        botao.connect('notify::hover', () => (this._dica.text = botao.hover ? nome : ''));
        return botao;
    }

    _fazer(acao) {
        this.fechar();
        try {
            acao();
        } catch (e) {
            Main.notifyError(tr('Não foi possível concluir'), e.message);
        }
    }

    _naPasta(arquivo) {
        Gio.DBus.session.call('org.freedesktop.FileManager1', '/org/freedesktop/FileManager1',
            'org.freedesktop.FileManager1', 'ShowItems', new GLib.Variant('(ass)', [[arquivo.get_uri()], '']),
            null, Gio.DBusCallFlags.NONE, -1, null, (con, res) => {
                try {
                    con.call_finish(res);
                } catch (e) {
                    Main.notifyError(tr('Não foi possível abrir a pasta'), e.message);
                }
            });
    }

    // Com o mouse em cima, ela espera.
    _contar() {
        this._parar();
        if (this._caixa.hover)
            return;
        this._id = GLib.timeout_add(GLib.PRIORITY_DEFAULT, DURACAO, () => {
            this._id = 0;
            this.fechar(true);
            return GLib.SOURCE_REMOVE;
        });
    }

    _parar() {
        if (this._id)
            GLib.source_remove(this._id);
        this._id = 0;
    }

    fechar(suave = false) {
        this._parar();
        this._leitura?.cancel();
        this._leitura = null;
        const caixa = this._caixa;
        this._caixa = null;
        if (!caixa)
            return;
        if (suave)
            caixa.ease({opacity: 0, duration: ANIMACAO, onStopped: () => caixa.destroy()});
        else
            caixa.destroy();
    }
}
