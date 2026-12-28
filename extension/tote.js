import Clutter from 'gi://Clutter';
import Gettext from 'gettext';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Pango from 'gi://Pango';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';

import {haQuanto} from './logica.js';
import {desenhar} from './miniatura.js';
import {tr} from './textos.js';

Gio._promisify(Gio.File.prototype, 'enumerate_children_async');
Gio._promisify(Gio.File.prototype, 'load_contents_async');
Gio._promisify(Gio.File.prototype, 'read_async');
Gio._promisify(Gio.FileEnumerator.prototype, 'next_files_async');

const PAPEL = 'chromeos-tote';
const MAXIMO_DOWNLOADS = 5;
const MAXIMO_CAPTURAS = 3;
const LOTE = 200;
// Os modos da tela de captura do GNOME.
const FOTO = 0;
const VIDEO = 1;
const MINIATURA = {largura: 104, altura: 64};
const ATRIBUTOS = [
    'standard::name', 'standard::display-name', 'standard::type', 'standard::is-hidden',
    'standard::size', 'standard::icon', 'standard::content-type', 'time::created', 'time::modified',
].join();
const INCOMPLETO = /\.(crdownload|part|partial|download|tmp)$/i;

// Downloads, capturas e gravações recentes, num botão ao lado da data. As pastas só são
// lidas quando o menu abre.
export class Tote {
    constructor(settings, aoMudar, copiarTexto) {
        this._settings = settings;
        this._copiarTexto = copiarTexto;
        this._aoMudar = aoMudar;
        this._botao = null;
        this._downloads = [];
        this._capturas = [];
    }

    enable() {
        this._settings.connectObject('changed::tote', () => this._aplicar(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._remover();
    }

    _aplicar() {
        if (!this._settings.get_boolean('tote'))
            this._remover();
        else if (!this._botao)
            this._criar();
    }

    _criar() {
        this._botao = new PanelMenu.Button(0.5, tr('Arquivos recentes'));
        this._botao.add_child(new St.Icon({
            icon_name: 'folder-download-symbolic', style_class: 'system-status-icon',
        }));
        this._conteudo = new St.BoxLayout({
            style_class: 'chromeos-tote', orientation: Clutter.Orientation.VERTICAL,
        });
        this._vazio = new St.Label({
            style_class: 'chromeos-tote-vazio', text: tr('Nenhum download ou captura por aqui ainda.'),
            visible: false,
        });
        this._secoes = new St.BoxLayout({
            style_class: 'chromeos-tote-lista', orientation: Clutter.Orientation.VERTICAL, x_expand: true,
        });
        this._conteudo.add_child(this._botoesDeCaptura());
        this._conteudo.add_child(this._botaoDeTexto());
        this._conteudo.add_child(this._vazio);
        this._conteudo.add_child(this._secoes);
        this._botao.menu.box.add_child(this._conteudo);
        this._botao.menu.connect('open-state-changed', (_menu, aberto) => {
            this._leitura?.cancel();
            // O GNOME só sabe se dá para gravar algum tempo depois de iniciar.
            this._novas[VIDEO].visible = Main.screenshotUI._screencastSupported;
            if (aberto)
                this._carregar().catch(logError);
        });
        Main.panel.addToStatusArea(PAPEL, this._botao, 0, 'right');
        this._aoMudar();
    }

    // A tela de captura é a do GNOME, já no modo escolhido. Durante a gravação,
    // o próprio GNOME mostra na barra o botão de parar.
    _botoesDeCaptura() {
        const fila = new St.BoxLayout({style_class: 'chromeos-tote-novas', x_expand: true});
        fila.layout_manager.homogeneous = true;
        this._novas = [[tr('Capturar tela'), 'camera-photo-symbolic', FOTO],
            [tr('Gravar tela'), 'camera-video-symbolic', VIDEO]].map(([texto, icone, modo]) => {
            const botao = this._botaoNovo(texto, icone, () => this._capturar(modo));
            fila.add_child(botao);
            return botao;
        });
        return fila;
    }

    _botaoDeTexto() {
        const fila = new St.BoxLayout({style_class: 'chromeos-tote-novas', x_expand: true});
        fila.add_child(this._botaoNovo(tr('Copiar texto da tela'), 'insert-text-symbolic', () => {
            this._botao.menu.close(false);
            this._copiarTexto();
        }));
        return fila;
    }

    _botaoNovo(texto, icone, acao) {
        const caixa = new St.BoxLayout({style_class: 'chromeos-tote-linha', x_align: Clutter.ActorAlign.CENTER});
        caixa.add_child(new St.Icon({icon_name: icone, icon_size: 16}));
        caixa.add_child(new St.Label({text: texto, y_align: Clutter.ActorAlign.CENTER}));
        const botao = new St.Button({
            style_class: 'chromeos-tote-nova', child: caixa, can_focus: true, x_expand: true, accessible_name: texto,
        });
        botao.connect('clicked', acao);
        return botao;
    }

    _capturar(modo) {
        // Sem animação, e só depois de redesenhar: o menu não pode sair na foto.
        this._botao.menu.close(false);
        this._capturarId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 100, () => {
            this._capturarId = 0;
            Main.screenshotUI.open(modo).catch(logError);
            return GLib.SOURCE_REMOVE;
        });
    }

    _remover() {
        if (this._capturarId)
            GLib.source_remove(this._capturarId);
        this._capturarId = 0;
        this._leitura?.cancel();
        this._leitura = null;
        if (this._botao) {
            this._botao.menu.close(false);
            // Conclui o layout pendente: recém-aberto, o menu ainda seria
            // desenhado depois de destruído.
            this._botao.menu.actor.get_allocation_box();
            this._botao.destroy();
        }
        this._botao = null;
        this._downloads = [];
        this._capturas = [];
    }

    _pastas() {
        const pasta = qual => GLib.get_user_special_dir(qual);
        // O GNOME cria as pastas de capturas no idioma da sessão.
        const dentro = (base, nome) => base
            ? [...new Set([Gettext.dgettext('gnome-shell', nome), nome])].map(n => GLib.build_filenamev([base, n])) : [];
        return {
            downloads: pasta(GLib.UserDirectory.DIRECTORY_DOWNLOAD),
            capturas: [
                ...dentro(pasta(GLib.UserDirectory.DIRECTORY_PICTURES), 'Screenshots'),
                ...dentro(pasta(GLib.UserDirectory.DIRECTORY_VIDEOS), 'Screencasts'),
            ],
        };
    }

    async _carregar() {
        const leitura = new Gio.Cancellable();
        this._leitura = leitura;
        const pastas = this._pastas();
        const [downloads, ...capturas] = await Promise.all([
            this._recentes(pastas.downloads, () => true, MAXIMO_DOWNLOADS, leitura),
            ...pastas.capturas.map(p => this._recentes(p,
                info => /^(image|video)\//.test(info.get_content_type() ?? ''), MAXIMO_CAPTURAS, leitura)),
        ]);
        if (leitura.is_cancelled())
            return;
        this._mostrar(pastas, downloads, maisNovos(capturas.flat(), MAXIMO_CAPTURAS));
    }

    async _recentes(caminho, aceita, maximo, leitura) {
        if (!caminho)
            return [];
        const pasta = Gio.File.new_for_path(caminho);
        let achados = [];
        try {
            const lista = await pasta.enumerate_children_async(ATRIBUTOS,
                Gio.FileQueryInfoFlags.NONE, GLib.PRIORITY_DEFAULT, leitura);
            for (;;) {
                // eslint-disable-next-line no-await-in-loop
                const lote = await lista.next_files_async(LOTE, GLib.PRIORITY_DEFAULT, leitura);
                if (lote.length === 0)
                    break;
                const novos = lote
                    .filter(info => info.get_file_type() === Gio.FileType.REGULAR &&
                        !info.get_is_hidden() && !INCOMPLETO.test(info.get_name()) && aceita(info))
                    .map(info => ({info, arquivo: pasta.get_child(info.get_name()), quando: quando(info)}));
                achados = maisNovos([...achados, ...novos], maximo);
            }
            lista.close_async(GLib.PRIORITY_DEFAULT, null, null);
        } catch (e) {
            const esperado = [Gio.IOErrorEnum.NOT_FOUND, Gio.IOErrorEnum.CANCELLED];
            if (!esperado.some(codigo => e.matches?.(Gio.IOErrorEnum, codigo)))
                logError(e, 'Beira: não foi possível ler os arquivos recentes');
        }
        return achados;
    }

    _mostrar(pastas, downloads, capturas) {
        this._secoes.destroy_all_children();
        this._vazio.visible = downloads.length + capturas.length === 0;
        this._capturas = capturas.map(item => this._captura(item));
        this._downloads = downloads.map(item => this._download(item));

        if (capturas.length) {
            this._titulo(tr('Capturas e gravações'), capturas[0].arquivo.get_parent());
            const fila = new St.BoxLayout({style_class: 'chromeos-tote-capturas'});
            this._capturas.forEach(({ator}) => fila.add_child(ator));
            this._secoes.add_child(fila);
        }
        if (downloads.length) {
            this._titulo('Downloads', Gio.File.new_for_path(pastas.downloads));
            this._downloads.forEach(({ator}) => this._secoes.add_child(ator));
        }
    }

    _titulo(texto, pasta) {
        const linha = new St.BoxLayout({style_class: 'chromeos-tote-titulo', x_expand: true});
        linha.add_child(new St.Label({text: texto, x_expand: true, y_align: Clutter.ActorAlign.CENTER}));
        const abrir = new St.Button({
            style_class: 'chromeos-tote-pasta', label: tr('Abrir pasta'), can_focus: true,
        });
        abrir.connect('clicked', () => this._fecharE(() => this._abrir(pasta)));
        linha.add_child(abrir);
        this._secoes.add_child(linha);
    }

    _captura({info, arquivo}) {
        const nome = info.get_display_name();
        const video = info.get_content_type().startsWith('video/');
        const imagem = new Clutter.Actor({
            x_align: Clutter.ActorAlign.CENTER, y_align: Clutter.ActorAlign.CENTER,
        });
        const abrir = new St.Button({
            style_class: 'chromeos-tote-imagem', can_focus: true, accessible_name: nome,
            child: video ? new St.Icon({icon_name: 'video-x-generic-symbolic', icon_size: 32}) : imagem,
        });
        if (!video) {
            this._desenhar(imagem, arquivo).catch(e => {
                if (!e.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                    console.warn(`Miniatura de captura indisponível: ${e.message}`);
            });
        }
        abrir.connect('clicked', () => this._fecharE(() => this._abrir(arquivo)));
        const ator = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL});
        const acoes = new St.BoxLayout({style_class: 'chromeos-tote-item', x_align: Clutter.ActorAlign.CENTER});
        const copiar = this._botaoCopiar(botao => video
            ? this._copiarArquivo(arquivo, botao) : this._copiarImagem(arquivo, botao));
        acoes.add_child(copiar);
        acoes.add_child(this._botaoMostrar(arquivo));
        ator.add_child(abrir);
        ator.add_child(acoes);
        return {ator, nome, abrir, copiar, imagem};
    }

    async _desenhar(ator, arquivo) {
        const {_leitura: leitura} = this;
        const fluxo = await arquivo.read_async(GLib.PRIORITY_DEFAULT, leitura);
        await desenhar(ator, fluxo, MINIATURA.largura, MINIATURA.altura, leitura);
    }

    _download({info, arquivo, quando: data}) {
        const nome = info.get_display_name();
        const textos = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL, y_align: Clutter.ActorAlign.CENTER, x_expand: true,
        });
        const titulo = new St.Label({text: nome});
        titulo.clutter_text.ellipsize = Pango.EllipsizeMode.MIDDLE;
        const agora = GLib.get_real_time() / 1000000;
        textos.add_child(titulo);
        textos.add_child(new St.Label({
            style_class: 'chromeos-tote-detalhe',
            text: `${haQuanto(agora - data)} · ${GLib.format_size(info.get_size())}`,
        }));
        const conteudo = new St.BoxLayout({style_class: 'chromeos-tote-linha', x_expand: true});
        conteudo.add_child(new St.Icon({
            gicon: info.get_icon(), icon_size: 32, y_align: Clutter.ActorAlign.CENTER,
        }));
        conteudo.add_child(textos);

        const abrir = new St.Button({
            style_class: 'chromeos-tote-arquivo', child: conteudo, can_focus: true, x_expand: true,
            label_actor: titulo,
        });
        abrir.connect('clicked', () => this._fecharE(() => this._abrir(arquivo)));
        const copiar = this._botaoCopiar(botao => this._copiarArquivo(arquivo, botao));
        const ator = new St.BoxLayout({style_class: 'chromeos-tote-item', x_expand: true});
        ator.add_child(abrir);
        ator.add_child(copiar);
        ator.add_child(this._botaoMostrar(arquivo));
        return {ator, nome, abrir, copiar};
    }

    _botaoDeIcone(icone, nome, acao) {
        const botao = new St.Button({
            style_class: 'chromeos-tote-acao', accessible_name: nome, can_focus: true,
            y_align: Clutter.ActorAlign.CENTER,
            child: new St.Icon({icon_name: icone, icon_size: 16}),
        });
        botao.connect('clicked', () => acao(botao));
        return botao;
    }

    _botaoCopiar(acao) {
        return this._botaoDeIcone('edit-copy-symbolic', tr('Copiar'), acao);
    }

    _botaoMostrar(arquivo) {
        return this._botaoDeIcone('folder-open-symbolic', tr('Mostrar na pasta'),
            () => this._fecharE(() => this._mostrarNaPasta(arquivo)));
    }

    _copiarArquivo(arquivo, botao) {
        const lista = new TextEncoder().encode(`${arquivo.get_uri()}\r\n`);
        St.Clipboard.get_default().set_content(St.ClipboardType.CLIPBOARD,
            'text/uri-list', new GLib.Bytes(lista));
        botao.child.icon_name = 'object-select-symbolic';
    }

    // Como imagem, a captura pode ser colada direto numa conversa ou documento.
    async _copiarImagem(arquivo, botao) {
        const {_leitura: leitura} = this;
        try {
            const tipo = Gio.content_type_get_mime_type(
                Gio.content_type_guess(arquivo.get_basename(), null)[0]);
            const [dados] = await arquivo.load_contents_async(leitura);
            St.Clipboard.get_default().set_content(St.ClipboardType.CLIPBOARD,
                tipo, new GLib.Bytes(dados));
            if (!leitura.is_cancelled())
                botao.child.icon_name = 'object-select-symbolic';
        } catch (e) {
            if (!e.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                Main.notifyError(tr('Não foi possível copiar a captura'), e.message);
        }
    }

    _fecharE(acao) {
        this._botao.menu.close();
        acao();
    }

    _abrir(arquivo) {
        Gio.AppInfo.launch_default_for_uri_async(arquivo.get_uri(),
            global.create_app_launch_context(0, -1), null, (_origem, res) => {
                try {
                    Gio.AppInfo.launch_default_for_uri_finish(res);
                } catch (e) {
                    Main.notifyError(tr('Não foi possível abrir o arquivo'), e.message);
                }
            });
    }

    _mostrarNaPasta(arquivo) {
        Gio.DBus.session.call('org.freedesktop.FileManager1', '/org/freedesktop/FileManager1',
            'org.freedesktop.FileManager1', 'ShowItems',
            new GLib.Variant('(ass)', [[arquivo.get_uri()], '']),
            null, Gio.DBusCallFlags.NONE, -1, null, (con, res) => {
                try {
                    con.call_finish(res);
                } catch (e) {
                    Main.notifyError(tr('Não foi possível abrir a pasta'), e.message);
                }
            });
    }
}

// A data de criação diz quando o arquivo chegou aqui; a de modificação pode
// ser a do servidor de origem.
function quando(info) {
    const data = info.get_creation_date_time() ?? info.get_modification_date_time();
    return data ? data.to_unix() + data.get_microsecond() / 1000000 : 0;
}

function maisNovos(itens, maximo) {
    return itens.sort((a, b) => b.quando - a.quando).slice(0, maximo);
}
