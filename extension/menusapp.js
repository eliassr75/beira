import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import {tr} from './textos.js';

const texto = new GLib.VariantType('s');
const atributo = (modelo, i, chave) => modelo.get_item_attribute_value(i, chave, texto)?.unpack() ?? '';

// Só usa a conexão que pertence ao processo da janela em foco.
export class MenusApp {
    constructor() {
        this._botoes = [];
        this._sinais = [];
        global.display.connectObject('notify::focus-window', () => this._trocar(), this);
        Main.panel.connectObject('notify::width', () => this._agendar(), this);
        this._trocar();
    }

    _trocar() {
        this._limpar();
        const janela = global.display.focus_window;
        const dono = janela?.get_gtk_unique_bus_name();
        const caminho = janela?.get_gtk_menubar_object_path();
        if (!dono || !Gio.dbus_is_unique_name(dono) || !caminho || !GLib.Variant.is_object_path(caminho))
            return;
        const consulta = new Gio.Cancellable();
        this._consulta = consulta;
        Gio.DBus.session.call('org.freedesktop.DBus', '/org/freedesktop/DBus', 'org.freedesktop.DBus',
            'GetConnectionUnixProcessID', new GLib.Variant('(s)', [dono]), new GLib.VariantType('(u)'),
            Gio.DBusCallFlags.NONE, 1500, consulta, (con, res) => {
                let pid;
                try {
                    [pid] = con.call_finish(res).deepUnpack();
                } catch {
                    // A janela pode ter fechado antes da resposta.
                    return;
                }
                if (consulta.is_cancelled() || global.display.focus_window !== janela || pid !== janela.get_pid())
                    return;
                this._janela = janela;
                this._grupos = new Map();
                for (const [prefixo, local] of [['app', janela.get_gtk_application_object_path()],
                    ['win', janela.get_gtk_window_object_path()]]) {
                    if (!local || !GLib.Variant.is_object_path(local))
                        continue;
                    const grupo = Gio.DBusActionGroup.get(con, dono, local);
                    this._grupos.set(prefixo, grupo);
                    for (const sinal of ['action-added', 'action-removed', 'action-enabled-changed'])
                        this._observar(grupo, sinal);
                    grupo.list_actions();
                }
                this._raiz = Gio.DBusMenuModel.get(con, dono, caminho);
                this._agendar();
            });
    }

    _observar(objeto, sinal) {
        this._sinais.push([objeto, objeto.connect(sinal, () => this._agendar())]);
    }

    _agendar() {
        if (!this._raiz || this._pendente)
            return;
        this._pendente = GLib.idle_add_once(GLib.PRIORITY_DEFAULT_IDLE, () => {
            this._pendente = 0;
            this._montar();
        });
    }

    _ler(modelo, nivel = 0) {
        // Um aplicativo pode enviar links cíclicos ou listas muito grandes.
        if (nivel > 6 || this._restantes <= 0)
            return [];
        if (!this._modelos.has(modelo)) {
            this._modelos.add(modelo);
            modelo.connectObject('items-changed', () => this._agendar(), this);
        }
        const itens = [];
        for (let i = 0; i < modelo.get_n_items() && this._restantes > 0; i++) {
            this._restantes--;
            const secao = modelo.get_item_link(i, 'section');
            const submenu = modelo.get_item_link(i, 'submenu');
            const nome = atributo(modelo, i, 'label').replace(/_(.?)/g, '$1').trim().slice(0, 120);
            if (secao || submenu) {
                const filhos = this._ler(secao ?? submenu, nivel + 1);
                if (filhos.length && (secao || nome))
                    itens.push({nome, filhos, secao: !!secao});
                continue;
            }
            const acao = atributo(modelo, i, 'action');
            const ponto = acao.indexOf('.');
            const grupo = this._grupos.get(acao.slice(0, ponto));
            const chave = acao.slice(ponto + 1);
            if (!nome || ponto < 1 || !grupo)
                continue;
            const alvo = modelo.get_item_attribute_value(i, 'target', null);
            const disponivel = () => {
                if (!grupo.has_action(chave) || !grupo.get_action_enabled(chave))
                    return false;
                const tipo = grupo.get_action_parameter_type(chave);
                return tipo ? alvo?.is_of_type(tipo) : !alvo;
            };
            if (!disponivel())
                continue;
            const janela = this._janela;
            const atalho = atributo(modelo, i, 'accel').slice(0, 48)
                .replace(/<(Primary|Control|Ctrl)>/gi, 'Ctrl+')
                .replace(/<(Alt|Shift|Super)>/gi, '$1+')
                .replace(/(^|\+)[a-z]$/, letra => letra.toUpperCase());
            itens.push({nome, grupo, chave, alvo, atalho, ativar: () => {
                if (global.display.focus_window === janela && disponivel())
                    grupo.activate_action(chave, alvo);
            }});
        }
        return itens;
    }

    _preencher(menu, itens) {
        for (const item of itens) {
            if (!item.filhos) {
                const comando = menu.addAction(item.nome, item.ativar);
                const {grupo, chave, alvo, atalho} = item;
                if (atalho) {
                    comando.add_child(new St.Label({text: atalho, x_expand: true,
                        x_align: Clutter.ActorAlign.END, y_align: Clutter.ActorAlign.CENTER,
                        style_class: 'dim-label'}));
                }
                const estado = grupo.get_action_state(chave);
                if (estado) {
                    const atualizar = valor => {
                        const marcado = alvo ? valor.equal(alvo) : valor.unpack() === true;
                        comando.setOrnament(marcado ? PopupMenu.Ornament.CHECK : PopupMenu.Ornament.NONE);
                    };
                    atualizar(estado);
                    grupo.connectObject(`action-state-changed::${chave}`,
                        (_grupo, _nome, valor) => atualizar(valor), comando);
                }
                continue;
            }
            if (item.secao) {
                if (menu.numMenuItems)
                    menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem(item.nome));
                this._preencher(menu, item.filhos);
            } else {
                const sub = new PopupMenu.PopupSubMenuMenuItem(item.nome);
                menu.addMenuItem(sub);
                this._preencher(sub.menu, item.filhos);
            }
        }
    }

    _montar() {
        this._retirar();
        this._restantes = 256;
        for (const modelo of this._modelos ?? [])
            modelo.disconnectObject(this);
        this._modelos = new Set();
        const menus = this._ler(this._raiz).filter(item => item.filhos && !item.secao);
        if (!menus.length)
            return;
        const incluir = ({nome, filhos}) => {
            const botao = new PanelMenu.Button(0, nome);
            botao.menu.actor.add_style_class_name('beira-menu-app');
            botao.add_child(new St.Label({text: nome, y_align: Clutter.ActorAlign.CENTER}));
            this._preencher(botao.menu, filhos);
            const i = this._botoes.length;
            Main.panel.addToStatusArea(`beira-menu-${i}`, botao, 2 + i, 'left');
            this._botoes.push(botao);
        };
        for (const menu of menus)
            incluir(menu);
        const livre = (Main.panel.width - Main.panel._centerBox.get_preferred_width(-1)[1]) / 2;
        if (Main.panel._leftBox.get_preferred_width(-1)[1] > livre) {
            this._retirar();
            incluir({nome: tr('Menus'), filhos: menus});
        }
    }

    _retirar() {
        for (const botao of this._botoes.splice(0))
            botao.destroy();
    }

    _limpar() {
        this._consulta?.cancel();
        if (this._pendente)
            GLib.source_remove(this._pendente);
        this._pendente = 0;
        for (const [objeto, id] of this._sinais.splice(0))
            objeto.disconnect(id);
        for (const modelo of this._modelos ?? [])
            modelo.disconnectObject(this);
        this._raiz = this._modelos = this._janela = this._grupos = null;
        this._retirar();
    }

    destruir() {
        global.display.disconnectObject(this);
        Main.panel.disconnectObject(this);
        this._limpar();
    }
}
