import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Pango from 'gi://Pango';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {tr} from './textos.js';

const MAXIMO = 50;
const LETRAS = 200;

// Uma lista de tarefas simples no menu da data, abaixo dos compromissos.
export class Tarefas {
    constructor(settings) {
        this._settings = settings;
        this._secao = null;
    }

    enable() {
        this._settings.connectObject(
            'changed::task-list', () => this._aplicar(),
            'changed::tasks', () => this._secao && this._mostrar(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._desligar();
    }

    _aplicar() {
        this._desligar();
        if (this._settings.get_boolean('task-list'))
            this._ligar();
    }

    _ligar() {
        const eventos = Main.panel.statusArea.dateMenu?._eventsItem;
        if (!eventos)
            return;
        // As mesmas caixas dos compromissos, para ter a mesma aparência.
        this._secao = new St.BoxLayout({style_class: 'events-button chromeos-proximos', x_expand: true});
        const dentro = new St.BoxLayout({
            style_class: 'events-box', orientation: Clutter.Orientation.VERTICAL, x_expand: true,
        });
        this._secao.add_child(dentro);
        const topo = new St.BoxLayout({x_expand: true});
        topo.add_child(new St.Label({
            style_class: 'events-title', text: tr('Tarefas'), x_expand: true, y_align: Clutter.ActorAlign.CENTER,
        }));
        this._limpar = new St.Button({style_class: 'chromeos-tote-pasta', label: tr('Limpar feitas'), can_focus: true});
        this._limpar.connect('clicked', () => {
            this._gravar(this._ler().filter(([feita]) => !feita));
            this._campo.grab_key_focus();
        });
        topo.add_child(this._limpar);
        dentro.add_child(topo);

        this._lista = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL, x_expand: true});
        dentro.add_child(this._lista);
        this._campo = new St.Entry({
            style_class: 'chromeos-tarefas-campo', hint_text: tr('Nova tarefa'), can_focus: true, x_expand: true,
        });
        this._campo.clutter_text.max_length = LETRAS;
        this._campo.clutter_text.connect('activate', () => this._adicionar());
        dentro.add_child(this._campo);
        const coluna = eventos.get_parent();
        coluna.insert_child_at_index(this._secao, coluna.get_children().indexOf(eventos) + 1);
        this._mostrar();
    }

    _desligar() {
        this._secao?.destroy();
        this._secao = null;
    }

    _ler() {
        return this._settings.get_value('tasks').deepUnpack();
    }

    _gravar(tarefas) {
        this._settings.set_value('tasks', new GLib.Variant('a(bs)', tarefas));
    }

    _adicionar() {
        const texto = this._campo.text.trim();
        const tarefas = this._ler();
        if (!texto || tarefas.length >= MAXIMO)
            return;
        this._campo.text = '';
        this._gravar([...tarefas, [false, texto]]);
    }

    _mostrar() {
        const tarefas = this._ler();
        // Refazer a lista não pode tirar o teclado de onde ele estava.
        const linhas = this._lista.get_children();
        const foco = global.stage.key_focus;
        const linha = linhas.findIndex(l => foco && l.contains(foco));
        const coluna = linha < 0 ? 0 : linhas[linha].get_children().indexOf(foco);
        this._lista.destroy_all_children();
        tarefas.forEach((t, i) => this._lista.add_child(this._novaLinha(t, i)));
        this._limpar.visible = tarefas.some(([feita]) => feita);
        if (linha >= 0) {
            const nova = this._lista.get_child_at_index(Math.min(linha, tarefas.length - 1));
            (nova?.get_child_at_index(coluna) ?? this._campo).grab_key_focus();
        }
    }

    _novaLinha([feita, texto], i) {
        const linha = new St.BoxLayout({x_expand: true});
        const dentro = new St.BoxLayout({style_class: 'chromeos-tote-linha', x_expand: true, x_align: Clutter.ActorAlign.FILL});
        dentro.add_child(new St.Icon({
            icon_name: feita ? 'checkbox-checked-symbolic' : 'checkbox-symbolic', icon_size: 16,
        }));
        const rotulo = new St.Label({text: texto, y_align: Clutter.ActorAlign.CENTER, x_expand: true});
        rotulo.clutter_text.set({line_wrap: true, line_wrap_mode: Pango.WrapMode.WORD_CHAR, ellipsize: Pango.EllipsizeMode.NONE});
        if (feita)
            rotulo.add_style_class_name('chromeos-tarefa-feita');
        dentro.add_child(rotulo);
        const marcar = new St.Button({
            style_class: 'chromeos-tote-arquivo chromeos-tarefa', child: dentro, can_focus: true, x_expand: true,
            toggle_mode: true, checked: feita, accessible_name: texto,
        });
        marcar.connect('clicked', () => this._gravar(this._ler().map((t, j) => j === i ? [!t[0], t[1]] : t)));
        linha.add_child(marcar);
        const apagar = new St.Button({
            style_class: 'chromeos-tote-acao', can_focus: true, y_align: Clutter.ActorAlign.CENTER,
            accessible_name: tr('Apagar {}', texto), child: new St.Icon({icon_name: 'window-close-symbolic', icon_size: 14}),
        });
        apagar.connect('clicked', () => this._gravar(this._ler().filter((_t, j) => j !== i)));
        linha.add_child(apagar);
        return linha;
    }
}
