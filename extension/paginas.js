import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Shell from 'gi://Shell';
import St from 'gi://St';

import {PageIndicators} from 'resource:///org/gnome/shell/ui/pageIndicators.js';
import {SwipeTracker} from 'resource:///org/gnome/shell/ui/swipeTracker.js';

import {tr} from './textos.js';

const CELULA = 126;
const DURACAO = 280;
// Um giro da roda manda vários eventos: conta como uma página só.
const PAUSA = 250;

// Páginas lado a lado: troca com dois dedos, roda do mouse, teclado ou bolinhas.
export class Paginas {
    constructor(colunas, largura) {
        this.atual = 0;
        this._paginas = [];
        this._ultima = 0;
        const util = colunas * CELULA - 4;
        const lado = Math.max(0, Math.floor((largura - util) / 2));
        this._estilo = `width: ${util}px; padding: 0 ${lado}px;`;
        this._largura = util + 2 * lado;

        this.ator = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL, x_expand: true});
        this.visor = new St.Widget({
            style_class: 'beira-paginas', style: `width: ${this._largura}px;`,
            layout_manager: new Clutter.FixedLayout(), clip_to_allocation: true, reactive: true,
        });
        this._tira = new St.BoxLayout();
        this.visor.add_child(this._tira);
        this.ator.add_child(this.visor);
        this._bolinhas = new PageIndicators(Clutter.Orientation.HORIZONTAL);
        this._bolinhas.x_align = Clutter.ActorAlign.CENTER;
        this._bolinhas.connect('page-activated', (_b, pagina) => this.ir(pagina));
        this.ator.add_child(this._bolinhas);

        this._gesto = new SwipeTracker(this.visor, Clutter.Orientation.HORIZONTAL,
            Shell.ActionMode.ALL, {allowDrag: false, allowScroll: true});
        this._gesto.connect('begin', tracker => {
            this._tira.remove_all_transitions();
            tracker.confirmSwipe(this.visor.width, this._paginas.map((_p, i) => i), this._progresso, this.atual);
        });
        this._gesto.connect('update', (_t, progresso) => this._mover(progresso));
        this._gesto.connect('end', (_t, duracao, fim) => this.ir(fim, duracao));
        this.visor.connect('scroll-event', (_a, evento) => this._rolar(evento));
        this.ator.connect('destroy', () => this._gesto.destroy());
    }

    get total() {
        return this._paginas.length;
    }

    get _progresso() {
        return this.visor.width ? -this._tira.translation_x / this.visor.width : 0;
    }

    acrescentar(pagina) {
        pagina.style = this._estilo;
        const indice = this._paginas.push(pagina) - 1;
        this._tira.add_child(pagina);
        this._bolinhas.setNPages(this.total);
        this._bolinhas.get_children().forEach((b, i) => (b.accessible_name = tr('Página {}', i + 1)));
        this._bolinhas.visible = this.total > 1;
        return indice;
    }

    pagina(indice) {
        return this._paginas[indice];
    }

    _mover(progresso) {
        this._tira.translation_x = -progresso * this.visor.width;
        this._bolinhas.setCurrentPosition(progresso);
    }

    ir(pagina, duracao = DURACAO) {
        this.atual = Math.max(0, Math.min(this.total - 1, Math.round(pagina)));
        this._bolinhas.setCurrentPosition(this.atual);
        const [, , largura] = this.visor.get_preferred_size();
        const translation_x = -this.atual * largura;
        this._tira.remove_all_transitions();
        if (!duracao)
            this._tira.translation_x = translation_x;
        else
            this._tira.ease({translation_x, duration: duracao, mode: Clutter.AnimationMode.EASE_OUT_CUBIC});
    }

    _rolar(evento) {
        const passo = {
            [Clutter.ScrollDirection.UP]: -1, [Clutter.ScrollDirection.LEFT]: -1,
            [Clutter.ScrollDirection.DOWN]: 1, [Clutter.ScrollDirection.RIGHT]: 1,
        }[evento.get_scroll_direction()];
        const agora = GLib.get_monotonic_time() / 1000;
        if (passo && agora - this._ultima > PAUSA) {
            this._ultima = agora;
            this.ir(this.atual + passo);
        }
        return Clutter.EVENT_STOP;
    }
}
