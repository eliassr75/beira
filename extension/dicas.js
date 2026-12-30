import GLib from 'gi://GLib';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {tr} from './textos.js';

const ESPERA = 400;
const ANIMACAO = 120;
// Quem passa de um ícone para outro em seguida não espera de novo.
const EMBALO = 300;
const FOLGA = 6;
const TEXTOS = {
    'chromeos-historico': tr('Cópias e emojis (Super+V)'),
    'chromeos-nota': tr('Nota rápida (Super+Shift+N)'),
    'chromeos-programas': tr('Programas em segundo plano'),
    'chromeos-tote': tr('Downloads e capturas'),
};

// O nome de cada ícone da direita, antes da data, ao parar o mouse nele.
export class Dicas {
    constructor() {
        this._botoes = new Set();
        this._atual = null;
        this._relogio = 0;
        this._sumiu = 0;
    }

    enable() {
        // O mesmo estilo do nome dos apps no centro da barra.
        this._rotulo = new St.Label({style_class: 'dash-label', visible: false});
        Main.uiGroup.add_child(this._rotulo);
        const direita = Main.panel._rightBox;
        direita.connectObject('child-added', (_d, caixa) => this._seguir(caixa), this);
        direita.get_children().forEach(caixa => this._seguir(caixa));
    }

    disable() {
        Main.panel._rightBox.disconnectObject(this);
        this._botoes.forEach(botao => botao.disconnectObject(this));
        this._botoes.clear();
        this._cancelar();
        this._atual = null;
        this._rotulo.destroy();
        this._rotulo = null;
    }

    _seguir(caixa) {
        const botao = caixa.child;
        const {dateMenu, quickSettings} = Main.panel.statusArea;
        // Reorganizar a barra tira e devolve os mesmos botões.
        if (!botao || this._botoes.has(botao) || botao === dateMenu || botao === quickSettings)
            return;
        this._botoes.add(botao);
        botao.connectObject(
            'notify::hover', () => this._aoPassar(botao),
            // O menu aberto marca o botão como ativo.
            'notify::pseudo-class', () => {
                if (botao.has_style_pseudo_class('active'))
                    this._esconder(botao);
            },
            'notify::mapped', () => this._esconder(botao),
            'destroy', () => {
                this._botoes.delete(botao);
                this._esconder(botao);
            }, this);
    }

    _aoPassar(botao) {
        if (!botao.hover) {
            this._esconder(botao);
            return;
        }
        this._cancelar();
        this._atual = botao;
        const embalado = this._rotulo.visible || GLib.get_monotonic_time() / 1000 - this._sumiu < EMBALO;
        this._relogio = GLib.timeout_add_once(GLib.PRIORITY_DEFAULT, embalado ? 0 : ESPERA, () => {
            this._relogio = 0;
            this._mostrar(botao);
        });
    }

    _texto(botao) {
        const papel = Object.keys(TEXTOS).find(p => Main.panel.statusArea[p] === botao);
        // Nos apps da bandeja, é o nome que eles mesmos informam.
        return TEXTOS[papel] ?? botao.accessible_name?.trim();
    }

    _mostrar(botao) {
        const texto = this._texto(botao);
        if (!texto || !botao.mapped || Main.panel.menuManager.activeMenu)
            return;
        const rotulo = this._rotulo;
        rotulo.remove_all_transitions();
        rotulo.text = texto;
        rotulo.opacity = 0;
        rotulo.show();
        Main.uiGroup.set_child_above_sibling(rotulo, null);

        const [x] = botao.get_transformed_position();
        const m = Main.layoutManager.primaryMonitor;
        const [largura, altura] = rotulo.get_size();
        const meio = Math.round(x + (botao.width - largura) / 2);
        rotulo.set_position(
            Math.max(m.x + FOLGA, Math.min(meio, m.x + m.width - largura - FOLGA)),
            Main.layoutManager.panelBox.y === m.y
                ? m.y + Main.panel.height + FOLGA : Main.layoutManager.panelBox.y - altura - FOLGA);
        rotulo.ease({opacity: 255, duration: ANIMACAO});
    }

    _esconder(botao) {
        if (this._atual !== botao)
            return;
        this._cancelar();
        this._atual = null;
        if (!this._rotulo.visible)
            return;
        this._sumiu = GLib.get_monotonic_time() / 1000;
        this._rotulo.ease({opacity: 0, duration: ANIMACAO, onComplete: () => this._rotulo?.hide()});
    }

    _cancelar() {
        if (this._relogio)
            GLib.source_remove(this._relogio);
        this._relogio = 0;
    }
}
