import Adw from 'gi://Adw';
import Gdk from 'gi://Gdk';
import Gio from 'gi://Gio';
import GioUnix from 'gi://GioUnix';
import GObject from 'gi://GObject';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';
import GWeather from 'gi://GWeather?version=4.0';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

import {grupoDeAparencia, grupoDoTema} from './aparencia.js';
import {copiar, lerCopia, restaurar} from './copia.js';
import {Extras} from './extras.js';
import {ACOES, PERFIS} from './listaperfis.js';
import {MODULOS} from './listacentral.js';
import {ordemDosModulos} from './logica.js';
import {emPortugues, tr} from './textos.js';

const GSCONNECT = 'gsconnect@andyholmes.github.io';
const PROBLEMAS = 'https://github.com/eliassr75/beira/issues/new?template=problema.md';
const GUIA = `https://github.com/eliassr75/beira/blob/main/docs/${emPortugues ? 'segundo-plano' : 'background-programs'}.md`;
const LIGADO = Gio.SettingsBindFlags.DEFAULT;

export default class ChromeosShelfPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        window._settings = settings;
        window.set_default_size(720, 760);
        window.search_enabled = true;
        const estilo = new Gtk.CssProvider();
        estilo.load_from_string(`
            .beira-ajustes headerbar { box-shadow: none; }
            .beira-ajustes .boxed-list { border-radius: 12px; }
            .beira-ajustes .boxed-list > row { padding: 6px 14px; }
            .beira-ajustes button:not(.circular) { border-radius: 8px; }
            .beira-ajustes switch { border-radius: 16px; }
        `);
        const tela = window.get_display();
        Gtk.StyleContext.add_provider_for_display(tela, estilo, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION);
        const atualizar = () => {
            if (settings.get_string('shelf-layout') === 'macos')
                window.add_css_class('beira-ajustes');
            else
                window.remove_css_class('beira-ajustes');
        };
        const sinal = settings.connect('changed::shelf-layout', atualizar);
        atualizar();
        window.connect('close-request', () => {
            settings.disconnect(sinal);
            Gtk.StyleContext.remove_provider_for_display(tela, estilo);
            return false;
        });

        this._extras = new Extras(this);
        const servicos = this._servicos(settings, window);
        const perfis = this._perfis(settings);
        const paginas = [
            [tr('Barra'), 'user-desktop-symbolic', [
                ...this._extras.inicio(), this._tamanho(settings), this._launcher(settings),
            ]],
            [tr('Visual'), 'applications-graphics-symbolic', [
                grupoDoTema(settings, window, this._extras), this._cores(settings),
                grupoDeAparencia(settings, window, this.dir),
                // <github>
                this._visual(settings),
                // </github>
            ]],
            [tr('Janelas'), 'focus-windows-symbolic', [
                this._janelas(settings), this._encaixe(settings), this._mesas(settings), this._cantos(settings),
            ]],
            [tr('Dia a dia'), 'x-office-calendar-symbolic', [
                this._copias(settings), this._texto(settings), this._calendario(settings, window),
                this._notificacoes(settings), this._celular(settings),
            ]],
            [tr('Sistema'), 'computer-symbolic', [
                perfis, this._central(settings), this._desempenho(settings), this._bateria(settings), servicos,
            ]],
            [tr('Sobre'), 'help-about-symbolic', [
                this._copia(settings, window), this._versao(settings, window), ...this._extras.final(window),
            ]],
        ].map(([title, icon_name, grupos]) => {
            const pagina = new Adw.PreferencesPage({title, icon_name});
            grupos.forEach(grupo => pagina.add(grupo));
            window.add(pagina);
            return pagina;
        });

        // Quem vem de um menu da barra cai direto na parte dele.
        const partes = {programas: servicos, perfis};
        const irPara = () => {
            const grupo = partes[settings.get_string('preferences-at')];
            if (!grupo)
                return;
            settings.reset('preferences-at');
            window.visible_page = paginas.find(pagina => grupo.is_ancestor(pagina));
            // Só depois que a janela tem tamanho dá para saber onde o grupo está.
            GLib.timeout_add_once(GLib.PRIORITY_DEFAULT, 250, () => {
                const rolagem = grupo.get_ancestor(Gtk.ScrolledWindow);
                const [certo, area] = rolagem ? grupo.compute_bounds(rolagem) : [false];
                grupo.child_focus(Gtk.DirectionType.TAB_FORWARD);
                if (certo)
                    rolagem.vadjustment.value += area.get_y() - 12;
            });
        };
        settings.connect('changed::preferences-at', irPara);
        window.connect('map', irPara);
    }

    _chave(settings, chave, title, subtitle) {
        const linha = new Adw.SwitchRow({title, subtitle});
        settings.bind(chave, linha, 'active', LIGADO);
        return linha;
    }

    _tamanho(settings) {
        const group = new Adw.PreferencesGroup({title: tr('Tamanho e posição')});
        const tema = this._escolha(settings, 'shelf-layout', tr('Tema da Beira'), ['ChromeOS', 'macOS']);
        tema.subtitle = tr('Barra única ou painel superior com dock flutuante.');
        group.add(tema);
        const altura = this._numero(settings, 'shelf-height', tr('Altura da barra'), tr('Em pixels'), 36, 72, 2);
        const icones = this._numero(settings, 'icon-size', tr('Tamanho dos ícones'), tr('Em pixels'), 20, 48, 2);
        const dock = this._numero(settings, 'dock-icon-size', tr('Tamanho dos ícones'), tr('Em pixels'), 20, 64, 2);
        group.add(altura);
        group.add(icones);
        const borda = this._escolha(settings, 'dock-position', tr('Posição da dock'),
            [tr('Embaixo'), tr('Esquerda'), tr('Direita')]);
        group.add(borda);
        group.add(dock);
        const zoom = this._numero(settings, 'dock-magnification', tr('Ampliação da dock'),
            tr('Percentual adicional ao passar o ponteiro'), 0, 50, 5);
        const economia = this._chave(settings, 'dock-power-save', tr('Modo econômico da dock'),
            tr('Pausa desfoque, ampliação, salto e funil sem alterar os ajustes.'));
        group.add(economia);
        group.add(zoom);
        const funil = this._chave(settings, 'dock-funnel', tr('Efeito de funil ao minimizar e restaurar'), '');
        group.add(funil);
        const leque = this._chave(settings, 'downloads-fan', tr('Downloads em leque'), '');
        const nome = this._chave(settings, 'downloads-by-name', tr('Ordenar Downloads por nome'),
            tr('Ordena apenas os nove arquivos mais recentes.'));
        group.add(leque);
        group.add(nome);
        const posicao = this._escolha(settings, 'apps-position', tr('Posição dos apps'), [tr('Centro'), tr('Esquerda')]);
        const vidro = this._chave(settings, 'dock-blur', tr('Desfoque da dock'),
            tr('Desligue para reduzir o uso da placa de vídeo.'));
        group.add(vidro);
        for (const linha of [zoom, funil, vidro])
            economia.bind_property('active', linha, 'sensitive',
                GObject.BindingFlags.SYNC_CREATE | GObject.BindingFlags.INVERT_BOOLEAN);
        const privado = this._chave(settings, 'share-privacy', tr('Proteger ao compartilhar a tela'),
            tr('Esconde avisos, buscas, cópias, notas e arquivos recentes durante a transmissão ou gravação.'));
        group.add(privado);
        const paginas = this._chave(settings, 'launcher-pages', tr('Apps em páginas'),
            tr('No launcher, arraste para mudar a ordem ou solte um app sobre outro para criar uma pasta.'));
        const alfabetica = new Gtk.Button({label: tr('Ordem alfabética'), valign: Gtk.Align.CENTER, css_classes: ['flat']});
        alfabetica.connect('clicked', () => settings.reset('launcher-order'));
        const temOrdem = () => (alfabetica.visible = settings.get_strv('launcher-order').length > 0);
        settings.connect('changed::launcher-order', temOrdem);
        temOrdem();
        paginas.add_suffix(alfabetica);
        group.add(paginas);
        group.add(this._chave(settings, 'side-groups', tr('Grupos de janelas ao lado'),
            tr('Deixa na tela só o grupo em uso; os outros esperam em miniatura na lateral. Botão direito junta ao grupo atual.')));
        const recentes = this._chave(settings, 'dock-recent-apps', tr('Apps recentes na dock'),
            tr('Mostra até três apps fechados. Desligar limpa a lista.'));
        group.add(recentes);
        const atalhos = [];
        for (const [chave, title, tecla] of [['mac-hide-app', tr('Ocultar aplicativo'), 'h'],
            ['mac-quit-app', tr('Encerrar aplicativo'), 'q']]) {
            const linha = new Adw.SwitchRow({title});
            const atualizar = () => {
                const lista = settings.get_strv(chave);
                linha.subtitle = (lista.length ? lista : [`<Super><Shift>${tecla}`])
                    .map(a => Gtk.accelerator_get_label(...Gtk.accelerator_parse(a).slice(1))).join(', ');
                linha.active = lista.length > 0;
            };
            atualizar();
            settings.connect('changed::' + chave, atualizar);
            linha.connect('notify::active', () => {
                if (linha.active !== (settings.get_strv(chave).length > 0))
                    settings.set_strv(chave, linha.active ? [`<Super><Shift>${tecla}`] : []);
            });
            group.add(linha);
            atalhos.push(linha);
        }
        const pastas = this._pastasDaDock(settings);
        group.add(pastas);
        const ajustar = () => {
            posicao.visible = tema.selected === 0;
            altura.visible = icones.visible = posicao.visible;
            for (const linha of [...atalhos, economia, funil, leque, nome, zoom, borda, dock, vidro, privado, recentes, pastas])
                linha.visible = !posicao.visible;
        };
        tema.connect('notify::selected', ajustar);
        ajustar();
        group.add(posicao);
        group.add(this._chave(settings, 'autohide', tr('Ocultar automaticamente'),
            tr('Some quando uma janela passa por cima. Encoste o mouse na borda de baixo para ver a barra.')));
        group.add(this._chave(settings, 'all-monitors', tr('Barra em todos os monitores'),
            tr('Mostra a barra ou a dock em cada tela. O painel superior fica no monitor principal.')));
        return group;
    }

    _pastasDaDock(settings) {
        const lista = new Adw.ExpanderRow({title: tr('Pastas fixadas')});
        const adicionar = new Adw.ActionRow({title: tr('Fixar pasta…'), activatable: true});
        lista.add_row(adicionar);
        const ler = () => settings.get_strv('dock-folders');
        adicionar.connect('activated', () => {
            const janela = lista.get_root();
            new Gtk.FileDialog().select_folder(janela, null, (dialogo, res) => {
                try {
                    const caminho = dialogo.select_folder_finish(res).get_path();
                    if (!caminho)
                        janela.add_toast(new Adw.Toast({title: tr('Escolha uma pasta local.')}));
                    else if (!ler().includes(caminho))
                        settings.set_strv('dock-folders', [...ler(), caminho]);
                } catch (e) {
                    if (!e.matches?.(Gtk.DialogError, Gtk.DialogError.DISMISSED))
                        janela.add_toast(new Adw.Toast({title: tr('Não deu certo: {}', e.message)}));
                }
            });
        });
        const linhas = [];
        const atualizar = () => {
            for (const linha of linhas.splice(0))
                lista.remove(linha);
            for (const caminho of ler()) {
                const linha = new Adw.ActionRow({title: caminho, use_markup: false});
                const tirar = new Gtk.Button({
                    icon_name: 'list-remove-symbolic', tooltip_text: tr('Remover atalho'), valign: Gtk.Align.CENTER,
                });
                tirar.connect('clicked', () => settings.set_strv('dock-folders', ler().filter(p => p !== caminho)));
                linha.add_suffix(tirar);
                linhas.push(linha);
                lista.add_row(linha);
            }
        };
        settings.connect('changed::dock-folders', atualizar);
        atualizar();
        return lista;
    }

    _launcher(settings) {
        const group = new Adw.PreferencesGroup({title: tr('Launcher')});
        group.add(this._chave(settings, 'super-launcher', tr('Tecla Super abre o launcher'),
            tr('Desligada, a tecla abre a visão geral das janelas.')));
        group.add(this._chave(settings, 'quick-search-history', tr('Histórico da busca rápida'),
            tr('Guarda cinco buscas na memória até bloquear, trocar de tema ou desligar esta opção.')));
        group.add(this._chave(settings, 'launcher-files', tr('Arquivos na busca do launcher'),
            tr('Mostra arquivos pelo nome, junto com os apps.')));
        const web = this._escolha(settings, 'web-search', tr('Pesquisa na web'),
            ['Google', 'DuckDuckGo', 'Bing', tr('Não pesquisar')]);
        web.subtitle = tr('Onde o launcher pesquisa. Nada é enviado enquanto você digita.');
        group.add(web);
        return group;
    }

    _janelas(settings) {
        const group = new Adw.PreferencesGroup({title: tr('Janelas')});
        group.add(this._chave(settings, 'window-previews', tr('Prévias das janelas'),
            tr('Mostra miniaturas ao passar o mouse no ícone de um app aberto.')));
        group.add(this._chave(settings, 'window-switcher', tr('Miniaturas no Alt+Tab'),
            tr('Mostra as janelas abertas em tamanho maior, com o visual da barra.')));
        const retomar = this._escolha(settings, 'resume-apps', tr('Continuar de onde parou'),
            [tr('Perguntar ao entrar'), tr('Reabrir sempre'), tr('Não reabrir')]);
        retomar.subtitle = tr('Reabre os apps que estavam abertos, no mesmo lugar.');
        group.add(retomar);
        return group;
    }

    _mesas(settings) {
        const group = new Adw.PreferencesGroup({title: tr('Mesas')});
        group.add(this._chave(settings, 'named-desks', tr('Mesas com nome'),
            tr('Mostra ao lado do launcher a área de trabalho atual, para trocar, dar nome, salvar e abrir de novo com os mesmos apps. As mesas vazias deixam de sumir sozinhas.')));
        return group;
    }

    _copias(settings) {
        const group = new Adw.PreferencesGroup({title: tr('Copiar, capturar e anotar')});
        group.add(this._chave(settings, 'tote', tr('Downloads e capturas'),
            tr('Mostra um botão ao lado da data para capturar ou gravar a tela e achar os arquivos recentes.')));
        group.add(this._chave(settings, 'capture-thumbnail', tr('Miniatura da captura'),
            tr('Depois de capturar a tela, mostra a imagem no canto para abrir, copiar o texto ou apagar.')));
        group.add(this._chave(settings, 'clipboard-history', tr('Histórico de cópias e emojis'),
            tr('Super+V mostra os últimos 20 itens copiados e os emojis. Só os itens fixados são gravados em disco.')));
        group.add(this._chave(settings, 'quick-note', tr('Nota rápida'),
            tr('Mostra na barra um bloquinho que salva sozinho. Super+Shift+N também abre.')));
        return group;
    }

    _desempenho(settings) {
        const group = new Adw.PreferencesGroup({title: tr('Desempenho')});
        group.add(this._chave(settings, 'resource-monitor', tr('Uso do computador'),
            tr('Mostra um ícone na barra com a memória, o processador e os apps que mais pesam.')));
        group.add(this._chave(settings, 'memory-warning', tr('Aviso de memória'),
            tr('Avisa antes de o computador travar e oferece fechar o app que mais pesa.')));
        return group;
    }

    // <github>
    _visual(settings) {
        const group = new Adw.PreferencesGroup({title: tr('Visual fora da barra')});
        group.add(this._chave(settings, 'files-style', tr('App Arquivos no visual da Beira'),
            tr('Cantos arredondados e as cores da barra. Vale depois de sair da sessão e entrar de novo.')));
        group.add(this._chave(settings, 'lock-screen-style', tr('Tela de bloqueio'),
            tr('Mostra o papel de parede nítido, com o relógio e a senha no visual da barra. Vale no próximo bloqueio.')));
        return group;
    }

    // </github>
    _perfis(settings) {
        const group = new Adw.PreferencesGroup({
            title: tr('Perfis'),
            description: tr('Ligue um deles nas configurações rápidas. Ao desligar, tudo volta a ser como antes.'),
        });
        const ler = () => settings.get_value('profiles').deepUnpack();
        for (const {id, nome, icone} of PERFIS) {
            const linha = new Adw.ExpanderRow({title: nome, icon_name: icone});
            const botoes = ACOES.map(([acao, title]) => {
                const botao = new Adw.SwitchRow({title});
                botao.connect('notify::active', () => {
                    const todos = ler();
                    const tinha = (todos[id] ?? []).includes(acao);
                    if (tinha === botao.active)
                        return;
                    todos[id] = botao.active ? [...todos[id] ?? [], acao] : todos[id].filter(a => a !== acao);
                    settings.set_value('profiles', new GLib.Variant('a{sas}', todos));
                });
                linha.add_row(botao);
                return botao;
            });
            const mostrar = () => {
                const escolhas = ler()[id] ?? [];
                ACOES.forEach(([acao], i) => (botoes[i].active = escolhas.includes(acao)));
                linha.subtitle = ACOES.filter(([acao]) => escolhas.includes(acao)).map(([, nomeDaAcao]) => nomeDaAcao).join(' · ') ||
                    tr('Não muda nada');
            };
            settings.connect('changed::profiles', mostrar);
            mostrar();
            group.add(linha);
        }
        return group;
    }

    _copia(settings, window) {
        const group = new Adw.PreferencesGroup({title: tr('Suas configurações')});
        const linha = new Adw.ActionRow({
            title: tr('Cópia das configurações'),
            subtitle: tr('Um arquivo com as opções, os perfis, as tarefas e as mesas salvas. A nota rápida e os itens fixados não vão junto.'),
        });
        const filtro = new Gtk.FileFilter({name: tr('Cópia da Beira')});
        filtro.add_pattern('*.json');
        const avisar = title => window.add_toast(new Adw.Toast({title}));
        // Com um perfil ligado, as opções estão trocadas por ele.
        const livre = () => {
            if (settings.get_string('profile-active'))
                avisar(tr('Desligue o perfil nas configurações rápidas antes.'));
            return !settings.get_string('profile-active');
        };
        const botao = (label, acao) => {
            const novo = new Gtk.Button({label, valign: Gtk.Align.CENTER});
            novo.connect('clicked', () => livre() && acao(new Gtk.FileDialog({initial_name: 'beira.json', default_filter: filtro})));
            linha.add_suffix(novo);
        };
        const aoEscolher = (terminar, usar) => (dialogo, res) => {
            let arquivo;
            try {
                arquivo = dialogo[terminar](res);
            } catch {
                // Desistiu de escolher.
                return;
            }
            try {
                usar(arquivo);
            } catch (e) {
                avisar(tr('Não deu certo: {}', e.message));
            }
        };
        botao(tr('Guardar…'), dialogo => dialogo.save(window, null, aoEscolher('save_finish', arquivo => {
            arquivo.replace_contents(new TextEncoder().encode(copiar(settings, this.metadata['version-name'])),
                null, false, Gio.FileCreateFlags.PRIVATE, null);
            avisar(tr('Configurações guardadas'));
        })));
        botao(tr('Carregar…'), dialogo => dialogo.open(window, null, aoEscolher('open_finish', arquivo => {
            const valores = lerCopia(new TextDecoder().decode(arquivo.load_contents(null)[1]), settings);
            this._confirmarCopia(window, () => {
                restaurar(settings, valores);
                avisar(tr('Configurações carregadas'));
            });
        })));
        group.add(linha);
        return group;
    }

    _confirmarCopia(window, seguir) {
        const dialogo = new Adw.AlertDialog({
            heading: tr('Trocar as configurações?'),
            body: tr('As opções, os perfis, as tarefas e as mesas salvas de agora dão lugar às do arquivo.'),
            close_response: 'cancelar',
        });
        dialogo.add_response('cancelar', tr('Cancelar'));
        dialogo.add_response('trocar', tr('Trocar'));
        dialogo.set_response_appearance('trocar', Adw.ResponseAppearance.DESTRUCTIVE);
        dialogo.connect('response', (_d, resposta) => resposta === 'trocar' && seguir());
        dialogo.present(window);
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

    _encaixe(settings) {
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

    _central(settings) {
        const group = new Adw.PreferencesGroup({
            title: tr('Central de Controle'),
            description: tr('Vale no tema macOS. A ordem é a mesma das configurações rápidas.'),
        });
        const ids = MODULOS.map(m => m.id);
        const botao = (icon_name, tooltip_text, acao, tipo = Gtk.Button) => {
            const b = new tipo({icon_name, tooltip_text, valign: Gtk.Align.CENTER, css_classes: ['flat']});
            b.connect('clicked', acao);
            return b;
        };
        const marcar = (chave, id, sim) => settings.set_strv(chave,
            [...settings.get_strv(chave).filter(i => i !== id), ...sim ? [id] : []]);
        let linhas = [];
        const mostrar = () => {
            linhas.forEach(l => group.remove(l));
            const ordem = ordemDosModulos(settings.get_strv('control-order'), ids);
            const mover = (de, para) => {
                ordem.splice(para, 0, ...ordem.splice(de, 1));
                settings.set_strv('control-order', ordem);
            };
            linhas = ordem.map((id, i) => {
                const {nome, icone} = MODULOS.find(m => m.id === id);
                const linha = new Adw.ActionRow({title: nome, icon_name: icone});
                const fixo = settings.get_strv('control-pinned').includes(id);
                const visivel = !settings.get_strv('control-hidden').includes(id);
                const subir = botao('go-up-symbolic', tr('Subir {}', nome), () => mover(i, i - 1));
                subir.sensitive = i > 0;
                const descer = botao('go-down-symbolic', tr('Descer {}', nome), () => mover(i, i + 1));
                descer.sensitive = i + 1 < ordem.length;
                const fixar = botao('view-pin-symbolic', tr('Mostrar no painel'), () => marcar('control-pinned', id, !fixo));
                fixar.add_css_class(fixo ? 'accent' : 'dim-label');
                const ver = new Gtk.Switch({active: visivel, valign: Gtk.Align.CENTER, tooltip_text: tr('Mostrar na central')});
                ver.connect('notify::active', () => marcar('control-hidden', id, !ver.active));
                [subir, descer, fixar, ver].forEach(b => linha.add_suffix(b));
                group.add(linha);
                return linha;
            });
        };
        for (const chave of ['control-order', 'control-hidden', 'control-pinned'])
            settings.connect(`changed::${chave}`, () => GLib.idle_add_once(GLib.PRIORITY_DEFAULT, mostrar));
        mostrar();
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
            subtitle: tr('Fica no menu da data, abaixo dos compromissos. O reloginho marca um lembrete.'),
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
        group.add(this._chave(settings, 'unread-badges', tr('Contador de não lidas'),
            tr('Mostra o número no ícone dos apps que o informam.')));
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

    _cores(settings) {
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
        const opacidade = this._numero(settings, 'opacity', tr('Opacidade'),
            tr('Em porcentagem. 100 é sólida; valores menores deixam a barra transparente.'), 20, 100, 5);
        group.add(opacidade);
        // A dock e o painel do tema macOS têm o próprio vidro.
        const soDoChromeOS = () => (linha.visible = opacidade.visible = settings.get_string('shelf-layout') === 'chromeos');
        settings.connect('changed::shelf-layout', soDoChromeOS);
        soDoChromeOS();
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
