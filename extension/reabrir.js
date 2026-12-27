import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {deFracao, emFracao, tomarVaga} from './logica.js';

// Um app de cada vez, para não sufocar o computador.
const LIMITE_POR_APP = 8;
// Alguns apps abrem as outras janelas bem depois da primeira.
const FOLGA = 30;
const FOLGA_NO_GRUPO = 2;

// Mede onde estão as janelas e abre apps devolvendo cada uma ao seu lugar.
export class Reabridor {
    constructor() {
        this._rastreador = Shell.WindowTracker.get_default();
        this.vagas = [];
        this._esperas = new Set();
        this._parado = false;
    }

    enable() {
        this._rastreador.connectObject('tracked-windows-changed', () => this._conferir(), this);
        global.display.connectObject('window-created', (_d, janela) => this._aoCriar(janela), this);
    }

    disable() {
        this._parado = true;
        this._rastreador.disconnectObject(this);
        global.display.disconnectObject(this);
        this.vagas = [];
        this._esperas.forEach(e => e.encerrar());
    }

    get parado() {
        return this._parado;
    }

    app(janela) {
        if (janela.get_window_type() !== Meta.WindowType.NORMAL || janela.is_skip_taskbar())
            return null;
        const app = this._rastreador.get_window_app(janela);
        return app && !app.is_window_backed() ? app : null;
    }

    abertas() {
        const janelas = global.get_window_actors().map(a => a.meta_window);
        return global.display.sort_windows_by_stacking(janelas).filter(j => this.app(j));
    }

    // Só o app e o lugar: títulos e arquivos abertos não são guardados.
    medir(janelas = this.abertas()) {
        return janelas.filter(j => j.get_monitor() >= 0).map(j => ({
            app: this.app(j).get_id(),
            mesa: Math.max(0, j.get_workspace()?.index() ?? 0),
            monitor: j.get_monitor(),
            ...emFracao(j.get_frame_rect(), j.get_work_area_current_monitor()),
            maximizada: j.is_maximized(),
            minimizada: j.minimized,
        }));
    }

    // Uma sessão inteira: cada app abre uma vez e traz de volta as próprias janelas.
    async abrirSessao(janelas, apps) {
        if (this.vagas.length)
            return;
        this.vagas = [...janelas];
        // As janelas que já estão abertas ficam onde estão.
        this.abertas().forEach(j => tomarVaga(this.vagas, this.app(j).get_id()));
        for (const app of apps) {
            if (this._parado)
                return;
            // Pode ter sido aberto por fora enquanto os outros abriam.
            if (app.get_n_windows() || !this._iniciar(app))
                continue;
            // eslint-disable-next-line no-await-in-loop
            await this._esperar(LIMITE_POR_APP, () => app.get_n_windows() > 0);
        }
        await this._esperar(FOLGA, () => !this.vagas.length);
        this.vagas = [];
    }

    // Um grupo, na área de trabalho atual: usa as janelas que já estão nela e abre
    // as que faltam. Devolve os apps que não estão mais instalados.
    async abrirGrupo(janelas) {
        if (this.vagas.length)
            return [];
        const mesa = global.workspace_manager.get_active_workspace();
        this.vagas = janelas.map(j => ({...j, mesa: mesa.index()}));
        for (const janela of this.abertas().filter(j => j.located_on_workspace(mesa))) {
            const vaga = tomarVaga(this.vagas, this.app(janela).get_id());
            if (vaga) {
                this._colocar(janela, vaga);
                if (!vaga.minimizada)
                    janela.raise();
            }
        }

        const faltam = [];
        for (const id of new Set(this.vagas.map(v => v.app))) {
            const app = Shell.AppSystem.get_default().lookup_app(id);
            if (app)
                // eslint-disable-next-line no-await-in-loop
                await this._completar(app, mesa);
            else
                faltam.push(id);
            if (this._parado)
                return [];
            this.vagas = this.vagas.filter(v => v.app !== id);
        }
        this.vagas = [];
        return faltam;
    }

    async _completar(app, mesa) {
        const id = app.get_id();
        const quantas = () => this.vagas.filter(v => v.app === id).length;
        if (!app.get_n_windows()) {
            if (!this._iniciar(app))
                return;
            const antes = quantas();
            await this._esperar(LIMITE_POR_APP, () => quantas() < antes);
            // Alguns trazem sozinhos as outras janelas.
            await this._esperar(FOLGA_NO_GRUPO, () => !quantas());
        }
        while (quantas() && !this._parado) {
            const antes = quantas();
            if (app.can_open_new_window()) {
                app.open_new_window(-1);
                // eslint-disable-next-line no-await-in-loop
                await this._esperar(LIMITE_POR_APP, () => quantas() < antes);
            } else {
                // Só tem uma janela, e ela está em outra área: vem para cá.
                const janela = app.get_windows().find(j => !j.located_on_workspace(mesa));
                if (janela)
                    this._colocar(janela, tomarVaga(this.vagas, id));
            }
            if (quantas() === antes)
                return;
        }
    }

    _iniciar(app) {
        try {
            return app.launch(0, -1, Shell.AppLaunchGpu.APP_PREF);
        } catch (e) {
            console.warn(`${app.get_id()} não abriu: ${e.message}`);
            return false;
        }
    }

    _conferir() {
        [...this._esperas].filter(e => e.pronto()).forEach(e => e.encerrar());
    }

    // Até a condição valer ou o tempo acabar.
    _esperar(segundos, pronto) {
        if (this._parado || pronto())
            return Promise.resolve();
        return new Promise(resolver => {
            const espera = {pronto};
            const relogio = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, segundos, () => {
                espera.encerrar();
                return GLib.SOURCE_CONTINUE;
            });
            espera.encerrar = () => {
                GLib.source_remove(relogio);
                this._esperas.delete(espera);
                resolver();
            };
            this._esperas.add(espera);
        });
    }

    _aoCriar(janela) {
        if (!this.vagas.length)
            return;
        // Antes do primeiro quadro, a janela ainda não tem app nem tamanho.
        const ator = janela.get_compositor_private();
        ator?.connectObject('first-frame', () => {
            ator.disconnectObject(this);
            const app = this.app(janela);
            const vaga = app && tomarVaga(this.vagas, app.get_id());
            if (vaga)
                this._colocar(janela, vaga);
            this._conferir();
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
        if (janela.minimized && !vaga.minimizada)
            janela.unminimize();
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
