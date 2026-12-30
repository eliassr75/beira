import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';

import {comMesaSalva, lerMesasSalvas, listaDeNomes, mudarNomeDaMesa, nomeDaMesa, nomeDeMesaNova} from './logica.js';
import {tr} from './textos.js';

const PAPEL = 'chromeos-mesas';
const MAXIMO = 8;
const SALVAS = 12;

// Áreas de trabalho com nome, num botão ao lado do launcher. Para uma mesa vazia
// não sumir com o nome, elas passam a ser fixas; desligar devolve como era.
export class Mesas {
    constructor(settings, reabridor, aoMudar) {
        this._settings = settings;
        this._reabridor = reabridor;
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
        this._salvas = new St.BoxLayout({
            style_class: 'chromeos-mesas chromeos-mesas-salvas', orientation: Clutter.Orientation.VERTICAL,
        });
        this._botao.menu.box.add_child(this._salvas);
        this._botao.menu.connect('open-state-changed', (_m, aberto) => {
            this._editando = -1;
            if (aberto)
                this._listar();
        });
        Main.panel.addToStatusArea(PAPEL, this._botao, 1, 'left');
        global.workspace_manager.connectObject(
            'active-workspace-changed', () => this._mostrar(),
            'notify::n-workspaces', () => this._mostrar(), this);
        this._settings.connectObject('changed::saved-desks', () => this._botao.menu.isOpen && this._listarSalvas(), this._botao);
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
        this._listarSalvas();
    }

    // ---- Mesas salvas ----

    get _guardadas() {
        return lerMesasSalvas(this._settings.get_string('saved-desks'));
    }

    _guardar(salvas) {
        this._settings.set_string('saved-desks', JSON.stringify(salvas));
    }

    get _janelasDaMesa() {
        return this._reabridor.abertas().filter(j => j.get_workspace()?.index() === this._atual);
    }

    _listarSalvas() {
        this._salvas.destroy_all_children();
        const salvas = this._guardadas;
        const nome = this._nomes[this._atual];
        const temJanelas = this._janelasDaMesa.length > 0;
        this._salvas.visible = temJanelas || salvas.length > 0;
        if (temJanelas) {
            const texto = salvas.some(m => m.nome === nome) ? tr('Atualizar “{}” salva', nome) : tr('Salvar “{}”', nome);
            const salvar = this._opcao('document-save-symbolic', texto);
            salvar.connect('clicked', () => this._salvar());
            this._salvas.add_child(salvar);
        }
        if (!salvas.length)
            return;
        this._salvas.add_child(new St.Label({style_class: 'chromeos-mesas-titulo', text: tr('Mesas salvas')}));
        const sistema = Shell.AppSystem.get_default();
        for (const mesa of salvas) {
            const apps = [...new Set(mesa.janelas.map(j => j.app))].map(id => sistema.lookup_app(id)?.get_name()).filter(n => n);
            const linha = new St.BoxLayout({style_class: 'chromeos-tote-item', x_expand: true});
            const abrir = this._opcao('document-open-recent-symbolic', mesa.nome, listaDeNomes(apps, 2));
            abrir.connect('clicked', () => this._abrirSalva(mesa).catch(e => console.error(e)));
            linha.add_child(abrir);
            linha.add_child(this._acao('user-trash-symbolic', tr('Esquecer {}', mesa.nome),
                () => this._guardar(this._guardadas.filter(m => m.nome !== mesa.nome))));
            this._salvas.add_child(linha);
        }
    }

    _salvar() {
        const janelas = this._reabridor.medir(this._janelasDaMesa).map(j => ({...j, mesa: 0}));
        if (janelas.length)
            this._guardar(comMesaSalva(this._guardadas, {nome: this._nomes[this._atual], janelas}, SALVAS));
    }

    // Se a mesa com esse nome ainda existe, só completa o que falta nela.
    async _abrirSalva({nome, janelas}) {
        this._botao.menu.close();
        if (this._reabridor.vagas.length) {
            Main.notify(tr('Outros apps ainda estão abrindo'), tr('Espere um pouco e tente de novo.'));
            return;
        }
        let i = this._nomes.indexOf(nome);
        if (i < 0) {
            if (this._quantas >= MAXIMO) {
                Main.notify(tr('Não cabe mais uma mesa'), tr('Remova uma das {} e tente de novo.', MAXIMO));
                return;
            }
            const nomes = this._nomes;
            i = nomes.length;
            global.workspace_manager.append_new_workspace(false, global.get_current_time());
            this._gravar([...nomes, nome]);
        }
        global.workspace_manager.get_workspace_by_index(i).activate(global.get_current_time());
        await this._reabridor.abrirMesa(janelas, i);
    }

    _opcao(icone, texto, detalhe = '') {
        const caixa = new St.BoxLayout({style_class: 'chromeos-tote-linha', x_expand: true});
        caixa.add_child(new St.Icon({icon_name: icone, icon_size: 16, y_align: Clutter.ActorAlign.CENTER}));
        const textos = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL, y_align: Clutter.ActorAlign.CENTER, x_expand: true,
        });
        textos.add_child(new St.Label({text: texto}));
        if (detalhe)
            textos.add_child(new St.Label({style_class: 'chromeos-painel-detalhe', text: detalhe}));
        caixa.add_child(textos);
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
        if (this._settings.get_string('shelf-layout') === 'macos') {
            const janela = global.display.focus_window;
            if (!atual && janela && !janela.skip_taskbar && !janela.is_on_all_workspaces()) {
                linha.add_child(this._acao('window-new-symbolic', tr('Mover janela para {}', nome), () => {
                    if (global.display.focus_window === janela) {
                        this._botao.menu.close();
                        janela.change_workspace_by_index(i, false);
                    }
                }));
            }
            if (i > 0)
                linha.add_child(this._acao('go-up-symbolic', tr('Subir {}', nome), () => this._mover(i, i - 1)));
            if (i + 1 < this._quantas)
                linha.add_child(this._acao('go-down-symbolic', tr('Descer {}', nome), () => this._mover(i, i + 1)));
        }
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

    _mover(i, destino) {
        const nomes = this._nomes;
        const gerente = global.workspace_manager;
        gerente.reorder_workspace(gerente.get_workspace_by_index(i), destino);
        nomes.splice(destino, 0, ...nomes.splice(i, 1));
        this._gravar(nomes);
        this._mostrar();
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
