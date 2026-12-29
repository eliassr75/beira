import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as QuickSettings from 'resource:///org/gnome/shell/ui/quickSettings.js';

import {tempoLegivel} from './logica.js';
import {tr} from './textos.js';

const ICONE = 'preferences-desktop-display-symbolic';
const SEM_FIM = Infinity;
const OPCOES = [[tr('30 minutos'), 30], [tr('1 hora'), 60], [tr('2 horas'), 120], [tr('Até eu desligar'), SEM_FIM]];
const SESSAO = ['org.gnome.SessionManager', '/org/gnome/SessionManager', 'org.gnome.SessionManager'];
// Não suspender (4) e não considerar o computador ocioso (8).
const SUSPENDER_E_OCIOSO = 12;

const agora = () => Math.floor(Date.now() / 1000);

// Sobrevive ao bloqueio da tela, mas não a um novo login.
let fim = 0;

const BlocoAcordado = GObject.registerClass(
class ChromeosShelfBlocoAcordado extends QuickSettings.QuickMenuToggle {
    _init(acordado) {
        super._init({title: tr('Não dormir'), iconName: ICONE, toggleMode: false});
        this.menu.setHeader(ICONE, tr('Não dormir'), tr('A tela não apaga nem bloqueia sozinha'));
        for (const [rotulo, minutos] of OPCOES)
            this.menu.addAction(rotulo, () => acordado.iniciar(minutos));
        this.connect('clicked', () => acordado.alternar());
    }
});

const IndicadorAcordado = GObject.registerClass(
class ChromeosShelfIndicadorAcordado extends QuickSettings.SystemIndicator {
    _init(bloco) {
        super._init();
        this.icone = this._addIndicator();
        this.icone.icon_name = ICONE;
        this.icone.visible = false;
        this.quickSettingsItems.push(bloco);
    }
});

// Impede a tela de apagar e o computador de suspender por falta de uso.
export class Acordado {
    constructor() {
        this._id = 0;
        this._vez = 0;
        this._cookie = null;
    }

    enable() {
        this._bloco = new BlocoAcordado(this);
        this._indicador = new IndicadorAcordado(this._bloco);
        Main.panel.statusArea.quickSettings.addExternalIndicator(this._indicador);
        this._atualizar();
    }

    disable() {
        if (!Main.sessionMode.isLocked)
            fim = 0;
        this._cancelar();
        this._soltar();
        this._bloco.destroy();
        this._bloco = null;
        this._indicador.destroy();
        this._indicador = null;
    }

    get ligado() {
        return fim > 0;
    }

    alternar() {
        if (fim)
            this.parar();
        else
            this.iniciar(SEM_FIM);
    }

    iniciar(minutos) {
        fim = agora() + minutos * 60;
        this._atualizar();
    }

    parar() {
        fim = 0;
        this._atualizar();
    }

    _cancelar() {
        if (this._id)
            GLib.source_remove(this._id);
        this._id = 0;
    }

    _chamar(metodo, parametros) {
        return new Promise((resolver, falhar) => {
            Gio.DBus.session.call(...SESSAO, metodo, parametros, null,
                Gio.DBusCallFlags.NONE, -1, null, (con, res) => {
                    try {
                        resolver(con.call_finish(res).deepUnpack());
                    } catch (e) {
                        falhar(e);
                    }
                });
        });
    }

    _devolver(cookie) {
        this._chamar('Uninhibit', new GLib.Variant('(u)', [cookie]))
            .catch(e => console.warn(`Não dormir: ${e.message}`));
    }

    async _segurar() {
        if (this._segurando)
            return;
        this._segurando = true;
        const vez = ++this._vez;
        try {
            const [cookie] = await this._chamar('Inhibit', new GLib.Variant('(susu)',
                ['chromeos-shelf', 0, tr('Não dormir está ligado na barra'), SUSPENDER_E_OCIOSO]));
            // Desligado antes de a resposta chegar.
            if (vez === this._vez)
                this._cookie = cookie;
            else
                this._devolver(cookie);
        } catch (e) {
            if (vez !== this._vez)
                return;
            this.parar();
            Main.notifyError(tr('Não foi possível manter a tela acesa'), e.message);
        }
    }

    _soltar() {
        this._vez++;
        this._segurando = false;
        if (this._cookie !== null)
            this._devolver(this._cookie);
        this._cookie = null;
    }

    _atualizar() {
        this._cancelar();
        const falta = fim - agora();
        if (falta <= 0)
            fim = 0;
        const ativo = fim > 0;
        this._bloco.checked = ativo;
        this._indicador.icone.visible = ativo;
        if (!ativo) {
            this._bloco.subtitle = null;
            this._soltar();
            return;
        }
        this._segurar();
        this._bloco.subtitle = falta === SEM_FIM ? tr('Até desligar') : tr('Faltam {}', tempoLegivel(falta));
        if (falta === SEM_FIM)
            return;
        // Só acorda quando o número de minutos muda.
        this._id = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, falta % 60 || 60, () => {
            this._id = 0;
            this._atualizar();
            return GLib.SOURCE_REMOVE;
        });
    }
}
