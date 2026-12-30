import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Pango from 'gi://Pango';
import Shell from 'gi://Shell';
import St from 'gi://St';

import {BarLevel} from 'resource:///org/gnome/shell/ui/barLevel.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';

import {ler} from './consumo.js';
import {apertoDeMemoria, lerCpu, tamanhoLegivel, usoDaCpu} from './logica.js';
import {tr} from './textos.js';

const PAPEL = 'chromeos-recursos';
const ICONE = new Gio.FileIcon({
    file: Gio.File.new_for_uri(import.meta.url).get_parent().resolve_relative_path('icones/beira-recursos-symbolic.svg'),
});
const FECHADO = 10;
const ABERTO = 3;
const MAXIMO = 5;
// Abaixo disto, fechar não faria diferença.
const MINIMO = 50 * 1024 ** 2;
const MONITORES = [
    'net.nokyan.Resources.desktop', 'org.gnome.SystemMonitor.desktop', 'gnome-system-monitor.desktop',
    'io.missioncenter.MissionCenter.desktop',
];

// Nome à esquerda, medida à direita e a barra embaixo.
export class Medidor {
    constructor(nome) {
        this.ator = new St.BoxLayout({
            style_class: 'chromeos-recurso', orientation: Clutter.Orientation.VERTICAL, x_expand: true,
        });
        const linha = new St.BoxLayout({x_expand: true});
        linha.add_child(new St.Label({text: nome, x_expand: true}));
        this.detalhe = new St.Label({style_class: 'chromeos-tote-detalhe', text: '–'});
        linha.add_child(this.detalhe);
        this.ator.add_child(linha);
        this.barra = new BarLevel({style_class: 'chromeos-recurso-barra', x_expand: true, accessible_name: nome});
        this.ator.add_child(this.barra);
    }

    mostrar(parte, texto) {
        this.barra.value = Math.max(0, Math.min(1, parte));
        this.detalhe.text = texto;
    }
}

// Quanto do computador está em uso e o que mais pesa, com um botão para fechar.
export class Recursos {
    constructor(settings, {memoria, aoMudar}) {
        this._settings = settings;
        this._memoria = memoria;
        this._organizar = aoMudar;
        this._botao = null;
        this._id = 0;
        this._cpu = null;
        this._linhas = new Map();
        this._lerCpu = () => lerCpu(ler('/proc/stat'));
    }

    enable() {
        this._settings.connectObject('changed::resource-monitor', () => this._aplicar(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._desligar();
    }

    _aplicar() {
        if (!this._settings.get_boolean('resource-monitor'))
            this._desligar();
        else if (!this._botao)
            this._ligar();
    }

    _ligar() {
        this._botao = new PanelMenu.Button(0.5, tr('Uso do computador'));
        this._icone = new St.Icon({gicon: ICONE, style_class: 'system-status-icon'});
        this._botao.add_child(this._icone);

        const conteudo = new St.BoxLayout({style_class: 'chromeos-tote', orientation: Clutter.Orientation.VERTICAL});
        const titulo = texto => {
            const topo = new St.BoxLayout({style_class: 'chromeos-tote-titulo', x_expand: true});
            topo.add_child(new St.Label({text: texto, x_expand: true, y_align: Clutter.ActorAlign.CENTER}));
            conteudo.add_child(topo);
            return topo;
        };
        const {menu} = this._botao;
        const topo = titulo(tr('Uso do computador'));
        const sistema = Shell.AppSystem.get_default();
        const monitor = MONITORES.map(id => sistema.lookup_app(id)).find(app => app);
        if (monitor) {
            const abrir = new St.Button({style_class: 'chromeos-tote-pasta', label: tr('Ver tudo'), can_focus: true});
            abrir.connect('clicked', () => {
                menu.close();
                monitor.activate();
            });
            topo.add_child(abrir);
        }
        this._medidores = {
            ram: new Medidor(tr('Memória')), troca: new Medidor(tr('Memória no disco (swap)')),
            cpu: new Medidor(tr('Processador')), disco: new Medidor(tr('Armazenamento')),
        };
        Object.values(this._medidores).forEach(m => conteudo.add_child(m.ator));

        titulo(tr('O que mais usa memória'));
        this._lista = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL, x_expand: true});
        this._vazio = new St.Label({style_class: 'chromeos-tote-vazio', text: tr('Nenhum app pesado aberto.'), visible: false});
        conteudo.add_child(this._lista);
        conteudo.add_child(this._vazio);
        menu.box.add_child(conteudo);
        menu.connect('open-state-changed', (_m, aberto) => this._aoAbrir(aberto));
        Main.panel.addToStatusArea(PAPEL, this._botao, 0, 'right');
        this._repetir(FECHADO);
        this._organizar();
    }

    _desligar() {
        this._parar();
        this._cpu = null;
        this._linhas.clear();
        if (!this._botao)
            return;
        this._disco?.cancel();
        this._disco = null;
        this._botao.menu.close(false);
        // Conclui o layout pendente antes de destruir o menu.
        this._botao.menu.actor.get_allocation_box();
        this._botao.destroy();
        this._botao = null;
        this._parar();
    }

    // Fechado, lê só dois arquivos pequenos do sistema a cada 10 segundos.
    _repetir(segundos) {
        this._parar();
        this._medir();
        this._id = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, segundos, () => {
            this._medir();
            return GLib.SOURCE_CONTINUE;
        });
    }

    _parar() {
        if (this._id)
            GLib.source_remove(this._id);
        this._id = 0;
    }

    _aoAbrir(aberto) {
        if (aberto) {
            // A cada abertura, do mais pesado para o mais leve.
            this._lista.destroy_all_children();
            this._linhas.clear();
            this._medirDisco();
        }
        this._repetir(aberto ? ABERTO : FECHADO);
    }

    _medir() {
        const medida = this._memoria.medir();
        const cpu = this._lerCpu();
        const uso = usoDaCpu(this._cpu, cpu);
        this._cpu = cpu;
        if (apertoDeMemoria(medida))
            this._icone.add_style_class_name('chromeos-recursos-aperto');
        else
            this._icone.remove_style_class_name('chromeos-recursos-aperto');
        if (!this._botao.menu.isOpen)
            return;

        const {total, livre, trocaTotal, trocaLivre} = medida;
        const deTotal = (usado, tudo) => tr('{} de {}', tamanhoLegivel(usado), tamanhoLegivel(tudo));
        const {ram, troca, cpu: processador} = this._medidores;
        ram.mostrar(total ? (total - livre) / total : 0, deTotal(total - livre, total));
        troca.ator.visible = trocaTotal > 0;
        if (trocaTotal)
            troca.mostrar((trocaTotal - trocaLivre) / trocaTotal, deTotal(trocaTotal - trocaLivre, trocaTotal));
        if (uso !== null)
            processador.mostrar(uso, `${Math.round(uso * 100)}%`);
        this._listar().catch(e => console.error(e));
    }

    _medirDisco() {
        this._disco?.cancel();
        const pedido = this._disco = new Gio.Cancellable();
        Gio.File.new_for_path(GLib.get_home_dir()).query_filesystem_info_async(
            'filesystem::size,filesystem::free', GLib.PRIORITY_DEFAULT, pedido, (arquivo, res) => {
                try {
                    const info = arquivo.query_filesystem_info_finish(res);
                    const tudo = info.get_attribute_uint64('filesystem::size');
                    const livre = info.get_attribute_uint64('filesystem::free');
                    if (tudo && !pedido.is_cancelled())
                        this._medidores.disco.mostrar((tudo - livre) / tudo, tr('{} livres', tamanhoLegivel(livre)));
                } catch (e) {
                    if (!pedido.is_cancelled())
                        console.warn(`Armazenamento: ${e.message}`);
                }
            });
    }

    // Com o menu aberto as linhas não trocam de lugar: senão, o clique em
    // Fechar poderia cair em outro app.
    async _listar() {
        const itens = await this._memoria.listar(({ram, troca}) => ram + troca, MINIMO);
        if (!this._botao?.menu.isOpen)
            return;
        const atuais = new Map(itens.map(i => [i.id, i]));
        for (const [id, linha] of this._linhas) {
            const item = atuais.get(id);
            if (item) {
                linha.item = item;
                linha.detalhe.text = tamanhoLegivel(item.bytes);
            } else {
                linha.ator.destroy();
                this._linhas.delete(id);
            }
        }
        for (const item of itens) {
            if (this._linhas.size >= MAXIMO)
                break;
            if (!this._linhas.has(item.id))
                this._linhas.set(item.id, this._novaLinha(item));
        }
        this._vazio.visible = !this._linhas.size;
    }

    _novaLinha(item) {
        const ator = new St.BoxLayout({style_class: 'chromeos-programa', x_expand: true});
        const icone = item.app ? item.app.create_icon_texture(28) : new St.Icon({gicon: item.gicon, icon_size: 24});
        icone.y_align = Clutter.ActorAlign.CENTER;
        ator.add_child(icone);
        const nome = new St.Label({text: item.nome, x_expand: true, y_align: Clutter.ActorAlign.CENTER});
        nome.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        ator.add_child(nome);
        const detalhe = new St.Label({
            style_class: 'chromeos-tote-detalhe', text: tamanhoLegivel(item.bytes), y_align: Clutter.ActorAlign.CENTER,
        });
        ator.add_child(detalhe);
        const linha = {item, ator, detalhe};
        linha.botao = new St.Button({
            style_class: 'chromeos-tote-pasta', label: item.app ? tr('Fechar') : tr('Parar'),
            accessible_name: item.rotulo, can_focus: true, y_align: Clutter.ActorAlign.CENTER,
        });
        linha.botao.connect('clicked', () => {
            // O app pode perguntar se deve salvar: o menu ficaria na frente.
            if (linha.item.app)
                this._botao.menu.close();
            linha.item.fechar();
        });
        ator.add_child(linha.botao);
        this._lista.add_child(ator);
        return linha;
    }
}
