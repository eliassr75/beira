import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as MessageTray from 'resource:///org/gnome/shell/ui/messageTray.js';

import {appsParaReabrir, deFracao, emFracao, lerSessao, listaDeNomes, tomarVaga} from './logica.js';

const ESPERA = 10;
// Um app de cada vez, para não sufocar o computador.
const LIMITE_POR_APP = 8;
// Alguns apps abrem as outras janelas bem depois da primeira.
const FOLGA = 30;
const DESISTIU = 90;
const DIALOGO = 'org.gnome.SessionManager.EndSessionDialog';

// O módulo dura o mesmo que a sessão: o bloqueio de tela não conta como entrada.
let entrou = false;

// Lembra quais apps estavam abertos e onde, e oferece reabri-los no login.
export class Retomar {
    constructor(settings) {
        this._settings = settings;
        this._arquivo = GLib.build_filenamev([GLib.get_user_state_dir(), 'chromeos-shelf', 'sessao.json']);
        this._rastreador = Shell.WindowTracker.get_default();
        this._anteriores = [];
        this._vagas = [];
        this._saindo = false;
        this._gravarId = 0;
        this._voltarId = 0;
        this._esperas = new Set();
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
        global.display.connectObject('grab-op-end', agendar, 'notify::focus-window', agendar,
            'window-created', (_d, janela) => this._aoCriar(janela), this);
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
        this._esperas.forEach(encerrar => encerrar());
        this._vagas = [];
        this._anteriores = [];
        this._aviso?.destroy();
        this._parado = true;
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

    _app(janela) {
        if (janela.get_window_type() !== Meta.WindowType.NORMAL || janela.is_skip_taskbar())
            return null;
        const app = this._rastreador.get_window_app(janela);
        return app && !app.is_window_backed() ? app : null;
    }

    _abertas() {
        const janelas = global.get_window_actors().map(a => a.meta_window);
        return global.display.sort_windows_by_stacking(janelas).filter(j => this._app(j));
    }

    // Só o app e o lugar: títulos e arquivos abertos não são guardados.
    _medir() {
        return this._abertas().filter(j => j.get_monitor() >= 0).map(j => ({
            app: this._app(j).get_id(),
            mesa: Math.max(0, j.get_workspace()?.index() ?? 0),
            monitor: j.get_monitor(),
            ...emFracao(j.get_frame_rect(), j.get_work_area_current_monitor()),
            maximizada: j.is_maximized(),
            minimizada: j.minimized,
        }));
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
        if (this._vagas.length) {
            this._agendar();
            return;
        }
        const texto = JSON.stringify({janelas: this._medir()});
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
        const abertos = this._abertas().map(j => this._app(j).get_id());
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
        const fonte = new MessageTray.Source({title: 'Barra ChromeOS', iconName: 'document-open-recent-symbolic'});
        Main.messageTray.add(fonte);
        this._aviso = new MessageTray.Notification({
            source: fonte,
            title: 'Continuar de onde parou?',
            body: `Clique para reabrir ${listaDeNomes(apps.map(a => a.get_name()))}.`,
        });
        const reabrir = () => this._reabrir().catch(e => console.error(e));
        this._aviso.addAction('Reabrir', reabrir);
        this._aviso.addAction('Agora não', () => {});
        this._aviso.connect('activated', reabrir);
        this._aviso.connect('destroy', () => (this._aviso = null));
        fonte.addNotification(this._aviso);
    }

    async _reabrir() {
        if (this._vagas.length)
            return;
        const apps = this._paraReabrir();
        this._vagas = [...this._anteriores];
        // As janelas que já estão abertas ficam onde estão.
        this._abertas().forEach(j => tomarVaga(this._vagas, this._app(j).get_id()));
        for (const app of apps) {
            if (this._parado)
                return;
            // Pode ter sido aberto por fora enquanto os outros abriam.
            if (app.get_n_windows())
                continue;
            try {
                app.launch(0, -1, Shell.AppLaunchGpu.APP_PREF);
            } catch (e) {
                console.warn(`${app.get_id()} não reabriu: ${e.message}`);
                continue;
            }
            // eslint-disable-next-line no-await-in-loop
            await this._esperar(LIMITE_POR_APP, () => app.get_n_windows() > 0, app);
        }
        await this._esperar(FOLGA, () => !this._vagas.length, this._rastreador);
        this._vagas = [];
        if (!this._parado)
            this._agendar();
    }

    // Até a condição valer ou o tempo acabar.
    _esperar(segundos, pronto, origem) {
        return new Promise(resolver => {
            const sinal = origem === this._rastreador ? 'tracked-windows-changed' : 'windows-changed';
            const encerrar = () => {
                GLib.source_remove(relogio);
                origem.disconnect(ligacao);
                this._esperas.delete(encerrar);
                resolver();
            };
            const ligacao = origem.connect(sinal, () => pronto() && encerrar());
            const relogio = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, segundos, () => {
                encerrar();
                return GLib.SOURCE_CONTINUE;
            });
            this._esperas.add(encerrar);
            if (pronto())
                encerrar();
        });
    }

    _aoCriar(janela) {
        if (!this._vagas.length)
            return;
        // Antes do primeiro quadro, a janela ainda não tem app nem tamanho.
        const ator = janela.get_compositor_private();
        ator?.connectObject('first-frame', () => {
            ator.disconnectObject(this);
            const app = this._app(janela);
            const vaga = app && tomarVaga(this._vagas, app.get_id());
            if (vaga)
                this._colocar(janela, vaga);
        }, this);
    }

    _colocar(janela, vaga) {
        const mesas = global.workspace_manager.n_workspaces;
        janela.change_workspace_by_index(Math.min(vaga.mesa, mesas - 1), false);
        const {monitors, primaryIndex} = Main.layoutManager;
        const monitor = vaga.monitor < monitors.length ? vaga.monitor : primaryIndex;
        if (janela.get_monitor() !== monitor)
            janela.move_to_monitor(monitor);
        const r = deFracao(vaga, janela.get_work_area_for_monitor(monitor));
        if (janela.is_maximized() && !vaga.maximizada)
            janela.unmaximize();
        if (!vaga.maximizada && janela.allows_move())
            janela.move_resize_frame(false, r.x, r.y, r.width, r.height);
        if (vaga.maximizada && janela.can_maximize())
            janela.maximize();
        if (vaga.minimizada)
            janela.minimize();
    }
}
