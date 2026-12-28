import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Shell from 'gi://Shell';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as MessageTray from 'resource:///org/gnome/shell/ui/messageTray.js';

import {appsParaReabrir, lerSessao, listaDeNomes} from './logica.js';
import {tr} from './textos.js';

const ESPERA = 10;
const DESISTIU = 90;
const DIALOGO = 'org.gnome.SessionManager.EndSessionDialog';

// O módulo dura o mesmo que a sessão: o bloqueio de tela não conta como entrada.
let entrou = false;

// Lembra quais apps estavam abertos e onde, e oferece reabri-los no login.
export class Retomar {
    constructor(settings, reabridor) {
        this._settings = settings;
        this._reabridor = reabridor;
        this._arquivo = GLib.build_filenamev([GLib.get_user_state_dir(), 'chromeos-shelf', 'sessao.json']);
        this._rastreador = Shell.WindowTracker.get_default();
        this._anteriores = [];
        this._saindo = false;
        this._gravarId = 0;
        this._voltarId = 0;
        this._aviso = null;
    }

    get _modo() {
        return this._settings.get_string('resume-apps');
    }

    enable() {
        const entrando = !entrou && Main.layoutManager._startingUp;
        entrou = true;
        if (entrando && this._modo !== 'never') {
            this._anteriores = this._ler();
            Main.layoutManager.connectObject('startup-complete', () => this._oferecer(), this);
        }

        this._settings.connectObject('changed::resume-apps', () => this._aplicar(), this);
        const agendar = () => this._agendar();
        this._rastreador.connectObject('tracked-windows-changed', agendar, this);
        global.display.connectObject('grab-op-end', agendar, 'notify::focus-window', agendar, this);
        // Ao confirmar a saída, os apps ainda estão abertos; depois, vão se fechando.
        this._sinais = ['ConfirmedLogout', 'ConfirmedReboot', 'ConfirmedShutdown'].map(sinal =>
            Gio.DBus.session.signal_subscribe(null, DIALOGO, sinal, null, null,
                Gio.DBusSignalFlags.NONE, () => this._sair()));
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._rastreador.disconnectObject(this);
        global.display.disconnectObject(this);
        Main.layoutManager.disconnectObject(this);
        this._sinais.forEach(id => Gio.DBus.session.signal_unsubscribe(id));
        this._cancelar();
        if (this._voltarId)
            GLib.source_remove(this._voltarId);
        this._voltarId = 0;
        this._anteriores = [];
        this._aviso?.destroy();
    }

    _aplicar() {
        if (this._modo === 'never') {
            this._cancelar();
            this._aviso?.destroy();
            try {
                Gio.File.new_for_path(this._arquivo).delete(null);
            } catch {
                // Não havia nada guardado.
            }
        } else {
            this._agendar();
        }
    }

    _cancelar() {
        if (this._gravarId)
            GLib.source_remove(this._gravarId);
        this._gravarId = 0;
    }

    _agendar() {
        if (this._gravarId || this._saindo || this._modo === 'never')
            return;
        this._gravarId = GLib.timeout_add_seconds(GLib.PRIORITY_LOW, ESPERA, () => {
            this._gravarId = 0;
            this._gravar();
            return GLib.SOURCE_REMOVE;
        });
    }

    _sair() {
        if (this._saindo || this._modo === 'never')
            return;
        this._cancelar();
        this._gravar();
        this._saindo = true;
        // Se algum app impedir a saída, volta a acompanhar.
        this._voltarId = GLib.timeout_add_seconds(GLib.PRIORITY_LOW, DESISTIU, () => {
            this._voltarId = 0;
            this._saindo = false;
            this._agendar();
            return GLib.SOURCE_REMOVE;
        });
    }

    _ler() {
        try {
            return lerSessao(new TextDecoder().decode(GLib.file_get_contents(this._arquivo)[1]));
        } catch {
            return [];
        }
    }

    _gravar() {
        // Enquanto reabre, o que está na tela ainda não é a sessão inteira.
        if (this._reabridor.vagas.length) {
            this._agendar();
            return;
        }
        const texto = JSON.stringify({janelas: this._reabridor.medir()});
        if (texto === this._gravado)
            return;
        try {
            GLib.mkdir_with_parents(GLib.path_get_dirname(this._arquivo), 0o700);
            GLib.file_set_contents(this._arquivo, texto);
            this._gravado = texto;
        } catch (e) {
            console.warn(`Continuar de onde parou: ${e.message}`);
        }
    }

    _paraReabrir() {
        const sistema = Shell.AppSystem.get_default();
        const abertos = this._reabridor.abertas().map(j => this._reabridor.app(j).get_id());
        return appsParaReabrir(this._anteriores, abertos).map(id => sistema.lookup_app(id)).filter(a => a);
    }

    _oferecer() {
        const apps = this._paraReabrir();
        if (!apps.length)
            return;
        if (this._modo === 'always') {
            this._reabrir().catch(e => console.error(e));
            return;
        }
        const fonte = new MessageTray.Source({title: 'Beira', iconName: 'document-open-recent-symbolic'});
        Main.messageTray.add(fonte);
        this._aviso = new MessageTray.Notification({
            source: fonte,
            title: tr('Continuar de onde parou?'),
            body: tr('Clique para reabrir {}.', listaDeNomes(apps.map(a => a.get_name()))),
        });
        const reabrir = () => this._reabrir().catch(e => console.error(e));
        this._aviso.addAction(tr('Reabrir'), reabrir);
        this._aviso.addAction(tr('Agora não'), () => {});
        this._aviso.connect('activated', reabrir);
        this._aviso.connect('destroy', () => (this._aviso = null));
        fonte.addNotification(this._aviso);
    }

    async _reabrir() {
        if (this._reabridor.vagas.length)
            return;
        await this._reabridor.abrirSessao(this._anteriores, this._paraReabrir());
        if (!this._reabridor.parado)
            this._agendar();
    }
}
