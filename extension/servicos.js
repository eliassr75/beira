import Gio from 'gi://Gio';
import GObject from 'gi://GObject';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as QuickSettings from 'resource:///org/gnome/shell/ui/quickSettings.js';

import {descreverServico, iniciarServico, medirUnidade, pararServico, raizDosApps, seguirServico} from './consumo.js';
import {tamanhoLegivel} from './logica.js';
import {tr} from './textos.js';

export const ESTADOS = {
    active: tr('Ligado'),
    reloading: tr('Ligado'),
    activating: tr('Ligando…'),
    deactivating: tr('Desligando…'),
    failed: tr('Parou com erro'),
};
const LIGADOS = ['active', 'reloading', 'activating'];
// Desenho próprio: em alguns temas, o de executar parece um vídeo.
export const ICONE = new Gio.FileIcon({
    file: Gio.File.new_for_uri(import.meta.url).get_parent().get_child('icones/beira-programas-symbolic.svg'),
});

export const estaLigado = estado => LIGADOS.includes(estado);

// O atalho de app com o mesmo nome do serviço, se houver, dá o nome, o ícone e
// o jeito de abrir.
export function identidade(nome, titulo) {
    const app = Shell.AppSystem.get_default().lookup_app(nome.replace(/\.service$/, '.desktop'));
    const icone = app?.get_icon();
    const [doApp] = icone instanceof Gio.ThemedIcon ? icone.get_names() : [];
    const simples = `${doApp}-symbolic`;
    const gicon = doApp && new St.IconTheme().has_icon(simples) ? new Gio.ThemedIcon({name: simples}) : ICONE;
    return {app, gicon, nome: app?.get_name() ?? titulo};
}

export function alternarServico(nome, app, ligado) {
    if (ligado)
        pararServico(nome);
    else if (app)
        app.activate();
    else
        iniciarServico(nome);
}

// Liga, desliga e abre um serviço, nas configurações rápidas.
const BlocoDeServico = GObject.registerClass(
class ChromeosShelfBlocoDeServico extends QuickSettings.QuickMenuToggle {
    _init(nome, {titulo, estado, caminho}) {
        const {app, gicon, nome: title} = identidade(nome, titulo);
        super._init({
            title, gicon, toggleMode: false, menuEnabled: !!app,
        });
        this._nome = nome;
        this._app = app;
        this.menu.setHeader(gicon, this.title);
        this.menu.addAction(tr('Abrir'), () => {
            Main.panel.closeQuickSettings();
            app?.activate();
        });
        this.connect('clicked', () => alternarServico(this._nome, this._app, this.checked));
        this._mostrar(estado);
        const parar = seguirServico(caminho, estado, novo => this._mostrar(novo));
        this.connect('destroy', parar);
    }

    _mostrar(estado) {
        this._estado = estado;
        this.checked = estaLigado(estado);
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

// Os programas escolhidos aparecem num lugar só: nas configurações rápidas
// (quick) ou num ícone próprio (icon). Quem herda diz como mostrar.
export class Escolhidos {
    constructor(settings, lugar) {
        this._settings = settings;
        this._lugar = lugar;
        this._raiz = raizDosApps();
        this._vez = 0;
    }

    enable() {
        this._settings.connectObject(
            'changed::service-toggles', () => this._refazer(),
            'changed::service-place', () => this._refazer(), this);
        // Um atalho criado ou mudado traz outro nome e ícone. As mudanças em
        // outros apps não importam, e refazer fecharia o menu aberto.
        Shell.AppSystem.get_default().connectObject('installed-changed', () => {
            if (this._aparencia() !== this._feitoCom)
                this._refazer();
        }, this);
        this._refazer();
    }

    disable() {
        this._settings.disconnectObject(this);
        Shell.AppSystem.get_default().disconnectObject(this);
        this._vez++;
        this._limpar();
    }

    _aparencia() {
        return this._settings.get_strv('service-toggles').map(nome => {
            const {app, gicon, nome: visivel} = identidade(nome, '');
            return [!!app, visivel, gicon.to_string()].join();
        }).join('|');
    }

    async _refazer() {
        const vez = ++this._vez;
        this._feitoCom = this._aparencia();
        const nomes = this._settings.get_string('service-place') === this._lugar
            ? this._settings.get_strv('service-toggles') : [];
        const dados = await Promise.all(nomes.map(descreverServico));
        // A escolha mudou, ou a barra foi desativada, durante a consulta.
        if (vez !== this._vez)
            return;
        this._limpar();
        const achados = nomes.map((nome, i) => [nome, dados[i]]).filter(([, d]) => d);
        if (achados.length)
            this._montar(achados);
    }
}

export class Servicos extends Escolhidos {
    constructor(settings) {
        super(settings, 'quick');
        this._indicador = null;
        this._blocos = [];
    }

    enable() {
        Main.panel.statusArea.quickSettings.menu.connectObject('open-state-changed',
            () => this._mostrarMemoria(), this);
        super.enable();
    }

    disable() {
        Main.panel.statusArea.quickSettings.menu.disconnectObject(this);
        super.disable();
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

    _montar(dados) {
        this._blocos = dados.map(([nome, d]) => new BlocoDeServico(nome, d));
        this._indicador = new QuickSettings.SystemIndicator();
        this._indicador.quickSettingsItems.push(...this._blocos);
        Main.panel.statusArea.quickSettings.addExternalIndicator(this._indicador);
        this._mostrarMemoria();
    }
}
