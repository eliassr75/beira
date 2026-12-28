import Adw from 'gi://Adw';
import Gdk from 'gi://Gdk';
import Gio from 'gi://Gio';
import GioUnix from 'gi://GioUnix';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';
import GWeather from 'gi://GWeather?version=4.0';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

import {Extras} from './extras.js';
import {emPortugues, tr} from './textos.js';

const GSCONNECT = 'gsconnect@andyholmes.github.io';
const PROBLEMAS = 'https://github.com/eliassr75/beira/issues/new?template=problema.md';
const GUIA = `https://github.com/eliassr75/beira/blob/main/docs/${emPortugues ? 'segundo-plano' : 'background-programs'}.md`;
const LIGADO = Gio.SettingsBindFlags.DEFAULT;

export default class ChromeosShelfPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        window._settings = settings;
        window.set_default_size(640, 720);

        this._extras = new Extras(this);
        const page = new Adw.PreferencesPage();
        this._extras.inicio().forEach(grupo => page.add(grupo));
        page.add(this._tamanho(settings));
        page.add(this._comportamento(settings));
        page.add(this._janelas(settings));
        page.add(this._cantos(settings));
        page.add(this._calendario(settings, window));
        const servicos = this._servicos(settings, window);
        page.add(servicos);
        page.add(this._bateria(settings));
        page.add(this._celular(settings));
        page.add(this._texto(settings));
        page.add(this._notificacoes(settings));
        page.add(this._aparencia(settings));
        page.add(this._versao(settings, window));
        this._extras.final(window).forEach(grupo => page.add(grupo));
        window.add(page);

        // Quem vem da lista de programas da barra cai direto nessa parte.
        const irPara = () => {
            if (settings.get_string('preferences-at') !== 'programas')
                return;
            settings.reset('preferences-at');
            // Só depois que a janela tem tamanho dá para saber onde o grupo está.
            GLib.timeout_add_once(GLib.PRIORITY_DEFAULT, 250, () => {
                const rolagem = servicos.get_ancestor(Gtk.ScrolledWindow);
                const [certo, area] = rolagem ? servicos.compute_bounds(rolagem) : [false];
                servicos.child_focus(Gtk.DirectionType.TAB_FORWARD);
                if (certo)
                    rolagem.vadjustment.value += area.get_y() - 12;
            });
        };
        settings.connect('changed::preferences-at', irPara);
        window.connect('map', irPara);
    }

    _tamanho(settings) {
        const group = new Adw.PreferencesGroup({title: tr('Tamanho')});
        group.add(this._numero(settings, 'shelf-height', tr('Altura da barra'), tr('Em pixels'), 36, 72, 2));
        group.add(this._numero(settings, 'icon-size', tr('Tamanho dos ícones'), tr('Em pixels'), 20, 48, 2));
        return group;
    }

    _comportamento(settings) {
        const group = new Adw.PreferencesGroup({title: tr('Comportamento')});
        const ocultar = new Adw.SwitchRow({
            title: tr('Ocultar automaticamente'),
            subtitle: tr('Some quando uma janela passa por cima. Encoste o mouse na borda de baixo para ver a barra.'),
        });
        settings.bind('autohide', ocultar, 'active', LIGADO);
        group.add(ocultar);

        const monitores = new Adw.SwitchRow({
            title: tr('Barra em todos os monitores'),
            subtitle: tr('Nos outros monitores, ela mostra o launcher, os apps e a hora.'),
        });
        settings.bind('all-monitors', monitores, 'active', LIGADO);
        group.add(monitores);

        const teclaSuper = new Adw.SwitchRow({
            title: tr('Tecla Super abre o launcher'),
            subtitle: tr('Desligada, a tecla abre a visão geral das janelas.'),
        });
        settings.bind('super-launcher', teclaSuper, 'active', LIGADO);
        group.add(teclaSuper);

        const arquivos = new Adw.SwitchRow({
            title: tr('Arquivos na busca do launcher'),
            subtitle: tr('Mostra arquivos pelo nome, junto com os apps.'),
        });
        settings.bind('launcher-files', arquivos, 'active', LIGADO);
        group.add(arquivos);

        const web = this._escolha(settings, 'web-search', tr('Pesquisa na web'),
            ['Google', 'DuckDuckGo', 'Bing', tr('Não pesquisar')]);
        web.subtitle = tr('Onde o launcher pesquisa. Nada é enviado enquanto você digita.');
        group.add(web);

        const previas = new Adw.SwitchRow({
            title: tr('Prévias das janelas'),
            subtitle: tr('Mostra miniaturas ao passar o mouse no ícone de um app aberto.'),
        });
        settings.bind('window-previews', previas, 'active', LIGADO);
        group.add(previas);

        const selos = new Adw.SwitchRow({
            title: tr('Contador de não lidas'),
            subtitle: tr('Mostra o número no ícone dos apps que o informam.'),
        });
        settings.bind('unread-badges', selos, 'active', LIGADO);
        group.add(selos);

        const alternar = new Adw.SwitchRow({
            title: tr('Miniaturas no Alt+Tab'),
            subtitle: tr('Mostra as janelas abertas em tamanho maior, com o visual da barra.'),
        });
        settings.bind('window-switcher', alternar, 'active', LIGADO);
        group.add(alternar);

        const memoria = new Adw.SwitchRow({
            title: tr('Aviso de memória'),
            subtitle: tr('Avisa antes de o computador travar e oferece fechar o app que mais pesa.'),
        });
        settings.bind('memory-warning', memoria, 'active', LIGADO);
        group.add(memoria);

        const recursos = new Adw.SwitchRow({
            title: tr('Uso do computador'),
            subtitle: tr('Mostra um ícone na barra com a memória, o processador e os apps que mais pesam.'),
        });
        settings.bind('resource-monitor', recursos, 'active', LIGADO);
        group.add(recursos);

        const tote = new Adw.SwitchRow({
            title: tr('Downloads e capturas'),
            subtitle: tr('Mostra um botão ao lado da data para capturar ou gravar a tela e achar os arquivos recentes.'),
        });
        settings.bind('tote', tote, 'active', LIGADO);
        group.add(tote);

        const captura = new Adw.SwitchRow({
            title: tr('Miniatura da captura'),
            subtitle: tr('Depois de capturar a tela, mostra a imagem no canto para abrir, copiar o texto ou apagar.'),
        });
        settings.bind('capture-thumbnail', captura, 'active', LIGADO);
        group.add(captura);

        const historico = new Adw.SwitchRow({
            title: tr('Histórico de cópias e emojis'),
            subtitle: tr('Super+V mostra os últimos 20 itens copiados e os emojis. Só os itens fixados são gravados em disco.'),
        });
        settings.bind('clipboard-history', historico, 'active', LIGADO);
        group.add(historico);

        const nota = new Adw.SwitchRow({
            title: tr('Nota rápida'),
            subtitle: tr('Mostra na barra um bloquinho que salva sozinho. Super+Shift+N também abre.'),
        });
        settings.bind('quick-note', nota, 'active', LIGADO);
        group.add(nota);

        const mesas = new Adw.SwitchRow({
            title: tr('Mesas com nome'),
            subtitle: tr('Mostra ao lado do launcher a área de trabalho atual, para trocar, criar e dar nome. As mesas vazias deixam de sumir sozinhas.'),
        });
        settings.bind('named-desks', mesas, 'active', LIGADO);
        group.add(mesas);

        const retomar = this._escolha(settings, 'resume-apps', tr('Continuar de onde parou'),
            [tr('Perguntar ao entrar'), tr('Reabrir sempre'), tr('Não reabrir')]);
        retomar.subtitle = tr('Reabre os apps que estavam abertos, no mesmo lugar.');
        group.add(retomar);
        group.add(this._escolha(settings, 'apps-position', tr('Posição dos apps'), [tr('Centro'), tr('Esquerda')]));
        return group;
    }

    _escolha(settings, chave, titulo, opcoes) {
        const linha = new Adw.ComboRow({
            title: titulo, model: Gtk.StringList.new(opcoes), selected: settings.get_enum(chave),
        });
        linha.connect('notify::selected', () => settings.set_enum(chave, linha.selected));
        settings.connect(`changed::${chave}`, () => (linha.selected = settings.get_enum(chave)));
        return linha;
    }

    _bateria(settings) {
        const group = new Adw.PreferencesGroup({title: tr('Bateria')});
        const ligar = new Adw.SwitchRow({
            title: tr('Economia de bateria'),
            subtitle: tr('Liga o modo de economia no nível escolhido e volta ao anterior quando você liga o carregador.'),
        });
        settings.bind('battery-saver', ligar, 'active', LIGADO);
        group.add(ligar);
        const nivel = this._numero(settings, 'battery-saver-level', tr('Ligar quando chegar a'),
            tr('Em porcentagem. Sem esta opção, o GNOME só economiza com a bateria no fim.'), 10, 80, 5);
        settings.bind('battery-saver', nivel, 'sensitive', Gio.SettingsBindFlags.GET);
        group.add(nivel);
        return group;
    }

    _celular(settings) {
        const group = new Adw.PreferencesGroup({title: tr('Celular')});
        const mostrar = new Adw.SwitchRow({
            title: tr('Celular na barra'),
            subtitle: tr('Mostra a bateria e envia arquivos quando o celular está conectado.'),
        });
        settings.bind('phone', mostrar, 'active', LIGADO);
        group.add(mostrar);

        const instalado = [GLib.get_user_data_dir(), ...GLib.get_system_data_dirs()].some(pasta =>
            GLib.file_test(GLib.build_filenamev([pasta, 'gnome-shell', 'extensions', GSCONNECT]), GLib.FileTest.IS_DIR));
        if (instalado)
            return group;
        group.add(this._extras.instalarCelular());
        return group;
    }

    _texto(settings) {
        const group = new Adw.PreferencesGroup({title: tr('Copiar texto da tela')});
        if (GLib.find_program_in_path('tesseract')) {
            group.add(new Adw.ActionRow({
                title: tr('Leitor de texto instalado'),
                subtitle: tr('Use o botão no menu de downloads e capturas. A leitura é feita neste computador.'),
            }));
        } else {
            group.add(this._extras.instalarLeitor());
        }
        const atalho = new Adw.SwitchRow({
            title: tr('Atalho Super+Shift+T'),
            subtitle: tr('Copia o texto do pedaço da tela que você escolher.'),
        });
        const mostrar = () => (atalho.active = settings.get_strv('text-shortcut').length > 0);
        mostrar();
        settings.connect('changed::text-shortcut', mostrar);
        atalho.connect('notify::active', () => {
            // Ligado, respeita outro atalho que a pessoa tenha escolhido.
            if (atalho.active !== settings.get_strv('text-shortcut').length > 0)
                settings.set_strv('text-shortcut', atalho.active ? ['<Super><Shift>t'] : []);
        });
        group.add(atalho);
        return group;
    }

    _janelas(settings) {
        const group = new Adw.PreferencesGroup({title: tr('Encaixe de janelas')});
        const formatos = new Adw.SwitchRow({
            title: tr('Formatos de encaixe'),
            subtitle: tr('Arraste uma janela até perto do topo, ou use Super+Z, para escolher onde ela fica.'),
        });
        settings.bind('snap-layouts', formatos, 'active', LIGADO);
        group.add(formatos);

        const sugestoes = new Adw.SwitchRow({
            title: tr('Sugerir o par'),
            subtitle: tr('Depois de encaixar, mostra as outras janelas para ocupar o espaço que sobrou.'),
        });
        settings.bind('snap-suggestions', sugestoes, 'active', LIGADO);
        settings.bind('snap-layouts', sugestoes, 'sensitive', Gio.SettingsBindFlags.GET);
        group.add(sugestoes);
        return group;
    }

    _cantos(settings) {
        const group = new Adw.PreferencesGroup({
            title: tr('Cantos da tela'),
            description: tr('Empurre o mouse contra um canto da tela principal.'),
        });
        const acoes = [tr('Nada'), tr('Ver as janelas'), tr('Área de trabalho'), tr('Abrir o launcher')];
        for (const [chave, titulo] of [['corner-top-left', tr('Superior esquerdo')], ['corner-top-right', tr('Superior direito')],
            ['corner-bottom-left', tr('Inferior esquerdo')], ['corner-bottom-right', tr('Inferior direito')]]) {
            const linha = this._escolha(settings, chave, titulo, acoes);
            if (chave === 'corner-top-left') {
                const sistema = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
                const mostrar = () => {
                    const doGnome = sistema.get_boolean('enable-hot-corners');
                    linha.sensitive = !doGnome;
                    linha.subtitle = doGnome ? tr('Em uso pelo canto ativo do GNOME, em Configurações → Multitarefa.') : '';
                };
                sistema.connect('changed::enable-hot-corners', mostrar);
                mostrar();
            }
            group.add(linha);
        }
        return group;
    }

    _calendario(settings, window) {
        const group = new Adw.PreferencesGroup({title: tr('Calendário')});
        const resumo = new Adw.SwitchRow({
            title: tr('Resumo no menu da data'),
            subtitle: tr('Mostra os compromissos dos próximos dias e o clima.'),
        });
        settings.bind('calendar-summary', resumo, 'active', LIGADO);
        group.add(resumo);

        const tarefas = new Adw.SwitchRow({
            title: tr('Lista de tarefas'),
            subtitle: tr('Fica no menu da data, abaixo dos compromissos.'),
        });
        settings.bind('task-list', tarefas, 'active', LIGADO);
        group.add(tarefas);

        const contas = new Adw.ActionRow({
            title: tr('Compromissos'),
            subtitle: tr('Vêm das contas on-line do sistema, como a do Google.'),
        });
        const abrir = new Gtk.Button({label: tr('Contas'), valign: Gtk.Align.CENTER});
        abrir.connect('clicked', () => {
            try {
                GioUnix.DesktopAppInfo.new('gnome-online-accounts-panel.desktop').launch([], null);
            } catch (e) {
                window.add_toast(new Adw.Toast({title: tr('Não foi possível abrir as contas: {}', e.message)}));
            }
        });
        contas.add_suffix(abrir);
        group.add(contas);

        // A cidade fica na configuração do próprio GNOME, que é quem busca a previsão.
        const clima = new Gio.Settings({schema_id: 'org.gnome.shell.weather'});
        window._clima = clima;
        const cidade = new Adw.ActionRow({title: tr('Cidade do clima')});
        const tirar = new Gtk.Button({
            icon_name: 'edit-clear-symbolic', tooltip_text: tr('Remover a cidade'),
            valign: Gtk.Align.CENTER, css_classes: ['flat'],
        });
        tirar.connect('clicked', () => clima.reset('locations'));
        const escolher = new Gtk.Button({label: tr('Escolher…'), valign: Gtk.Align.CENTER});
        escolher.connect('clicked', () => this._escolherCidade(window, local => {
            clima.set_boolean('automatic-location', false);
            clima.set_value('locations', new GLib.Variant('av', [local.serialize()]));
        }));
        cidade.add_suffix(tirar);
        cidade.add_suffix(escolher);
        const mostrar = () => {
            const [salva] = clima.get_value('locations').deepUnpack();
            const local = salva ? GWeather.Location.get_world().deserialize(salva) : null;
            tirar.visible = local !== null;
            cidade.subtitle = local ? GLib.markup_escape_text(local.get_name(), -1)
                : tr('Sem cidade, nada é consultado na internet.');
        };
        clima.connect('changed::locations', mostrar);
        mostrar();
        group.add(cidade);
        return group;
    }

    _escolherCidade(window, escolhida) {
        const cidades = [];
        const juntar = local => {
            for (let filho = local.next_child(null); filho; filho = local.next_child(filho)) {
                if (filho.get_level() === GWeather.LocationLevel.CITY)
                    cidades.push({local: filho, nome: filho.get_country_name()
                        ? `${filho.get_name()}, ${filho.get_country_name()}` : filho.get_name()});
                else
                    juntar(filho);
            }
        };
        juntar(GWeather.Location.get_world());
        const simples = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        cidades.forEach(c => (c.chave = simples(c.nome)));

        const busca = new Gtk.SearchEntry({placeholder_text: tr('Nome da cidade'), hexpand: true});
        const lista = new Gtk.ListBox({selection_mode: Gtk.SelectionMode.NONE, css_classes: ['boxed-list'], valign: Gtk.Align.START});
        const dica = new Gtk.Label({wrap: true, css_classes: ['dim-label'], justify: Gtk.Justification.CENTER});
        const caixa = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL, spacing: 12,
            margin_top: 12, margin_bottom: 18, margin_start: 18, margin_end: 18,
        });
        [busca, dica, lista].forEach(w => caixa.append(w));
        const tela = new Adw.ToolbarView({content: new Gtk.ScrolledWindow({child: caixa, vexpand: true})});
        tela.add_top_bar(new Adw.HeaderBar());
        const dialogo = new Adw.Dialog({title: tr('Cidade do clima'), content_width: 420, content_height: 480, child: tela});

        const filtrar = () => {
            lista.remove_all();
            const texto = simples(busca.text.trim());
            const achadas = texto.length < 2 ? [] : cidades.filter(c => c.chave.includes(texto))
                .sort((a, b) => b.chave.startsWith(texto) - a.chave.startsWith(texto) || a.nome.localeCompare(b.nome))
                .slice(0, 20);
            for (const {local, nome} of achadas) {
                const linha = new Adw.ActionRow({title: GLib.markup_escape_text(nome, -1), activatable: true});
                linha.connect('activated', () => {
                    escolhida(local);
                    dialogo.close();
                });
                lista.append(linha);
            }
            lista.visible = achadas.length > 0;
            dica.visible = !achadas.length;
            dica.label = texto.length < 2
                ? tr('A lista só tem cidades com estação de medição. Se a sua não aparecer, escolha uma próxima.')
                : tr('Nenhuma cidade com esse nome. Tente uma próxima.');
        };
        busca.connect('search-changed', filtrar);
        filtrar();
        dialogo.present(window);
        busca.grab_focus();
    }

    // Os serviços que a própria pessoa criou; sem nenhum, só mostra o guia.
    _servicos(settings, window) {
        const nomes = [];
        try {
            const pasta = Gio.File.new_for_path(
                GLib.build_filenamev([GLib.get_user_config_dir(), 'systemd', 'user']));
            for (const info of pasta.enumerate_children('standard::name', Gio.FileQueryInfoFlags.NONE, null)) {
                const nome = info.get_name();
                // Os que têm @ são modelos, e não um serviço que se liga.
                if (nome.endsWith('.service') && !nome.includes('@'))
                    nomes.push(nome);
            }
        } catch {
            // Sem a pasta, ainda não há nenhum.
        }
        const group = new Adw.PreferencesGroup({
            title: tr('Programas em segundo plano'),
            description: tr('Os escolhidos ganham uma chave de ligar e desligar na barra.'),
        });
        const guia = new Adw.ActionRow({
            title: tr('Como preparar um programa'),
            subtitle: tr('Serve para o que roda sem janela, como um servidor ou um gerador de imagens.'),
        });
        const abrir = new Gtk.Button({label: tr('Abrir o guia'), valign: Gtk.Align.CENTER});
        abrir.connect('clicked', () => Gtk.show_uri(window, GUIA, Gdk.CURRENT_TIME));
        guia.add_suffix(abrir);
        if (!nomes.length) {
            group.add(guia);
            return group;
        }
        for (const nome of nomes.sort()) {
            const base = nome.replace(/\.service$/, '');
            const linha = new Adw.SwitchRow({
                title: GLib.markup_escape_text(GioUnix.DesktopAppInfo.new(`${base}.desktop`)?.get_name() ?? base, -1),
                active: settings.get_strv('service-toggles').includes(nome),
            });
            linha.connect('notify::active', () => {
                const outros = settings.get_strv('service-toggles').filter(n => n !== nome);
                settings.set_strv('service-toggles', linha.active ? [...outros, nome] : outros);
            });
            group.add(linha);
        }
        const lugar = this._escolha(settings, 'service-place', tr('Mostrar em'),
            [tr('Configurações rápidas'), tr('Ícone próprio')]);
        lugar.subtitle = tr('O ícone fica ao lado dos downloads e abre a lista dos escolhidos.');
        group.add(lugar);
        const parado = this._escolha(settings, 'idle-services', tr('Quando um deles ficar parado'),
            [tr('Avisar'), tr('Desligar sozinho'), tr('Não fazer nada')]);
        parado.subtitle = tr('Vale para os escolhidos acima que ocupam mais de 300 MB.');
        group.add(parado);
        const minutos = this._numero(settings, 'idle-minutes', tr('Tempo parado'),
            tr('Em minutos sem trabalhar.'), 5, 240, 5);
        const ligar = () => (minutos.sensitive = settings.get_enum('idle-services') !== 2);
        settings.connect('changed::idle-services', ligar);
        ligar();
        group.add(minutos);
        group.add(guia);
        return group;
    }

    _notificacoes(settings) {
        const group = new Adw.PreferencesGroup({title: tr('Notificações')});
        group.add(this._numero(settings, 'notification-size', tr('Tamanho das notificações'),
            tr('Em porcentagem. 100 é o tamanho original.'), 70, 150, 10));

        const linha = new Adw.ActionRow({
            title: tr('Ver um exemplo'),
            subtitle: tr('Mostra uma notificação de teste. Mude o tamanho com ela aberta para comparar.'),
        });
        const botao = new Gtk.Button({label: tr('Mostrar'), valign: Gtk.Align.CENTER});
        botao.connect('clicked', () => this._exemplo());
        linha.add_suffix(botao);
        group.add(linha);
        return group;
    }

    _exemplo() {
        const dicas = {
            urgency: new GLib.Variant('y', 1),
            transient: new GLib.Variant('b', true),
        };
        Gio.DBus.session.call('org.freedesktop.Notifications', '/org/freedesktop/Notifications',
            'org.freedesktop.Notifications', 'Notify',
            new GLib.Variant('(susssasa{sv}i)', ['Beira', this._idExemplo ?? 0,
                'preferences-system-notifications-symbolic', tr('Notificação de exemplo'),
                tr('É assim que os avisos vão aparecer.'), [], dicas, -1]),
            null, Gio.DBusCallFlags.NONE, -1, null, (con, res) => {
                try {
                    [this._idExemplo] = con.call_finish(res).deepUnpack();
                } catch (e) {
                    console.error(e);
                }
            });
    }

    _aparencia(settings) {
        const group = new Adw.PreferencesGroup({title: tr('Aparência')});
        const papel = new Adw.SwitchRow({
            title: tr('Cores do papel de parede'),
            subtitle: tr('A barra e os menus pegam o tom da imagem de fundo.'),
        });
        settings.bind('wallpaper-colors', papel, 'active', LIGADO);
        group.add(papel);
        const destaque = new Adw.SwitchRow({
            title: tr('Cor de destaque do papel de parede'),
            subtitle: tr('Botões ligados e seleções, também nos apps, usam a cor do GNOME mais parecida com a imagem.'),
        });
        settings.bind('wallpaper-accent', destaque, 'active', LIGADO);
        settings.bind('wallpaper-colors', destaque, 'sensitive', Gio.SettingsBindFlags.GET);
        group.add(destaque);
        // <github>
        const arquivos = new Adw.SwitchRow({
            title: tr('App Arquivos no visual da Beira'),
            subtitle: tr('Cantos arredondados e as cores da barra. Vale depois de sair da sessão e entrar de novo.'),
        });
        settings.bind('files-style', arquivos, 'active', Gio.SettingsBindFlags.DEFAULT);
        group.add(arquivos);
        const bloqueio = new Adw.SwitchRow({
            title: tr('Tela de bloqueio'),
            subtitle: tr('Mostra o papel de parede nítido, com o relógio e a senha no visual da barra. Vale no próximo bloqueio.'),
        });
        settings.bind('lock-screen-style', bloqueio, 'active', Gio.SettingsBindFlags.DEFAULT);
        group.add(bloqueio);
        // </github>
        const linha = new Adw.ActionRow({title: tr('Cor da barra')});
        const botao = new Gtk.ColorDialogButton({
            dialog: new Gtk.ColorDialog({title: tr('Cor da barra'), with_alpha: false}),
            valign: Gtk.Align.CENTER,
        });
        const tema = new Gtk.Button({label: tr('Usar a do tema'), valign: Gtk.Align.CENTER});
        tema.connect('clicked', () => settings.reset('bar-color'));
        linha.add_suffix(tema);
        linha.add_suffix(botao);

        const mostrar = () => {
            const cor = settings.get_string('bar-color');
            const rgba = new Gdk.RGBA();
            rgba.parse(cor || (Adw.StyleManager.get_default().dark ? '#1b1b1f' : '#e9edf6'));
            if (!botao.rgba?.equal(rgba))
                botao.rgba = rgba;
            tema.visible = cor !== '';
            linha.subtitle = cor || tr('Acompanha o tema e o papel de parede');
        };
        mostrar();
        botao.connect('notify::rgba', () => {
            const {red, green, blue} = botao.rgba;
            const hex = `#${[red, green, blue]
                .map(c => Math.round(c * 255).toString(16).padStart(2, '0')).join('')}`;
            const doTema = Adw.StyleManager.get_default().dark ? '#1b1b1f' : '#e9edf6';
            if (settings.get_string('bar-color') || hex !== doTema)
                settings.set_string('bar-color', hex);
        });
        settings.connect('changed::bar-color', mostrar);
        group.add(linha);
        this._extras.aparencia().forEach(l => group.add(l));
        group.add(this._numero(settings, 'opacity', tr('Opacidade'),
            tr('Em porcentagem. 100 é sólida; valores menores deixam a barra transparente.'), 20, 100, 5));
        return group;
    }

    _versao(settings, window) {
        const group = new Adw.PreferencesGroup({title: tr('Versão')});
        this._extras.versao(settings).forEach(linha => group.add(linha));

        const problema = new Adw.ActionRow({
            title: tr('Relatar um problema'),
            subtitle: this._extras.explicacaoDoRelatorio,
        });
        const relatar = new Gtk.Button({label: tr('Ver relatório…'), valign: Gtk.Align.CENTER});
        relatar.connect('clicked', () => {
            relatar.sensitive = false;
            this._extras.relatorio((erro, saida) => {
                relatar.sensitive = true;
                if (erro === null)
                    this._relatorio(window, `${saida.trim()}\n\n${this._opcoesMudadas(settings)}`);
                else
                    window.add_toast(new Adw.Toast({title: tr('Não foi possível montar o relatório: {}', erro)}));
            });
        });
        problema.add_suffix(relatar);
        group.add(problema);
        return group;
    }

    // Só ligado, desligado, números e escolhas: textos podem ter algo pessoal.
    _opcoesMudadas(settings) {
        const esquema = settings.settings_schema;
        const mudadas = esquema.list_keys().filter(chave => {
            const tipo = esquema.get_key(chave).get_value_type().dup_string();
            const escolha = esquema.get_key(chave).get_range().deepUnpack()[0] === 'enum';
            return settings.get_user_value(chave) !== null && (['b', 'i'].includes(tipo) || escolha);
        }).map(chave => `${chave}: ${settings.get_value(chave).deepUnpack()}`);
        const monitores = Gdk.Display.get_default().get_monitors().get_n_items();
        return [tr('Monitores: {}', monitores), tr('Opções mudadas:'), ...mudadas.length ? mudadas : [tr('nenhuma')]].join('\n');
    }

    _relatorio(window, texto) {
        const campo = new Gtk.TextView({
            editable: false, monospace: true, wrap_mode: Gtk.WrapMode.WORD_CHAR,
            top_margin: 12, bottom_margin: 12, left_margin: 12, right_margin: 12,
        });
        campo.buffer.text = texto;
        const dialogo = new Adw.AlertDialog({
            heading: tr('Relatório'),
            body: tr('Confira o texto: no GitHub, ele fica público. Depois de colar, apague o que não quiser mostrar.'),
            extra_child: new Gtk.ScrolledWindow({
                child: campo, height_request: 320, width_request: 460, css_classes: ['card'],
            }),
            close_response: 'fechar',
        });
        dialogo.add_response('fechar', tr('Fechar'));
        dialogo.add_response('copiar', tr('Copiar'));
        dialogo.add_response('github', tr('Copiar e abrir o GitHub'));
        dialogo.set_response_appearance('github', Adw.ResponseAppearance.SUGGESTED);
        dialogo.connect('response', (_d, resposta) => {
            if (resposta === 'fechar')
                return;
            window.get_clipboard().set(texto);
            window.add_toast(new Adw.Toast({title: tr('Relatório copiado')}));
            if (resposta === 'github')
                Gtk.show_uri(window, PROBLEMAS, Gdk.CURRENT_TIME);
        });
        dialogo.present(window);
    }

    _numero(settings, chave, titulo, subtitulo, minimo, maximo, passo) {
        const linha = Adw.SpinRow.new_with_range(minimo, maximo, passo);
        linha.title = titulo;
        linha.subtitle = subtitulo;
        settings.bind(chave, linha, 'value', LIGADO);
        return linha;
    }
}
