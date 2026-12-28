import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import St from 'gi://St';

import {tr} from './textos.js';

// Uma pasta aberta no launcher: voltar, dar nome, desfazer e os apps dela.
export class VistaDaPasta {
    constructor({voltar, renomear, desfazer, arrasto, tirar}) {
        this._fazer = {voltar, renomear, desfazer, tirar};
        this._arrasto = arrasto;
        this._campo = null;
        this.pasta = null;
        this.ator = new St.BoxLayout({
            style_class: 'chromeos-painel-secao',
            orientation: Clutter.Orientation.VERTICAL, x_expand: true, visible: false,
        });
    }

    get editando() {
        return !!this._campo;
    }

    mostrar(pasta, grade, editar = false) {
        const texto = this._campo?.text;
        this._campo = null;
        this.ator.destroy_all_children();
        this.pasta = pasta;
        this._topo = new St.BoxLayout({style_class: 'chromeos-pasta-topo', x_expand: true});
        const voltar = new St.Button({
            style_class: 'chromeos-tote-acao', accessible_name: tr('Voltar para todos os apps'), can_focus: true,
            track_hover: true, y_align: Clutter.ActorAlign.CENTER,
            child: new St.Icon({icon_name: 'go-previous-symbolic', icon_size: 16}),
        });
        voltar.connect('clicked', () => this._fazer.voltar());
        // Soltar um app aqui o tira da pasta.
        this._arrasto.preparar(voltar, {aoSoltar: app => this._fazer.tirar(app)});
        this._topo.add_child(voltar);
        this._nome = new St.Bin({x_expand: true, x_align: Clutter.ActorAlign.START, y_align: Clutter.ActorAlign.CENTER});
        this._topo.add_child(this._nome);
        this._topo.add_child(this._botaoDesfazer());
        this.ator.add_child(this._topo);
        grade(this.ator);
        this._mostrarNome();
        if (editar || texto !== undefined)
            this._editar(texto);
    }

    _botaoDesfazer() {
        const botao = new St.Button({
            style_class: 'chromeos-tote-pasta', label: tr('Desfazer pasta'), can_focus: true, track_hover: true,
            y_align: Clutter.ActorAlign.CENTER,
        });
        let perguntou = false;
        botao.connect('clicked', () => {
            if (perguntou) {
                this._fazer.desfazer(this.pasta.id);
                return;
            }
            perguntou = true;
            botao.label = tr('Os apps voltam para a lista. Desfazer?');
        });
        return botao;
    }

    _mostrarNome() {
        const caixa = new St.BoxLayout({style_class: 'chromeos-tote-linha'});
        const nome = new St.Label({text: this.pasta.nome, y_align: Clutter.ActorAlign.CENTER});
        nome.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        caixa.add_child(nome);
        caixa.add_child(new St.Icon({icon_name: 'document-edit-symbolic', icon_size: 14}));
        const botao = new St.Button({
            style_class: 'chromeos-pasta-nome', child: caixa, can_focus: true, track_hover: true,
            accessible_name: tr('Mudar o nome de {}', this.pasta.nome),
        });
        botao.connect('clicked', () => this._editar());
        this._nome.child?.destroy();
        this._nome.child = botao;
    }

    _editar(texto = this.pasta.nome) {
        this._nome.child?.destroy();
        this._campo = new St.Entry({
            style_class: 'chromeos-busca chromeos-pasta-campo', text: texto, can_focus: true,
        });
        this._campo.clutter_text.connect('activate', () => this.gravar());
        this._nome.child = this._campo;
        this._campo.grab_key_focus();
        this._campo.clutter_text.set_selection(0, -1);
    }

    gravar(focar = true) {
        const texto = this._campo?.text.trim();
        if (!this._campo)
            return;
        if (texto)
            this.pasta = {...this.pasta, nome: texto};
        this.cancelar(focar);
        if (texto)
            this._fazer.renomear(this.pasta.id, texto);
    }

    cancelar(focar = true) {
        this._campo = null;
        this._mostrarNome();
        if (focar)
            this._nome.child.grab_key_focus();
    }

    fechar() {
        this.gravar(false);
        this.pasta = null;
        this._campo = null;
        this.ator.destroy_all_children();
    }
}
