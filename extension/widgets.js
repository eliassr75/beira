import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {ler} from './consumo.js';
import {TIPOS_DE_WIDGET, diasDoMes, lerCpu, lerWidgets, tamanhoLegivel, usoDaCpu} from './logica.js';
import {Medidor} from './recursos.js';
import {LOCAL, tr} from './textos.js';

const LETRAS = [13, 16, 20];
const PASSO = 16;
const MEDIR = 5;
const CLIMA = 1800;
const NOMES = {clock: tr('Relógio'), calendar: tr('Calendário'), weather: tr('Clima'), resources: tr('Uso do computador')};
const CENTRO = Clutter.ActorAlign.CENTER;
const vertical = params => new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL, ...params});

// Relógio, calendário, clima e uso do computador sobre o papel de parede. No dia
// a dia eles não recebem cliques; "Organizar widgets" os traz para a frente.
export class Widgets {
    constructor(settings, memoria) {
        this._settings = settings;
        this._memoria = memoria;
        this._cartoes = [];
        this._cpu = null;
    }

    enable() {
        this._camada = new St.Widget({name: 'beiraWidgets'});
        Main.layoutManager._backgroundGroup.add_child(this._camada);
        this._settings.connectObject('changed::desktop-widgets', () => this._gravando || this._montar(), this);
        Main.layoutManager.connectObject('monitors-changed', () => this._montar(), this);
        global.display.connectObject('workareas-changed', () => this._posicionar(), this);
        const {dateMenu} = Main.panel.statusArea;
        this._relogio = dateMenu?._clock;
        this._relogio?.connectObject('notify::clock', () => this._hora(), this);
        this._clima = dateMenu?._weatherItem?._weatherClient;
        this._clima?.connectObject('changed', () => this._tempo(), this);
        // Na central lateral do tema macOS, junto do calendário e do clima.
        const eventos = dateMenu?._eventsItem;
        if (eventos) {
            this._entrada = new St.Button({
                style_class: 'events-button', label: tr('Organizar widgets'), can_focus: true, x_expand: true,
            });
            this._entrada.connect('clicked', () => {
                dateMenu.menu.close();
                this.organizar();
            });
            eventos.get_parent().add_child(this._entrada);
            const mostrar = () => (this._entrada.visible = this._settings.get_string('shelf-layout') === 'macos');
            this._settings.connectObject('changed::shelf-layout', mostrar, this);
            mostrar();
        }
        this._montar();
    }

    disable() {
        this.concluir();
        this._parar();
        this._settings.disconnectObject(this);
        Main.layoutManager.disconnectObject(this);
        global.display.disconnectObject(this);
        this._relogio?.disconnectObject(this);
        this._clima?.disconnectObject(this);
        this._camada.destroy();
        this._entrada?.destroy();
        this._entrada = null;
        this._camada = this._relogio = this._clima = null;
        this._cartoes = [];
    }

    get _area() {
        const {primaryIndex} = Main.layoutManager;
        return primaryIndex < 0 ? null : Main.layoutManager.getWorkAreaForMonitor(primaryIndex);
    }

    _montar() {
        this._parar();
        this._cartoes.forEach(c => c.ator.destroy());
        this._cartoes = lerWidgets(this._settings.get_string('desktop-widgets')).map(dados => this._cartao(dados));
        this._hora();
        this._tempo();
        const tem = tipo => this._cartoes.some(c => c.dados.tipo === tipo);
        this._ids = [];
        if (tem('resources')) {
            this._medir();
            this._ids.push(GLib.timeout_add_seconds(GLib.PRIORITY_LOW, MEDIR, () => {
                this._medir();
                return GLib.SOURCE_CONTINUE;
            }));
        }
        if (tem('weather') && this._clima) {
            this._clima.update();
            this._ids.push(GLib.timeout_add_seconds(GLib.PRIORITY_LOW, CLIMA, () => {
                this._clima.update();
                return GLib.SOURCE_CONTINUE;
            }));
        }
        this._posicionar();
    }

    _parar() {
        for (const id of this._ids ?? [])
            GLib.source_remove(id);
        this._ids = [];
        this._cpu = null;
    }

    _cartao(dados) {
        const ator = vertical({style_class: `beira-widget beira-widget-${dados.tipo}`, accessible_name: NOMES[dados.tipo]});
        const cartao = {dados, ator};
        if (dados.tipo === 'clock') {
            cartao.hora = new St.Label({style_class: 'beira-widget-hora', x_align: CENTRO});
            cartao.data = new St.Label({x_align: CENTRO});
            ator.add_child(cartao.hora);
            ator.add_child(cartao.data);
        } else if (dados.tipo === 'weather') {
            cartao.icone = new St.Icon({icon_name: 'weather-few-clouds-symbolic', style_class: 'beira-widget-ceu'});
            cartao.graus = new St.Label({style_class: 'beira-widget-graus', x_align: CENTRO});
            cartao.ceu = new St.Label({x_align: CENTRO});
            [cartao.icone, cartao.graus, cartao.ceu].forEach(a => ator.add_child(a));
        } else if (dados.tipo === 'resources') {
            cartao.ram = new Medidor(tr('Memória'));
            cartao.cpu = new Medidor(tr('Processador'));
            ator.add_child(cartao.ram.ator);
            ator.add_child(cartao.cpu.ator);
        }
        this._camada.add_child(ator);
        this._vestir(cartao);
        if (this._grab)
            this._arrastavel(cartao);
        return cartao;
    }

    _vestir({ator, dados}) {
        ator.style = `font-size: ${LETRAS[dados.tamanho]}px;`;
    }

    // A posição é uma fração do espaço livre: vale para qualquer tela.
    _posicionar() {
        const area = this._area;
        if (!area)
            return;
        for (const {ator, dados} of this._cartoes) {
            const [, , largura, altura] = ator.get_preferred_size();
            ator.set_position(Math.round(area.x + dados.x * Math.max(0, area.width - largura)),
                Math.round(area.y + dados.y * Math.max(0, area.height - altura)));
        }
    }

    _hora() {
        const agora = GLib.DateTime.new_now_local();
        const doze = St.Settings.get().clock_format === 1;
        const dia = agora.format('%F');
        for (const c of this._cartoes) {
            if (c.dados.tipo === 'clock') {
                c.hora.text = agora.format(doze ? '%-I:%M' : '%H:%M');
                c.data.text = new Date().toLocaleDateString(LOCAL, {weekday: 'long', day: 'numeric', month: 'long'});
            } else if (c.dados.tipo === 'calendar' && c.dia !== dia) {
                c.dia = dia;
                this._mes(c.ator);
            }
        }
    }

    _mes(ator) {
        ator.destroy_all_children();
        const hoje = new Date();
        ator.add_child(new St.Label({
            style_class: 'beira-widget-mes', text: hoje.toLocaleDateString(LOCAL, {month: 'long', year: 'numeric'}),
        }));
        const inicio = Main.panel.statusArea.dateMenu?._calendar._weekStart ?? 0;
        const semana = [...Array(7).keys()].map(i =>
            new Date(2023, 0, 1 + inicio + i).toLocaleDateString(LOCAL, {weekday: 'narrow'}));
        for (const fila of [semana, ...diasDoMes(hoje.getFullYear(), hoje.getMonth(), inicio)]) {
            const linha = new St.BoxLayout();
            for (const dia of fila) {
                linha.add_child(new St.Label({
                    text: `${dia || ''}`,
                    style_class: `beira-widget-dia${dia === hoje.getDate() ? ' hoje' : ''}${fila === semana ? ' semana' : ''}`,
                }));
            }
            ator.add_child(linha);
        }
    }

    _tempo() {
        const cidade = this._clima?.hasLocation;
        const pronto = cidade && !this._clima.loading && this._clima.info?.is_valid();
        for (const c of this._cartoes.filter(({dados}) => dados.tipo === 'weather')) {
            c.graus.visible = !!pronto;
            c.icone.icon_name = pronto ? this._clima.info.get_symbolic_icon_name() : 'weather-few-clouds-symbolic';
            if (pronto) {
                c.graus.text = this._clima.info.get_temp_summary();
                c.ceu.text = this._clima.info.get_location_name();
            } else {
                c.ceu.text = cidade ? tr('Clima indisponível agora') : tr('Escolha a cidade em Dia a dia');
            }
        }
        this._posicionar();
    }

    _medir() {
        // Atrás de uma janela maximizada ninguém vê: não gasta nada.
        if (global.display.focus_window?.is_maximized() && !this._grab)
            return;
        const {total, livre} = this._memoria.medir();
        const cpu = lerCpu(ler('/proc/stat'));
        const uso = usoDaCpu(this._cpu, cpu);
        this._cpu = cpu;
        for (const c of this._cartoes.filter(({dados}) => dados.tipo === 'resources')) {
            c.ram.mostrar(total ? (total - livre) / total : 0, tr('{} de {}', tamanhoLegivel(total - livre), tamanhoLegivel(total)));
            if (uso !== null)
                c.cpu.mostrar(uso, `${Math.round(uso * 100)}%`);
        }
    }

    _gravar() {
        this._gravando = true;
        this._settings.set_string('desktop-widgets', JSON.stringify(this._cartoes.map(c => c.dados)));
        this._gravando = false;
    }

    organizar() {
        if (this._grab || !Main.layoutManager.primaryMonitor)
            return;
        Main.overview.hide();
        const {x, y, width, height} = Main.layoutManager.primaryMonitor;
        this._camada.get_parent().remove_child(this._camada);
        this._veu = new St.Widget({style_class: 'beira-widgets-veu', reactive: true, x, y, width, height});
        Main.uiGroup.add_child(this._veu);
        Main.uiGroup.add_child(this._camada);
        this._barra = vertical({style_class: 'beira-widgets-barra'});
        const fila = new St.BoxLayout({style_class: 'beira-widgets-fila', x_align: CENTRO});
        const botao = (label, acao) => {
            const b = new St.Button({label, style_class: 'chromeos-tote-pasta', can_focus: true, track_hover: true});
            b.connect('clicked', acao);
            fila.add_child(b);
            return b;
        };
        for (const tipo of TIPOS_DE_WIDGET)
            botao(`+ ${NOMES[tipo]}`, () => this._acrescentar(tipo));
        const fim = botao(tr('Concluir'), () => this.concluir());
        this._barra.add_child(fila);
        this._barra.add_child(new St.Label({
            text: tr('Arraste para mover. Setas movem, + e − mudam o tamanho, Delete remove.'), x_align: CENTRO,
        }));
        this._camada.add_child(this._barra);
        const [, , largura] = this._barra.get_preferred_size();
        this._barra.set_position(Math.round(x + (width - largura) / 2), y + 56);
        // Sem isto, as teclas dos widgets não sobem até a camada.
        this._camada.reactive = true;
        this._grab = Main.pushModal(this._camada);
        this._camada.connectObject('key-press-event', (_a, evento) => {
            if (evento.get_key_symbol() !== Clutter.KEY_Escape)
                return Clutter.EVENT_PROPAGATE;
            this.concluir();
            return Clutter.EVENT_STOP;
        }, this._barra);
        this._cartoes.forEach(c => this._arrastavel(c));
        fim.grab_key_focus();
    }

    concluir() {
        if (!this._grab)
            return;
        this._solto?.();
        Main.popModal(this._grab);
        this._grab = null;
        this._barra.destroy();
        this._veu.destroy();
        this._barra = this._veu = null;
        this._camada.reactive = false;
        Main.uiGroup.remove_child(this._camada);
        Main.layoutManager._backgroundGroup.add_child(this._camada);
        this._montar();
    }

    _acrescentar(tipo) {
        const cartao = this._cartao({tipo, x: 0.5, y: 0.5, tamanho: 1});
        this._cartoes.push(cartao);
        this._gravar();
        this._montar();
        this._cartoes.at(-1).ator.grab_key_focus();
    }

    _guardarLugar({ator, dados}) {
        const area = this._area;
        const fracao = (valor, livre) => livre > 0 ? Math.max(0, Math.min(1, valor / livre)) : 0;
        dados.x = fracao(ator.x - area.x, area.width - ator.width);
        dados.y = fracao(ator.y - area.y, area.height - ator.height);
        this._posicionar();
        this._gravar();
    }

    _arrastavel(cartao) {
        const {ator, dados} = cartao;
        ator.reactive = ator.can_focus = true;
        ator.add_style_class_name('solto');
        let inicio = null;
        ator.connect('button-press-event', (_a, evento) => {
            const [x, y] = evento.get_coords();
            ator.grab_key_focus();
            inicio = {dx: ator.x - x, dy: ator.y - y, grab: global.stage.grab(ator)};
            this._solto = () => {
                inicio?.grab.dismiss();
                inicio = this._solto = null;
            };
            return Clutter.EVENT_STOP;
        });
        ator.connect('motion-event', (_a, evento) => {
            if (!inicio)
                return Clutter.EVENT_PROPAGATE;
            const [x, y] = evento.get_coords();
            ator.set_position(Math.round(x + inicio.dx), Math.round(y + inicio.dy));
            return Clutter.EVENT_STOP;
        });
        ator.connect('button-release-event', () => {
            if (!inicio)
                return Clutter.EVENT_PROPAGATE;
            this._solto();
            this._guardarLugar(cartao);
            return Clutter.EVENT_STOP;
        });
        ator.connect('key-press-event', (_a, evento) => {
            const tecla = evento.get_key_symbol();
            const anda = {
                [Clutter.KEY_Left]: [-PASSO, 0], [Clutter.KEY_Right]: [PASSO, 0],
                [Clutter.KEY_Up]: [0, -PASSO], [Clutter.KEY_Down]: [0, PASSO],
            }[tecla];
            const cresce = {
                [Clutter.KEY_plus]: 1, [Clutter.KEY_equal]: 1, [Clutter.KEY_KP_Add]: 1,
                [Clutter.KEY_minus]: -1, [Clutter.KEY_KP_Subtract]: -1,
            }[tecla];
            if (anda) {
                ator.set_position(ator.x + anda[0], ator.y + anda[1]);
                this._guardarLugar(cartao);
            } else if (cresce) {
                dados.tamanho = Math.max(0, Math.min(LETRAS.length - 1, dados.tamanho + cresce));
                this._vestir(cartao);
                this._posicionar();
                this._gravar();
            } else if (tecla === Clutter.KEY_Delete || tecla === Clutter.KEY_BackSpace) {
                this._cartoes = this._cartoes.filter(c => c !== cartao);
                this._gravar();
                this._barra.get_first_child().get_last_child().grab_key_focus();
                ator.destroy();
            } else {
                return Clutter.EVENT_PROPAGATE;
            }
            return Clutter.EVENT_STOP;
        });
    }
}
