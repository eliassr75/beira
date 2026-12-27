import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import Shell from 'gi://Shell';
import St from 'gi://St';

const MAXIMO_DE_ICONES = 5;

// Os grupos de apps no launcher: abrir, criar, dar nome, atualizar e apagar.
export class SecaoDeGrupos {
    constructor(grupos, {fechar, titulo}) {
        this._grupos = grupos;
        this._fechar = fechar;
        this._editando = -1;
        this.ator = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL, x_expand: true, style_class: 'chromeos-grupos',
        });
        this._titulo = titulo;
    }

    get editando() {
        return this._editando >= 0;
    }

    cancelar() {
        this._editando = -1;
        this.mostrar();
    }

    mostrar() {
        this.ator.destroy_all_children();
        const {lista} = this._grupos;
        this.ator.add_child(new St.Label({style_class: 'chromeos-painel-titulo', text: this._titulo}));
        lista.forEach((grupo, i) =>
            this.ator.add_child(i === this._editando ? this._campo(grupo, i) : this._linha(grupo, i)));
        const criar = this._abrirCom(
            [new St.Icon({icon_name: 'list-add-symbolic', icon_size: 20})], 'Guardar as janelas abertas como grupo');
        criar.connect('clicked', () => this._criar());
        this.ator.add_child(criar);
        if (this.editando) {
            const campo = this.ator.get_child_at_index(this._editando + 1);
            campo.grab_key_focus();
            campo.clutter_text.set_selection(0, -1);
        }
    }

    _criar() {
        const novo = this._grupos.criar();
        if (novo < 0) {
            // O aviso explica; o painel aberto ficaria na frente das janelas.
            this._fechar();
            return;
        }
        this._editando = novo;
        this.mostrar();
    }

    _abrirCom(icones, texto, detalhe = '') {
        const caixa = new St.BoxLayout({style_class: 'chromeos-painel-linha-conteudo', x_expand: true});
        const nome = new St.Label({text: texto, y_align: Clutter.ActorAlign.CENTER});
        nome.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        icones.forEach(i => caixa.add_child(i));
        caixa.add_child(nome);
        if (detalhe) {
            caixa.add_child(new St.Label({
                text: detalhe, style_class: 'chromeos-painel-detalhe', y_align: Clutter.ActorAlign.CENTER,
            }));
        }
        return new St.Button({
            style_class: 'chromeos-painel-linha', child: caixa, can_focus: true, track_hover: true,
            x_expand: true, label_actor: nome,
        });
    }

    _linha(grupo, i) {
        const {nome, janelas} = grupo;
        const sistema = Shell.AppSystem.get_default();
        const apps = [...new Set(janelas.map(j => j.app))].map(id => sistema.lookup_app(id)).filter(a => a);
        const abrir = this._abrirCom(apps.slice(0, MAXIMO_DE_ICONES).map(a => a.create_icon_texture(24)), nome,
            janelas.length === 1 ? '1 janela' : `${janelas.length} janelas`);
        abrir.connect('clicked', () => {
            this._fechar();
            this._grupos.abrir(grupo).catch(e => console.error(e));
        });
        const linha = new St.BoxLayout({style_class: 'chromeos-tote-item', x_expand: true});
        linha.add_child(abrir);
        linha.add_child(this._acao('document-edit-symbolic', `Mudar o nome de ${nome}`, null, () => {
            this._editando = i;
        }));
        linha.add_child(this._acao('view-refresh-symbolic', `Trocar ${nome} pelas janelas abertas agora`,
            'Trocar?', () => this._grupos.atualizar(i)));
        linha.add_child(this._acao('user-trash-symbolic', `Apagar ${nome}`, 'Apagar?',
            () => this._grupos.apagar(i)));
        return linha;
    }

    // Com pergunta, o primeiro clique só a mostra no lugar do ícone.
    _acao(icone, nome, pergunta, acao) {
        const botao = new St.Button({
            style_class: 'chromeos-tote-acao', accessible_name: nome, can_focus: true, track_hover: true,
            y_align: Clutter.ActorAlign.CENTER, child: new St.Icon({icon_name: icone, icon_size: 16}),
        });
        let perguntou = !pergunta;
        botao.connect('clicked', () => {
            if (perguntou) {
                acao();
                this.mostrar();
                return;
            }
            perguntou = true;
            botao.accessible_name = `${nome}: confirmar`;
            botao.child = new St.Label({text: pergunta});
        });
        return botao;
    }

    _campo({nome}, i) {
        const campo = new St.Entry({
            style_class: 'chromeos-busca chromeos-mesa-campo', text: nome, can_focus: true, x_expand: true,
        });
        campo.clutter_text.connect('activate', () => {
            this._grupos.renomear(i, campo.text);
            this.cancelar();
        });
        return campo;
    }
}
