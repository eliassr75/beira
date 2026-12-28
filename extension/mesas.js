import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';

import {mudarNomeDaMesa, nomeDaMesa, nomeDeMesaNova} from './logica.js';
import {tr} from './textos.js';

const PAPEL = 'chromeos-mesas';
const MAXIMO = 8;

// Áreas de trabalho com nome, num botão ao lado do launcher. Para uma mesa vazia
// não sumir com o nome, elas passam a ser fixas; desligar devolve como era.
export class Mesas {
    constructor(settings, aoMudar) {
        this._settings = settings;
        this._aoMudar = aoMudar;
        this._botao = null;
        this._editando = -1;
    }

    enable() {
        this._mutter = new Gio.Settings({schema_id: 'org.gnome.mutter'});
        this._wm = new Gio.Settings({schema_id: 'org.gnome.desktop.wm.preferences'});
        this._settings.connectObject('changed::named-desks', () => this._aplicar(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._remover();
        // O bloqueio de tela também desativa a extensão: as mesas continuam.
        if (!Main.sessionMode.isLocked)
            this._devolver();
        this._mutter = null;
        this._wm = null;
    }

    _aplicar() {
        if (this._settings.get_boolean('named-desks')) {
            this._fixar();
            if (!this._botao)
                this._criar();
        } else {
            this._remover();
            this._devolver();
        }
    }

    _fixar() {
        if (!this._settings.get_string('desks-before')) {
            this._settings.set_string('desks-before', JSON.stringify({
                dinamicas: this._mutter.get_boolean('dynamic-workspaces'),
                quantas: this._wm.get_int('num-workspaces'),
                nomes: this._wm.get_strv('workspace-names'),
            }));
            this._wm.set_int('num-workspaces', this._quantas);
        }
        this._mutter.set_boolean('dynamic-workspaces', false);
    }

    _devolver() {
        const antes = this._settings.get_string('desks-before');
        if (!antes)
            return;
        const {dinamicas, quantas, nomes} = JSON.parse(antes);
        this._mutter.set_boolean('dynamic-workspaces', dinamicas);
        this._wm.set_int('num-workspaces', quantas);
        this._wm.set_strv('workspace-names', nomes);
        this._settings.reset('desks-before');
    }

    get _quantas() {
        return global.workspace_manager.n_workspaces;
    }

    get _atual() {
        return global.workspace_manager.get_active_workspace_index();
    }

    get _nomes() {
        const nomes = this._wm.get_strv('workspace-names');
        return Array.from({length: this._quantas}, (_v, i) => nomeDaMesa(nomes, i));
    }

    _criar() {
        this._botao = new PanelMenu.Button(0, tr('Mesas'));
        this._rotulo = new St.Label({y_align: Clutter.ActorAlign.CENTER, style_class: 'chromeos-mesa-atual'});
        this._botao.add_child(this._rotulo);
        this._botao.connect('scroll-event', (_a, evento) => Main.wm.handleWorkspaceScroll(evento));
        this._lista = new St.BoxLayout({
            style_class: 'chromeos-mesas', orientation: Clutter.Orientation.VERTICAL,
        });
        this._botao.menu.box.add_child(this._lista);
        this._botao.menu.connect('open-state-changed', (_m, aberto) => {
            this._editando = -1;
            if (aberto)
                this._listar();
        });
        Main.panel.addToStatusArea(PAPEL, this._botao, 1, 'left');
        global.workspace_manager.connectObject(
            'active-workspace-changed', () => this._mostrar(),
            'notify::n-workspaces', () => this._mostrar(), this);
        this._wm.connectObject('changed::workspace-names', () => this._mostrar(), this);
        this._mostrar();
        this._aoMudar();
    }

    _remover() {
        global.workspace_manager.disconnectObject(this);
        this._wm.disconnectObject(this);
        if (this._botao) {
            this._botao.menu.close(false);
            this._botao.menu.actor.get_allocation_box();
            this._botao.destroy();
        }
        this._botao = null;
    }

    _mostrar() {
        this._rotulo.text = this._nomes[this._atual] ?? '';
        if (this._botao.menu.isOpen)
            this._listar();
    }

    _listar() {
        this._lista.destroy_all_children();
        this._nomes.forEach((nome, i) =>
            this._lista.add_child(i === this._editando ? this._campo(nome, i) : this._linha(nome, i)));
        if (this._quantas < MAXIMO) {
            const nova = this._opcao('list-add-symbolic', tr('Nova mesa'));
            nova.connect('clicked', () => this._adicionar());
            this._lista.add_child(nova);
        }
        if (this._editando >= 0) {
            const campo = this._lista.get_child_at_index(this._editando);
            campo.grab_key_focus();
            campo.clutter_text.set_selection(0, -1);
        }
    }

    _opcao(icone, texto) {
        const caixa = new St.BoxLayout({style_class: 'chromeos-tote-linha', x_expand: true});
        caixa.add_child(new St.Icon({icon_name: icone, icon_size: 16, y_align: Clutter.ActorAlign.CENTER}));
        caixa.add_child(new St.Label({text: texto, y_align: Clutter.ActorAlign.CENTER, x_expand: true}));
        return new St.Button({
            style_class: 'chromeos-tote-arquivo', child: caixa, can_focus: true, x_expand: true,
            accessible_name: texto,
        });
    }

    _linha(nome, i) {
        const atual = i === this._atual;
        const linha = new St.BoxLayout({style_class: 'chromeos-tote-item', x_expand: true});
        const ir = this._opcao(atual ? 'object-select-symbolic' : 'video-display-symbolic', nome);
        if (atual)
            ir.add_style_class_name('chromeos-mesa-ativa');
        ir.connect('clicked', () => {
            this._botao.menu.close();
            global.workspace_manager.get_workspace_by_index(i)?.activate(global.get_current_time());
        });
        linha.add_child(ir);
        linha.add_child(this._acao('document-edit-symbolic', tr('Mudar o nome de {}', nome), () => {
            this._editando = i;
            this._listar();
        }));
        if (this._quantas > 1)
            linha.add_child(this._acao('user-trash-symbolic', tr('Remover {}', nome), () => this._apagar(i)));
        return linha;
    }

    _acao(icone, nome, acao) {
        const botao = new St.Button({
            style_class: 'chromeos-tote-acao', accessible_name: nome, can_focus: true,
            y_align: Clutter.ActorAlign.CENTER, child: new St.Icon({icon_name: icone, icon_size: 16}),
        });
        botao.connect('clicked', acao);
        return botao;
    }

    _campo(nome, i) {
        const campo = new St.Entry({
            style_class: 'chromeos-busca chromeos-mesa-campo', text: nome, can_focus: true, x_expand: true,
        });
        const concluir = novo => {
            if (this._editando !== i)
                return;
            this._editando = -1;
            if (novo !== null)
                this._gravar(mudarNomeDaMesa(this._nomes, this._quantas, i, novo));
            this._listar();
        };
        campo.clutter_text.connect('activate', () => concluir(campo.text));
        campo.clutter_text.connect('key-press-event', (_a, evento) => {
            if (evento.get_key_symbol() !== Clutter.KEY_Escape)
                return Clutter.EVENT_PROPAGATE;
            concluir(null);
            return Clutter.EVENT_STOP;
        });
        return campo;
    }

    _gravar(nomes) {
        this._wm.set_strv('workspace-names', nomes);
    }

    _adicionar() {
        const nomes = this._nomes;
        this._editando = nomes.length;
        global.workspace_manager.append_new_workspace(false, global.get_current_time());
        this._gravar([...nomes, nomeDeMesaNova(nomes)]);
        this._listar();
    }

    // As janelas da mesa removida vão para a vizinha.
    _apagar(i) {
        const mesa = global.workspace_manager.get_workspace_by_index(i);
        const nomes = this._nomes.filter((_n, outro) => outro !== i);
        this._editando = -1;
        global.workspace_manager.remove_workspace(mesa, global.get_current_time());
        this._gravar(nomes);
        this._listar();
    }
}
