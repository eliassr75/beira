import Adw from 'gi://Adw';
import Gdk from 'gi://Gdk';
import Gio from 'gi://Gio';
import GioUnix from 'gi://GioUnix';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';
import GWeather from 'gi://GWeather?version=4.0';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

const GSCONNECT = 'gsconnect@andyholmes.github.io';
const PROBLEMAS = 'https://github.com/eliassr75/beira/issues/new?template=problema.md';
const LIGADO = Gio.SettingsBindFlags.DEFAULT;

export default class ChromeosShelfPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        window._settings = settings;
        window.set_default_size(640, 720);

        const page = new Adw.PreferencesPage();
        page.add(this._tamanho(settings));
        page.add(this._comportamento(settings));
        page.add(this._janelas(settings));
        page.add(this._cantos(settings));
        page.add(this._calendario(settings, window));
        const servicos = this._servicos(settings);
        if (servicos)
            page.add(servicos);
        page.add(this._bateria(settings));
        page.add(this._celular(settings));
        page.add(this._texto());
        page.add(this._notificacoes(settings));
        page.add(this._aparencia(settings));
        page.add(this._versao(settings, window));
        page.add(this._restaurar(window));
        window.add(page);
    }

    _tamanho(settings) {
        const group = new Adw.PreferencesGroup({title: 'Tamanho'});
        group.add(this._numero(settings, 'shelf-height', 'Altura da barra', 'Em pixels', 36, 72, 2));
        group.add(this._numero(settings, 'icon-size', 'Tamanho dos ícones', 'Em pixels', 20, 48, 2));
        return group;
    }

    _comportamento(settings) {
        const group = new Adw.PreferencesGroup({title: 'Comportamento'});
        const ocultar = new Adw.SwitchRow({
            title: 'Ocultar automaticamente',
            subtitle: 'Some quando uma janela passa por cima. Encoste o mouse na borda de baixo para ver a barra.',
        });
        settings.bind('autohide', ocultar, 'active', LIGADO);
        group.add(ocultar);

        const monitores = new Adw.SwitchRow({
            title: 'Barra em todos os monitores',
            subtitle: 'Nos outros monitores, ela mostra o launcher, os apps e a hora.',
        });
        settings.bind('all-monitors', monitores, 'active', LIGADO);
        group.add(monitores);

        const teclaSuper = new Adw.SwitchRow({
            title: 'Tecla Super abre o launcher',
            subtitle: 'Desligada, a tecla abre a visão geral das janelas.',
        });
        settings.bind('super-launcher', teclaSuper, 'active', LIGADO);
        group.add(teclaSuper);

        const arquivos = new Adw.SwitchRow({
            title: 'Arquivos na busca do launcher',
            subtitle: 'Mostra arquivos pelo nome, junto com os apps.',
        });
        settings.bind('launcher-files', arquivos, 'active', LIGADO);
        group.add(arquivos);

        const web = this._escolha(settings, 'web-search', 'Pesquisa na web',
            ['Google', 'DuckDuckGo', 'Bing', 'Não pesquisar']);
        web.subtitle = 'Onde o launcher pesquisa. Nada é enviado enquanto você digita.';
        group.add(web);

        const previas = new Adw.SwitchRow({
            title: 'Prévias das janelas',
            subtitle: 'Mostra miniaturas ao passar o mouse no ícone de um app aberto.',
        });
        settings.bind('window-previews', previas, 'active', LIGADO);
        group.add(previas);

        const selos = new Adw.SwitchRow({
            title: 'Contador de não lidas',
            subtitle: 'Mostra o número no ícone dos apps que o informam.',
        });
        settings.bind('unread-badges', selos, 'active', LIGADO);
        group.add(selos);

        const alternar = new Adw.SwitchRow({
            title: 'Miniaturas no Alt+Tab',
            subtitle: 'Mostra as janelas abertas em tamanho maior, com o visual da barra.',
        });
        settings.bind('window-switcher', alternar, 'active', LIGADO);
        group.add(alternar);

        const memoria = new Adw.SwitchRow({
            title: 'Aviso de memória',
            subtitle: 'Avisa antes de o computador travar e oferece fechar o app que mais pesa.',
        });
        settings.bind('memory-warning', memoria, 'active', LIGADO);
        group.add(memoria);

        const tote = new Adw.SwitchRow({
            title: 'Downloads e capturas',
            subtitle: 'Mostra um botão ao lado da data para capturar ou gravar a tela e achar os arquivos recentes.',
        });
        settings.bind('tote', tote, 'active', LIGADO);
        group.add(tote);

        const captura = new Adw.SwitchRow({
            title: 'Miniatura da captura',
            subtitle: 'Depois de capturar a tela, mostra a imagem no canto para abrir, copiar o texto ou apagar.',
        });
        settings.bind('capture-thumbnail', captura, 'active', LIGADO);
        group.add(captura);

        const historico = new Adw.SwitchRow({
            title: 'Histórico de cópias e emojis',
            subtitle: 'Super+V mostra os últimos 20 itens copiados e os emojis. Só os itens fixados são gravados em disco.',
        });
        settings.bind('clipboard-history', historico, 'active', LIGADO);
        group.add(historico);

        const nota = new Adw.SwitchRow({
            title: 'Nota rápida',
            subtitle: 'Mostra na barra um bloquinho que salva sozinho. Super+Shift+N também abre.',
        });
        settings.bind('quick-note', nota, 'active', LIGADO);
        group.add(nota);

        const mesas = new Adw.SwitchRow({
            title: 'Mesas com nome',
            subtitle: 'Mostra ao lado do launcher a área de trabalho atual, para trocar, criar e dar nome. As mesas vazias deixam de sumir sozinhas.',
        });
        settings.bind('named-desks', mesas, 'active', LIGADO);
        group.add(mesas);

        const retomar = this._escolha(settings, 'resume-apps', 'Continuar de onde parou',
            ['Perguntar ao entrar', 'Reabrir sempre', 'Não reabrir']);
        retomar.subtitle = 'Reabre os apps que estavam abertos, no mesmo lugar.';
        group.add(retomar);
        group.add(this._escolha(settings, 'apps-position', 'Posição dos apps', ['Centro', 'Esquerda']));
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
        const group = new Adw.PreferencesGroup({title: 'Bateria'});
        const ligar = new Adw.SwitchRow({
            title: 'Economia de bateria',
            subtitle: 'Liga o modo de economia no nível escolhido e volta ao anterior quando você liga o carregador.',
        });
        settings.bind('battery-saver', ligar, 'active', LIGADO);
        group.add(ligar);
        const nivel = this._numero(settings, 'battery-saver-level', 'Ligar quando chegar a',
            'Em porcentagem. Sem esta opção, o GNOME só economiza com a bateria no fim.', 10, 80, 5);
        settings.bind('battery-saver', nivel, 'sensitive', Gio.SettingsBindFlags.GET);
        group.add(nivel);
        return group;
    }

    _celular(settings) {
        const group = new Adw.PreferencesGroup({title: 'Celular'});
        const mostrar = new Adw.SwitchRow({
            title: 'Celular na barra',
            subtitle: 'Mostra a bateria e envia arquivos quando o celular está conectado.',
        });
        settings.bind('phone', mostrar, 'active', LIGADO);
        group.add(mostrar);

        const instalado = [GLib.get_user_data_dir(), ...GLib.get_system_data_dirs()].some(pasta =>
            GLib.file_test(GLib.build_filenamev([pasta, 'gnome-shell', 'extensions', GSCONNECT]), GLib.FileTest.IS_DIR));
        if (instalado)
            return group;
        group.add(this._instalar({
            titulo: 'Conectar um Android',
            subtitulo: 'Instala o GSConnect neste computador. No celular, instale o app KDE Connect.',
            script: 'celular.sh',
            pronto: 'Pronto. Saia da sessão e entre de novo; depois, pareie pelo app KDE Connect no celular.',
        }));
        return group;
    }

    _texto() {
        const group = new Adw.PreferencesGroup({title: 'Copiar texto da tela'});
        if (GLib.find_program_in_path('tesseract')) {
            group.add(new Adw.ActionRow({
                title: 'Leitor de texto instalado',
                subtitle: 'Use Super+Shift+T ou o botão no menu de downloads e capturas. A leitura é feita neste computador.',
            }));
        } else {
            group.add(this._instalar({
                titulo: 'Leitor de texto',
                subtitulo: 'Instala o Tesseract, com português e inglês (cerca de 10 MB). A leitura é feita neste computador.',
                script: 'texto.sh',
                pronto: 'Pronto. Use Super+Shift+T e arraste sobre o texto.',
            }));
        }
        return group;
    }

    _instalar({titulo, subtitulo, script, pronto}) {
        const linha = new Adw.ActionRow({title: titulo, subtitle: subtitulo});
        const botao = new Gtk.Button({label: 'Instalar', valign: Gtk.Align.CENTER});
        botao.connect('clicked', () => {
            botao.sensitive = false;
            linha.subtitle = 'Instalando…';
            this._ferramenta([script], erro => {
                botao.sensitive = erro !== null;
                botao.visible = erro !== null;
                linha.subtitle = erro === null ? pronto
                    : `Não foi possível instalar: ${GLib.markup_escape_text(erro, -1)}`;
            });
        });
        linha.add_suffix(botao);
        return linha;
    }

    _janelas(settings) {
        const group = new Adw.PreferencesGroup({title: 'Encaixe de janelas'});
        const formatos = new Adw.SwitchRow({
            title: 'Formatos de encaixe',
            subtitle: 'Arraste uma janela até perto do topo, ou use Super+Z, para escolher onde ela fica.',
        });
        settings.bind('snap-layouts', formatos, 'active', LIGADO);
        group.add(formatos);

        const sugestoes = new Adw.SwitchRow({
            title: 'Sugerir o par',
            subtitle: 'Depois de encaixar, mostra as outras janelas para ocupar o espaço que sobrou.',
        });
        settings.bind('snap-suggestions', sugestoes, 'active', LIGADO);
        settings.bind('snap-layouts', sugestoes, 'sensitive', Gio.SettingsBindFlags.GET);
        group.add(sugestoes);
        return group;
    }

    _cantos(settings) {
        const group = new Adw.PreferencesGroup({
            title: 'Cantos da tela',
            description: 'Empurre o mouse contra um canto da tela principal.',
        });
        const acoes = ['Nada', 'Ver as janelas', 'Área de trabalho', 'Abrir o launcher'];
        for (const [chave, titulo] of [['corner-top-left', 'Superior esquerdo'], ['corner-top-right', 'Superior direito'],
            ['corner-bottom-left', 'Inferior esquerdo'], ['corner-bottom-right', 'Inferior direito']]) {
            const linha = this._escolha(settings, chave, titulo, acoes);
            if (chave === 'corner-top-left') {
                const sistema = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
                const mostrar = () => {
                    const doGnome = sistema.get_boolean('enable-hot-corners');
                    linha.sensitive = !doGnome;
                    linha.subtitle = doGnome ? 'Em uso pelo canto ativo do GNOME, em Configurações → Multitarefa.' : '';
                };
                sistema.connect('changed::enable-hot-corners', mostrar);
                mostrar();
            }
            group.add(linha);
        }
        return group;
    }

    _calendario(settings, window) {
        const group = new Adw.PreferencesGroup({title: 'Calendário'});
        const resumo = new Adw.SwitchRow({
            title: 'Resumo no menu da data',
            subtitle: 'Mostra os compromissos dos próximos dias e o clima.',
        });
        settings.bind('calendar-summary', resumo, 'active', LIGADO);
        group.add(resumo);

        const contas = new Adw.ActionRow({
            title: 'Compromissos',
            subtitle: 'Vêm das contas on-line do sistema, como a do Google.',
        });
        const abrir = new Gtk.Button({label: 'Contas', valign: Gtk.Align.CENTER});
        abrir.connect('clicked', () => {
            try {
                GioUnix.DesktopAppInfo.new('gnome-online-accounts-panel.desktop').launch([], null);
            } catch (e) {
                window.add_toast(new Adw.Toast({title: `Não foi possível abrir as contas: ${e.message}`}));
            }
        });
        contas.add_suffix(abrir);
        group.add(contas);

        // A cidade fica na configuração do próprio GNOME, que é quem busca a previsão.
        const clima = new Gio.Settings({schema_id: 'org.gnome.shell.weather'});
        window._clima = clima;
        const cidade = new Adw.ActionRow({title: 'Cidade do clima'});
        const tirar = new Gtk.Button({
            icon_name: 'edit-clear-symbolic', tooltip_text: 'Remover a cidade',
            valign: Gtk.Align.CENTER, css_classes: ['flat'],
        });
        tirar.connect('clicked', () => clima.reset('locations'));
        const escolher = new Gtk.Button({label: 'Escolher…', valign: Gtk.Align.CENTER});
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
                : 'Sem cidade, nada é consultado na internet.';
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

        const busca = new Gtk.SearchEntry({placeholder_text: 'Nome da cidade', hexpand: true});
        const lista = new Gtk.ListBox({selection_mode: Gtk.SelectionMode.NONE, css_classes: ['boxed-list'], valign: Gtk.Align.START});
        const dica = new Gtk.Label({wrap: true, css_classes: ['dim-label'], justify: Gtk.Justification.CENTER});
        const caixa = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL, spacing: 12,
            margin_top: 12, margin_bottom: 18, margin_start: 18, margin_end: 18,
        });
        [busca, dica, lista].forEach(w => caixa.append(w));
        const tela = new Adw.ToolbarView({content: new Gtk.ScrolledWindow({child: caixa, vexpand: true})});
        tela.add_top_bar(new Adw.HeaderBar());
        const dialogo = new Adw.Dialog({title: 'Cidade do clima', content_width: 420, content_height: 480, child: tela});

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
                ? 'A lista só tem cidades com estação de medição. Se a sua não aparecer, escolha uma próxima.'
                : 'Nenhuma cidade com esse nome. Tente uma próxima.';
        };
        busca.connect('search-changed', filtrar);
        filtrar();
        dialogo.present(window);
        busca.grab_focus();
    }

    // Os serviços que a própria pessoa criou; sem nenhum, o grupo não aparece.
    _servicos(settings) {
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
            return null;
        }
        if (!nomes.length)
            return null;
        const group = new Adw.PreferencesGroup({
            title: 'Programas em segundo plano',
            description: 'Os escolhidos ganham um botão de ligar e desligar nas configurações rápidas.',
        });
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
        const parado = this._escolha(settings, 'idle-services', 'Quando um deles ficar parado',
            ['Avisar', 'Desligar sozinho', 'Não fazer nada']);
        parado.subtitle = 'Vale para os escolhidos acima que ocupam mais de 300 MB.';
        group.add(parado);
        const minutos = this._numero(settings, 'idle-minutes', 'Tempo parado',
            'Em minutos sem trabalhar.', 5, 240, 5);
        const ligar = () => (minutos.sensitive = settings.get_enum('idle-services') !== 2);
        settings.connect('changed::idle-services', ligar);
        ligar();
        group.add(minutos);
        return group;
    }

    _notificacoes(settings) {
        const group = new Adw.PreferencesGroup({title: 'Notificações'});
        group.add(this._numero(settings, 'notification-size', 'Tamanho das notificações',
            'Em porcentagem. 100 é o tamanho original.', 70, 150, 10));

        const linha = new Adw.ActionRow({
            title: 'Ver um exemplo',
            subtitle: 'Mostra uma notificação de teste. Mude o tamanho com ela aberta para comparar.',
        });
        const botao = new Gtk.Button({label: 'Mostrar', valign: Gtk.Align.CENTER});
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
                'preferences-system-notifications-symbolic', 'Notificação de exemplo',
                'É assim que os avisos vão aparecer.', [], dicas, -1]),
            null, Gio.DBusCallFlags.NONE, -1, null, (con, res) => {
                try {
                    [this._idExemplo] = con.call_finish(res).deepUnpack();
                } catch (e) {
                    console.error(e);
                }
            });
    }

    _aparencia(settings) {
        const group = new Adw.PreferencesGroup({title: 'Aparência'});
        const papel = new Adw.SwitchRow({
            title: 'Cores do papel de parede',
            subtitle: 'A barra e os menus pegam o tom da imagem de fundo.',
        });
        settings.bind('wallpaper-colors', papel, 'active', LIGADO);
        group.add(papel);
        const destaque = new Adw.SwitchRow({
            title: 'Cor de destaque do papel de parede',
            subtitle: 'Botões ligados e seleções, também nos apps, usam a cor do GNOME mais parecida com a imagem.',
        });
        settings.bind('wallpaper-accent', destaque, 'active', LIGADO);
        settings.bind('wallpaper-colors', destaque, 'sensitive', Gio.SettingsBindFlags.GET);
        group.add(destaque);
        const linha = new Adw.ActionRow({title: 'Cor da barra'});
        const botao = new Gtk.ColorDialogButton({
            dialog: new Gtk.ColorDialog({title: 'Cor da barra', with_alpha: false}),
            valign: Gtk.Align.CENTER,
        });
        const tema = new Gtk.Button({label: 'Usar a do tema', valign: Gtk.Align.CENTER});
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
            linha.subtitle = cor || 'Acompanha o tema e o papel de parede';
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
        group.add(this._fonte());
        group.add(this._numero(settings, 'opacity', 'Opacidade',
            'Em porcentagem. 100 é sólida; valores menores deixam a barra transparente.', 20, 100, 5));
        return group;
    }

    // A fonte em uso é a do sistema: a chave mostra e muda essa configuração.
    _fonte() {
        const sistema = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
        const ligada = () => sistema.get_string('font-name').startsWith('Google Sans Flex ');
        const explicacao = 'Usa a Google Sans Flex no sistema. Na primeira vez, baixa 4 MB do Google Fonts.';
        const linha = new Adw.SwitchRow({
            title: 'Fonte do ChromeOS', subtitle: explicacao, active: ligada(),
        });
        const mostrar = () => (linha.active = ligada());
        sistema.connect('changed::font-name', mostrar);
        linha.connect('notify::active', () => {
            if (linha.active === ligada())
                return;
            linha.sensitive = false;
            this._ferramenta(['visual.sh', linha.active ? 'fonte' : 'sem-fonte'], erro => {
                linha.sensitive = true;
                linha.subtitle = erro === null ? explicacao : `Não foi possível trocar a fonte: ${erro}`;
                mostrar();
            });
        });
        return linha;
    }

    _versao(settings, window) {
        const group = new Adw.PreferencesGroup({title: 'Versão'});
        const avisar = new Adw.SwitchRow({
            title: 'Avisar sobre versões novas',
            subtitle: 'Uma vez por dia, consulta o GitHub. Nada é instalado sem o seu clique.',
        });
        settings.bind('update-check', avisar, 'active', LIGADO);
        group.add(avisar);

        const linha = new Adw.ActionRow({title: `Beira ${this.metadata['version-name']}`});
        const botao = new Gtk.Button({label: 'Procurar atualização', valign: Gtk.Align.CENTER});
        let nova = '';
        const falhou = erro => (linha.subtitle = GLib.markup_escape_text(`Não deu certo: ${erro}`, -1));
        botao.connect('clicked', () => {
            botao.sensitive = false;
            linha.subtitle = nova ? 'Instalando…' : 'Procurando…';
            this._ferramenta(['atualizar.py', nova ? 'instalar' : 'procurar'], (erro, saida) => {
                botao.sensitive = true;
                if (erro !== null) {
                    falhou(erro);
                } else if (nova) {
                    linha.subtitle = `Versão ${nova} instalada. Saia da sessão e entre de novo.`;
                    botao.visible = false;
                } else {
                    nova = saida.trim();
                    linha.subtitle = nova ? `A versão ${nova} está disponível.` : 'Você tem a versão mais recente.';
                    if (nova) {
                        botao.label = 'Atualizar';
                        botao.add_css_class('suggested-action');
                    }
                }
            });
        });
        linha.add_suffix(botao);
        group.add(linha);

        const problema = new Adw.ActionRow({
            title: 'Relatar um problema',
            subtitle: 'Junta as versões e os erros da barra para você conferir antes. Nada é enviado sozinho.',
        });
        const relatar = new Gtk.Button({label: 'Ver relatório…', valign: Gtk.Align.CENTER});
        relatar.connect('clicked', () => {
            relatar.sensitive = false;
            this._ferramenta(['relatorio.py'], (erro, saida) => {
                relatar.sensitive = true;
                if (erro === null)
                    this._relatorio(window, `${saida.trim()}\n\n${this._opcoesMudadas(settings)}`);
                else
                    window.add_toast(new Adw.Toast({title: `Não foi possível montar o relatório: ${erro}`}));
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
        return [`Monitores: ${monitores}`, 'Opções mudadas:', ...mudadas.length ? mudadas : ['nenhuma']].join('\n');
    }

    _relatorio(window, texto) {
        const campo = new Gtk.TextView({
            editable: false, monospace: true, wrap_mode: Gtk.WrapMode.WORD_CHAR,
            top_margin: 12, bottom_margin: 12, left_margin: 12, right_margin: 12,
        });
        campo.buffer.text = texto;
        const dialogo = new Adw.AlertDialog({
            heading: 'Relatório',
            body: 'Confira o texto: no GitHub, ele fica público. Depois de colar, apague o que não quiser mostrar.',
            extra_child: new Gtk.ScrolledWindow({
                child: campo, height_request: 320, width_request: 460, css_classes: ['card'],
            }),
            close_response: 'fechar',
        });
        dialogo.add_response('fechar', 'Fechar');
        dialogo.add_response('copiar', 'Copiar');
        dialogo.add_response('github', 'Copiar e abrir o GitHub');
        dialogo.set_response_appearance('github', Adw.ResponseAppearance.SUGGESTED);
        dialogo.connect('response', (_d, resposta) => {
            if (resposta === 'fechar')
                return;
            window.get_clipboard().set(texto);
            window.add_toast(new Adw.Toast({title: 'Relatório copiado'}));
            if (resposta === 'github')
                Gtk.show_uri(window, PROBLEMAS, Gdk.CURRENT_TIME);
        });
        dialogo.present(window);
    }

    _restaurar(window) {
        const group = new Adw.PreferencesGroup();
        const linha = new Adw.ActionRow({
            title: 'Restaurar visual original',
            subtitle: 'Remove esta barra e devolve a dock e a barra superior do Ubuntu.',
        });
        const botao = new Gtk.Button({
            label: 'Restaurar…', valign: Gtk.Align.CENTER, css_classes: ['destructive-action'],
        });
        botao.connect('clicked', () => this._confirmar(window));
        linha.add_suffix(botao);
        group.add(linha);
        return group;
    }

    _confirmar(window) {
        const dialogo = new Adw.AlertDialog({
            heading: 'Restaurar o visual original?',
            body: 'A Beira será removida e a dock do Ubuntu voltará. Seus apps e arquivos não são afetados.',
            close_response: 'cancelar',
        });
        dialogo.add_response('cancelar', 'Cancelar');
        dialogo.add_response('restaurar', 'Restaurar');
        dialogo.set_response_appearance('restaurar', Adw.ResponseAppearance.DESTRUCTIVE);
        dialogo.connect('response', (_d, resposta) => {
            if (resposta === 'restaurar')
                this._executar(window);
        });
        dialogo.present(window);
    }

    _executar(window) {
        this._ferramenta(['restaurar.sh'], erro => {
            if (erro === null)
                window.close();
            else
                window.add_toast(new Adw.Toast({title: `Não foi possível restaurar: ${erro}`}));
        });
    }

    // Roda um script da barra; ao terminar, passa null ou a mensagem de erro, e a saída.
    _ferramenta([script, ...argumentos], pronto) {
        try {
            const caminho = this.dir.get_child('ferramentas').get_child(script).get_path();
            const processo = Gio.Subprocess.new([caminho, ...argumentos],
                Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE);
            processo.communicate_utf8_async(null, null, (p, res) => {
                const [, saida, erro] = p.communicate_utf8_finish(res);
                pronto(p.get_successful() ? null : erro.trim().split('\n').at(-1) || 'erro desconhecido', saida);
            });
        } catch (e) {
            pronto(e.message);
        }
    }

    _numero(settings, chave, titulo, subtitulo, minimo, maximo, passo) {
        const linha = Adw.SpinRow.new_with_range(minimo, maximo, passo);
        linha.title = titulo;
        linha.subtitle = subtitulo;
        settings.bind(chave, linha, 'value', LIGADO);
        return linha;
    }
}
