import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Pango from 'gi://Pango';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import {medirUnidade, seguirServico} from './consumo.js';
import {tamanhoLegivel} from './logica.js';
import {alternarServico, Escolhidos, ESTADOS, estaLigado, ICONE, identidade} from './servicos.js';
import {tr} from './textos.js';

const PAPEL = 'chromeos-programas';
const MEDIR = 3;
const LINHAS_DO_ERRO = 12;

// Uma linha da lista: o programa, o estado e o que dá para fazer com ele.
class Programa {
    constructor(nome, {titulo, estado, caminho}, {aoMudar, aoSair}) {
        this.nome = nome;
        this.estado = estado;
        this._aoMudar = aoMudar;
        const {app, gicon, nome: visivel} = identidade(nome, titulo);
        this.titulo = visivel;
        this._app = app;

        this.ator = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL, x_expand: true});
        const linha = new St.BoxLayout({style_class: 'chromeos-programa', x_expand: true});
        const icone = app ? app.create_icon_texture(28) : new St.Icon({gicon, icon_size: 24});
        icone.y_align = Clutter.ActorAlign.CENTER;
        linha.add_child(icone);
        const textos = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL, x_expand: true, y_align: Clutter.ActorAlign.CENTER,
        });
        const rotulo = new St.Label({text: visivel});
        rotulo.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        textos.add_child(rotulo);
        this.detalhe = new St.Label({style_class: 'chromeos-tote-detalhe'});
        textos.add_child(this.detalhe);
        linha.add_child(textos);

        const botao = (label, acao) => {
            const b = new St.Button({
                style_class: 'chromeos-tote-pasta', label, can_focus: true, y_align: Clutter.ActorAlign.CENTER,
            });
            b.connect('clicked', acao);
            linha.add_child(b);
            return b;
        };
        this.abrir = botao(tr('Abrir'), () => {
            aoSair();
            this._app.activate();
        });
        this.motivo = botao(tr('Ver motivo'), () => this._alternarMotivo());
        this.chave = new St.Button({
            style_class: 'chromeos-programa-chave', can_focus: true, y_align: Clutter.ActorAlign.CENTER,
            child: new PopupMenu.Switch(false),
        });
        this.chave.connect('clicked', () => {
            const ligado = estaLigado(this.estado);
            // O atalho abre uma janela: o menu ficaria na frente dela.
            if (!ligado && this._app)
                aoSair();
            alternarServico(this.nome, this._app, ligado);
        });
        linha.add_child(this.chave);
        this.ator.add_child(linha);

        this.erro = new St.Label({style_class: 'chromeos-programa-erro', visible: false, x_expand: true});
        this.erro.clutter_text.set({
            line_wrap: true, line_wrap_mode: Pango.WrapMode.WORD_CHAR, ellipsize: Pango.EllipsizeMode.NONE,
        });
        this.ator.add_child(this.erro);

        this._mostrar();
        this._parar = seguirServico(caminho, estado, novo => {
            this.estado = novo;
            this._mostrar();
            this._aoMudar();
        });
    }

    destruir() {
        this._parar();
        this._leitura?.cancel();
        this._leitura = null;
        this.ator.destroy();
    }

    _mostrar() {
        const ligado = estaLigado(this.estado);
        this.chave.child.state = ligado;
        this.chave.accessible_name = ligado ? tr('Desligar {}', this.titulo) : tr('Ligar {}', this.titulo);
        this.abrir.visible = ligado && !!this._app;
        this.motivo.visible = this.estado === 'failed';
        if (this.estado !== 'failed')
            this.erro.hide();
        this.detalhe.text = ESTADOS[this.estado] ?? tr('Desligado');
    }

    // Devolve quanto ocupa, em bytes.
    medir(raiz) {
        if (this.estado !== 'active')
            return 0;
        const {ram, troca} = medirUnidade(raiz, this.nome);
        const total = ram + troca;
        this.detalhe.text = total ? `${ESTADOS.active}, ${tamanhoLegivel(total)}` : ESTADOS.active;
        return total;
    }

    // As últimas linhas que o programa escreveu antes de parar.
    async _alternarMotivo() {
        if (this.erro.visible) {
            this.erro.hide();
            return;
        }
        this._leitura?.cancel();
        const leitura = this._leitura = new Gio.Cancellable();
        let texto = '';
        try {
            const processo = Gio.Subprocess.new(
                ['journalctl', '--user', '--unit', this.nome, '--lines', `${LINHAS_DO_ERRO}`, '--output', 'cat', '--no-pager', '--quiet'],
                Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_SILENCE);
            texto = await new Promise((resolver, falhar) => {
                processo.communicate_utf8_async(null, leitura, (p, res) => {
                    try {
                        resolver(p.communicate_utf8_finish(res)[1]);
                    } catch (e) {
                        falhar(e);
                    }
                });
            });
        } catch (e) {
            if (leitura.is_cancelled())
                return;
            console.warn(`Motivo do erro: ${e.message}`);
        }
        if (leitura.is_cancelled())
            return;
        this.erro.text = texto.trim().slice(-1200) || tr('O programa não deixou nenhuma mensagem.');
        this.erro.show();
    }
}

// Os programas em segundo plano num ícone só deles, com a lista ao clicar.
export class Programas extends Escolhidos {
    constructor(settings, {aoMudar, escolher}) {
        super(settings, 'icon');
        this._organizar = aoMudar;
        this._escolher = escolher;
        this._botao = null;
        this._programas = [];
        this._medirId = 0;
    }

    _limpar() {
        this._pararDeMedir();
        this._programas.forEach(p => p.destruir());
        this._programas = [];
        if (!this._botao)
            return;
        this._botao.menu.close(false);
        // Conclui o layout pendente antes de destruir o menu.
        this._botao.menu.actor.get_allocation_box();
        this._botao.destroy();
        this._botao = null;
    }

    _montar(dados) {
        this._botao = new PanelMenu.Button(0.5, tr('Programas em segundo plano'));
        const caixa = new St.Widget({layout_manager: new Clutter.BinLayout(), y_align: Clutter.ActorAlign.CENTER});
        this._icone = new St.Icon({gicon: ICONE, style_class: 'system-status-icon'});
        this._ponto = new St.Widget({
            style_class: 'chromeos-programas-ponto', x_expand: true, y_expand: true,
            x_align: Clutter.ActorAlign.END, y_align: Clutter.ActorAlign.END,
        });
        caixa.add_child(this._icone);
        caixa.add_child(this._ponto);
        this._botao.add_child(caixa);

        const conteudo = new St.BoxLayout({style_class: 'chromeos-tote', orientation: Clutter.Orientation.VERTICAL});
        const topo = new St.BoxLayout({style_class: 'chromeos-tote-titulo', x_expand: true});
        topo.add_child(new St.Label({text: tr('Programas'), x_expand: true, y_align: Clutter.ActorAlign.CENTER}));
        this._total = new St.Label({style_class: 'chromeos-tote-detalhe', y_align: Clutter.ActorAlign.CENTER});
        topo.add_child(this._total);
        conteudo.add_child(topo);

        const {menu} = this._botao;
        const funcoes = {aoMudar: () => this._atualizar(), aoSair: () => menu.close()};
        this._programas = dados.map(([nome, d]) => new Programa(nome, d, funcoes));
        this._programas.forEach(p => conteudo.add_child(p.ator));

        const mais = new St.Button({
            style_class: 'chromeos-tote-pasta', label: tr('Escolher programas…'), can_focus: true,
            x_align: Clutter.ActorAlign.START,
        });
        mais.connect('clicked', () => {
            menu.close();
            this._escolher();
        });
        conteudo.add_child(mais);
        menu.box.add_child(conteudo);
        menu.connect('open-state-changed', (_m, aberto) => aberto ? this._comecarAMedir() : this._pararDeMedir());
        Main.panel.addToStatusArea(PAPEL, this._botao, 0, 'right');
        this._atualizar();
        this._organizar();
    }

    _atualizar() {
        const falhou = this._programas.some(p => p.estado === 'failed');
        this._icone.gicon = falhou ? new Gio.ThemedIcon({name: 'dialog-warning-symbolic'}) : ICONE;
        this._ponto.visible = !falhou && this._programas.some(p => estaLigado(p.estado));
        if (this._botao.menu.isOpen)
            this._medir();
    }

    // A memória só é medida enquanto alguém está olhando.
    _comecarAMedir() {
        this._pararDeMedir();
        this._medir();
        this._medirId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, MEDIR, () => {
            this._medir();
            return GLib.SOURCE_CONTINUE;
        });
    }

    _pararDeMedir() {
        if (this._medirId)
            GLib.source_remove(this._medirId);
        this._medirId = 0;
    }

    _medir() {
        const total = this._programas.reduce((soma, p) => soma + p.medir(this._raiz), 0);
        this._total.text = total ? tr('{} em uso', tamanhoLegivel(total)) : '';
    }
}
