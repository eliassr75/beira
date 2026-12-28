import Gio from 'gi://Gio';
import GObject from 'gi://GObject';
import Shell from 'gi://Shell';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as QuickSettings from 'resource:///org/gnome/shell/ui/quickSettings.js';

import {descreverServico, iniciarServico, medirUnidade, pararServico, raizDosApps, seguirServico} from './consumo.js';
import {tamanhoLegivel} from './logica.js';
import {tr} from './textos.js';

const ESTADOS = {
    active: tr('Ligado'),
    reloading: tr('Ligado'),
    activating: tr('Ligando…'),
    deactivating: tr('Desligando…'),
    failed: tr('Parou com erro'),
};
const LIGADOS = ['active', 'reloading', 'activating'];
const ICONE = 'system-run-symbolic';

// Liga, desliga e abre um serviço. O atalho de app com o mesmo nome, se houver,
// dá o nome, o ícone e o jeito de abrir.
const BlocoDeServico = GObject.registerClass(
class ChromeosShelfBlocoDeServico extends QuickSettings.QuickMenuToggle {
    _init(nome, {titulo, estado, caminho}) {
        const app = Shell.AppSystem.get_default().lookup_app(nome.replace(/\.service$/, '.desktop'));
        const icone = app?.get_icon();
        const [doApp] = icone instanceof Gio.ThemedIcon ? icone.get_names() : [];
        const gicon = doApp
            ? Gio.ThemedIcon.new_from_names([`${doApp}-symbolic`, ICONE])
            : new Gio.ThemedIcon({name: ICONE});
        super._init({
            title: app?.get_name() ?? titulo, gicon, toggleMode: false, menuEnabled: !!app,
        });
        this._nome = nome;
        this._app = app;
        this.menu.setHeader(gicon, this.title);
        this.menu.addAction(tr('Abrir'), () => {
            Main.panel.closeQuickSettings();
            app?.activate();
        });
        this.connect('clicked', () => this._alternar());
        this._mostrar(estado);
        const parar = seguirServico(caminho, estado, novo => this._mostrar(novo));
        this.connect('destroy', parar);
    }

    _alternar() {
        if (this.checked)
            pararServico(this._nome);
        else if (this._app)
            this._app.activate();
        else
            iniciarServico(this._nome);
    }

    _mostrar(estado) {
        this._estado = estado;
        this.checked = LIGADOS.includes(estado);
        this.subtitle = ESTADOS[estado] ?? tr('Desligado');
    }

    mostrarMemoria(raiz) {
        if (this._estado !== 'active')
            return;
        const {ram, troca} = medirUnidade(raiz, this._nome);
        if (ram + troca)
            this.subtitle = `${ESTADOS.active}, ${tamanhoLegivel(ram + troca)}`;
    }
});

// Botões nas configurações rápidas para programas em segundo plano escolhidos.
export class Servicos {
    constructor(settings) {
        this._settings = settings;
        this._raiz = raizDosApps();
        this._indicador = null;
        this._blocos = [];
        this._vez = 0;
    }

    enable() {
        this._settings.connectObject('changed::service-toggles', () => this._refazer(), this);
        // Um atalho criado ou mudado traz outro nome e ícone.
        Shell.AppSystem.get_default().connectObject('installed-changed', () => this._refazer(), this);
        Main.panel.statusArea.quickSettings.menu.connectObject('open-state-changed',
            () => this._mostrarMemoria(), this);
        this._refazer();
    }

    disable() {
        this._settings.disconnectObject(this);
        Shell.AppSystem.get_default().disconnectObject(this);
        Main.panel.statusArea.quickSettings.menu.disconnectObject(this);
        this._vez++;
        this._limpar();
    }

    // A memória só é medida quando alguém vai olhar.
    _mostrarMemoria() {
        if (Main.panel.statusArea.quickSettings.menu.isOpen)
            this._blocos.forEach(b => b.mostrarMemoria(this._raiz));
    }

    _limpar() {
        this._blocos.forEach(b => b.destroy());
        this._blocos = [];
        this._indicador?.destroy();
        this._indicador = null;
    }

    async _refazer() {
        const vez = ++this._vez;
        const nomes = this._settings.get_strv('service-toggles');
        const dados = await Promise.all(nomes.map(descreverServico));
        // A escolha mudou, ou a barra foi desativada, durante a consulta.
        if (vez !== this._vez)
            return;
        this._limpar();
        this._blocos = nomes.flatMap((nome, i) => dados[i] ? [new BlocoDeServico(nome, dados[i])] : []);
        if (!this._blocos.length)
            return;
        this._indicador = new QuickSettings.SystemIndicator();
        this._indicador.quickSettingsItems.push(...this._blocos);
        Main.panel.statusArea.quickSettings.addExternalIndicator(this._indicador);
        this._mostrarMemoria();
    }
}
