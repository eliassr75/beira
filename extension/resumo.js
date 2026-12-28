import Clutter from 'gi://Clutter';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {proximosEventos, quandoComeca} from './logica.js';
import {tr} from './textos.js';

const DIAS = 7;
const MAXIMO = 3;

// No menu da data: os próximos compromissos e o clima da cidade escolhida.
export class Resumo {
    constructor(settings) {
        this._settings = settings;
        this._secao = null;
    }

    enable() {
        this._settings.connectObject('changed::calendar-summary', () => this._aplicar(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._desligar();
    }

    _aplicar() {
        this._desligar();
        if (this._settings.get_boolean('calendar-summary'))
            this._ligar();
    }

    _ligar() {
        const {dateMenu} = Main.panel.statusArea;
        const eventos = dateMenu?._eventsItem;
        if (!eventos)
            return;
        this._menu = dateMenu.menu;
        this._pegarFonte = () => eventos._eventSource;
        this._secao = new St.BoxLayout({
            style_class: 'events-button chromeos-proximos', x_expand: true, visible: false,
        });
        eventos.get_parent().insert_child_above(this._secao, eventos);
        this._menu.connectObject('open-state-changed', (_m, aberto) => aberto && this._mostrar(), this);
        // A lista de dias também muda quando os compromissos chegam.
        eventos._eventsList.connectObject('child-added', () => this._menu.isOpen && this._mostrar(), this);
        this._lista = eventos._eventsList;

        // O GNOME só mostra o clima com o app Clima instalado; basta ter a cidade.
        this._clima = dateMenu._weatherItem?._weatherClient ?? null;
        if (this._clima) {
            const clima = this._clima;
            Object.defineProperty(clima, 'available', {
                configurable: true, get: () => clima.hasLocation || clima._weatherApp !== null,
            });
            clima.emit('changed');
        }
    }

    _desligar() {
        if (!this._secao)
            return;
        this._menu.disconnectObject(this);
        this._lista.disconnectObject(this);
        this._secao.destroy();
        this._secao = this._menu = this._lista = null;
        if (this._clima) {
            delete this._clima.available;
            this._clima.emit('changed');
        }
        this._clima = null;
    }

    _mostrar() {
        const fonte = this._pegarFonte();
        const agora = new Date();
        // Folheando outro mês, o GNOME só tem os compromissos daquele mês.
        if (fonte?._curRequestBegin > agora || fonte?._curRequestEnd < agora)
            return;
        const ate = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + DIAS + 1);
        const eventos = fonte?.hasCalendars
            ? proximosEventos(fonte.getEvents(agora, ate), agora, DIAS, MAXIMO) : [];
        this._secao.destroy_all_children();
        this._secao.visible = eventos.length > 0;
        if (!eventos.length)
            return;
        // As mesmas caixas da lista de hoje, para ter a mesma aparência.
        const dentro = new St.BoxLayout({
            style_class: 'events-box', orientation: Clutter.Orientation.VERTICAL, x_expand: true,
        });
        this._secao.add_child(dentro);
        dentro.add_child(new St.Label({style_class: 'events-title', text: tr('Próximos dias')}));
        const lista = new St.BoxLayout({
            style_class: 'events-list', orientation: Clutter.Orientation.VERTICAL, x_expand: true,
        });
        for (const evento of eventos) {
            const caixa = new St.BoxLayout({style_class: 'event-box', orientation: Clutter.Orientation.VERTICAL});
            caixa.add_child(new St.Label({style_class: 'event-summary', text: evento.summary}));
            caixa.add_child(new St.Label({style_class: 'event-time', text: quandoComeca(evento, agora)}));
            lista.add_child(caixa);
        }
        dentro.add_child(lista);
    }
}
