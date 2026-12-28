import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import St from 'gi://St';

import {ensureActorVisibleInScrollView} from 'resource:///org/gnome/shell/misc/animationUtils.js';

import {buscarEmojis, comRecente, emLinhas} from './logica.js';
import {emPortugues, tr} from './textos.js';

const COLUNAS = 9;
const RECENTES = 18;
const MAXIMO_NA_BUSCA = 90;
const SETAS = new Map([
    [Clutter.KEY_Up, St.DirectionType.UP],
    [Clutter.KEY_Down, St.DirectionType.DOWN],
    [Clutter.KEY_Left, St.DirectionType.LEFT],
    [Clutter.KEY_Right, St.DirectionType.RIGHT],
]);

// Aba de emojis do histórico de cópias. A lista só ocupa memória com a aba aberta.
export class Emojis {
    constructor(settings, usar) {
        this._settings = settings;
        this._usar = usar;
        this._dados = null;
        this._botoes = [];
        this._grupos = [];
        this._grupo = 0;

        this.ator = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL, x_expand: true, visible: false,
        });
        this._busca = new St.Entry({
            style_class: 'chromeos-busca', hint_text: tr('Buscar emojis'), can_focus: true, x_expand: true,
            primary_icon: new St.Icon({icon_name: 'edit-find-symbolic', icon_size: 16}),
        });
        this._barra = new St.BoxLayout({style_class: 'chromeos-emojis-grupos', x_expand: true});
        this._lista = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL, x_expand: true});
        this._rolagem = new St.ScrollView({
            style_class: 'chromeos-emojis-rolagem', overlay_scrollbars: true, child: this._lista,
        });
        this._vazio = new St.Label({
            style_class: 'chromeos-tote-vazio', text: tr('Nenhum emoji encontrado.'), visible: false,
        });
        this._nome = new St.Label({style_class: 'chromeos-emojis-nome'});
        for (const parte of [this._busca, this._barra, this._vazio, this._rolagem, this._nome])
            this.ator.add_child(parte);

        this._busca.clutter_text.connect('text-changed', () => this._mostrar());
        this._busca.clutter_text.connect('activate', () => {
            if (this._busca.text.trim())
                this._botoes[0]?.emit('clicked', 1);
        });
    }

    async abrir() {
        this.ator.show();
        this._busca.grab_key_focus();
        if (this._dados)
            return;
        this._leitura = new Gio.Cancellable();
        const leitura = this._leitura;
        const arquivo = Gio.File.new_for_uri(import.meta.url).get_parent().get_child(emPortugues ? 'emojis.json' : 'emojis-en.json');
        try {
            const conteudo = await new Promise((resolve, reject) => {
                arquivo.load_contents_async(leitura, (a, res) => {
                    try {
                        resolve(a.load_contents_finish(res)[1]);
                    } catch (e) {
                        reject(e);
                    }
                });
            });
            if (leitura.is_cancelled())
                return;
            this._dados = JSON.parse(new TextDecoder().decode(conteudo));
            this._criarGrupos();
            this._mostrar();
        } catch (e) {
            if (!leitura.is_cancelled())
                console.warn(`Emojis indisponíveis: ${e.message}`);
        }
    }

    fechar() {
        this._leitura?.cancel();
        this._leitura = null;
        this._dados = null;
        this._botoes = [];
        this._grupos = [];
        this._grupo = 0;
        this._busca.set_text('');
        this._barra.destroy_all_children();
        this._lista.destroy_all_children();
        this.ator.hide();
    }

    _criarGrupos() {
        this._grupos = this._dados.map(({nome, itens}, i) => {
            const botao = new St.Button({
                style_class: 'chromeos-emoji', label: itens[0][0], accessible_name: nome,
                can_focus: true, track_hover: true, toggle_mode: true, x_expand: true,
            });
            botao.connect('clicked', () => {
                this._grupo = i;
                this._busca.set_text('');
                this._mostrar();
            });
            this._comNome(botao, nome);
            this._barra.add_child(botao);
            return botao;
        });
    }

    _mostrar() {
        if (!this._dados)
            return;
        this._lista.destroy_all_children();
        this._botoes = [];
        this._nome.text = '';
        const texto = this._busca.text.trim();
        this._grupos.forEach((botao, i) => (botao.checked = !texto && i === this._grupo));
        if (texto) {
            this._grade(buscarEmojis(this._dados.flatMap(g => g.itens), texto, MAXIMO_NA_BUSCA));
        } else {
            const recentes = this._grupo === 0 ? this._recentes() : [];
            if (recentes.length)
                this._grade(recentes, tr('Usados recentemente'));
            const {nome, itens} = this._dados[this._grupo];
            this._grade(itens, nome);
        }
        this._vazio.visible = this._botoes.length === 0;
        this._rolagem.vadjustment.value = 0;
    }

    _recentes() {
        const todos = new Map(this._dados.flatMap(g => g.itens).map(item => [item[0], item]));
        return this._settings.get_strv('recent-emojis').map(e => todos.get(e)).filter(item => item);
    }

    _grade(itens, titulo = '') {
        if (titulo)
            this._lista.add_child(new St.Label({style_class: 'chromeos-tote-titulo', text: titulo}));
        const botoes = itens.map(([emoji, nome]) => {
            const botao = new St.Button({
                style_class: 'chromeos-emoji', label: emoji, accessible_name: nome,
                can_focus: true, track_hover: true,
            });
            botao.emoji = emoji;
            botao.connect('clicked', () => this._escolher(emoji));
            botao.connect('key-focus-in', () => ensureActorVisibleInScrollView(this._rolagem, botao));
            this._comNome(botao, nome);
            return botao;
        });
        for (const linha of emLinhas(botoes, COLUNAS)) {
            const caixa = new St.BoxLayout();
            linha.forEach(botao => caixa.add_child(botao));
            this._lista.add_child(caixa);
        }
        this._botoes.push(...botoes);
    }

    // Mostra embaixo o nome do emoji sob o mouse ou o teclado.
    _comNome(botao, nome) {
        botao.connect('notify::hover', () => (this._nome.text = botao.hover ? nome : ''));
        botao.connect('key-focus-in', () => (this._nome.text = nome));
    }

    _escolher(emoji) {
        this._settings.set_strv('recent-emojis',
            comRecente(this._settings.get_strv('recent-emojis'), emoji, RECENTES));
        this._usar(emoji);
    }

    aoTeclar(evento) {
        const tecla = evento.get_key_symbol();
        const texto = this._busca.clutter_text;
        const foco = global.stage.get_key_focus();
        if (tecla === Clutter.KEY_Escape && this._busca.text) {
            this._busca.set_text('');
            this._busca.grab_key_focus();
            return Clutter.EVENT_STOP;
        }
        if (foco === texto) {
            if (tecla !== Clutter.KEY_Down)
                return Clutter.EVENT_PROPAGATE;
            this._botoes[0]?.grab_key_focus();
            return Clutter.EVENT_STOP;
        }
        if (!this.ator.contains(foco))
            return Clutter.EVENT_PROPAGATE;
        if (SETAS.has(tecla)) {
            this.ator.navigate_focus(foco, SETAS.get(tecla), false);
            return Clutter.EVENT_STOP;
        }
        // Digitar com um emoji selecionado continua a busca.
        const atalho = Clutter.ModifierType.CONTROL_MASK | Clutter.ModifierType.MOD1_MASK |
            Clutter.ModifierType.SUPER_MASK;
        const letra = evento.get_key_unicode();
        if (evento.get_state() & atalho || !letra || !/[\p{L}\p{N}]/u.test(letra))
            return Clutter.EVENT_PROPAGATE;
        this._busca.grab_key_focus();
        texto.set_cursor_position(-1);
        texto.insert_text(letra, -1);
        return Clutter.EVENT_STOP;
    }
}
