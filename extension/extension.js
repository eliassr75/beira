import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import {ExtensionState} from 'resource:///org/gnome/shell/misc/extensionUtils.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {Acordado} from './acordado.js';
import {Alternar} from './alternar.js';
import {Atalhos} from './atalhos.js';
// <github>
import {Atualizar} from './atualizar.js';
// </github>
import {Avisos} from './avisos.js';
import {Barras} from './barras.js';
import {Bateria} from './bateria.js';
import {BoasVindas} from './boasvindas.js';
import {Cantos} from './cantos.js';
import {Captura} from './captura.js';
import {Celular} from './celular.js';
import {Central} from './central.js';
import {Contadores} from './contadores.js';
import {Dicas} from './dicas.js';
import {Encaixes} from './encaixes.js';
import {Foco} from './foco.js';
import {Historico} from './historico.js';
// <github>
import {Icones} from './icones.js';
// </github>
import {Indicador} from './indicador.js';
import {Luz} from './luz.js';
import {Memoria} from './memoria.js';
import {Mesas} from './mesas.js';
// <github>
import {Nautilus} from './nautilus.js';
// </github>
import {Nota} from './nota.js';
import {Ociosos} from './ociosos.js';
import {Papel} from './papel.js';
import {Pastas} from './pastas.js';
import {Palco} from './palco.js';
import {Perfis} from './perfis.js';
import {Previas} from './previas.js';
import {Programas} from './programas.js';
import {Reabridor} from './reabrir.js';
import {Recursos} from './recursos.js';
import {Resumo} from './resumo.js';
import {Retomar} from './retomar.js';
import {Servicos} from './servicos.js';
import {Shelf} from './shelf.js';
import {Tarefas} from './tarefas.js';
import {TeclaSuper} from './teclasuper.js';
// <github>
import {TelaDeBloqueio} from './telabloqueio.js';
// </github>
import {Texto} from './texto.js';
import {Tote} from './tote.js';
import {TrocaDeMenus} from './troca.js';
import {Volumes} from './volumes.js';
import {VisualDoTema} from './visual.js';
import {Widgets} from './widgets.js';
import {tr} from './textos.js';

// A do GitHub e a do site de extensões: duas barras ao mesmo tempo se atrapalhariam.
const COPIAS = ['chromeos-shelf@local', 'beira@eliassr75.github.io'];

export default class ChromeosShelfExtension extends Extension {
    enable() {
        const outra = COPIAS.find(uuid => uuid !== this.uuid &&
            Main.extensionManager.lookup(uuid)?.state === ExtensionState.ACTIVE);
        if (outra)
            throw new Error(tr('A Beira já está ligada em outra instalação ({}). Remova uma das duas.', outra));

        this._settings = this.getSettings();
        // <github>
        this._telaBloqueio = new TelaDeBloqueio(this._settings);
        Main.sessionMode.connectObject('updated', () => this._aoMudarSessao(), this);
        // Outra extensão que se desliga no bloqueio faz o GNOME religar esta.
        if (Main.sessionMode.isLocked) {
            this._telaBloqueio.vestir();
            return;
        }
        // </github>
        this._ligarBarra();
    }

    // <github>
    // Com a tela bloqueada, a barra se desliga inteira, com os atalhos e menus.
    // Só o visual da tela de bloqueio continua.
    _aoMudarSessao() {
        const bloqueada = Main.sessionMode.isLocked;
        if (bloqueada && this._ligada) {
            this._desligarBarra();
        } else if (!bloqueada && !this._ligada) {
            this._telaBloqueio.soltarBarra();
            this._ligarBarra();
        }
        if (bloqueada)
            this._telaBloqueio.vestir();
    }

    // </github>
    _ligarBarra() {
        this._ligada = true;
        this._shelf = new Shelf(this._settings);
        this._shelf.enable();
        this._troca = new TrocaDeMenus();
        this._troca.enable();
        this._texto = new Texto(this._settings, this.dir, () => this.openPreferences());
        this._texto.enable();
        this._atalhos = new Atalhos(this._settings);
        this._atalhos.enable();
        this._tote = new Tote(this._settings, () => this._shelf.organizar(), () => this._texto.copiar());
        this._tote.enable();

        this._previas = new Previas(this._settings);
        this._contadores = new Contadores(this._settings);
        this._reabridor = new Reabridor();
        this._reabridor.enable();
        this._pastas = new Pastas();
        this._pastas.enable();
        this._barras = new Barras(this._settings, {
            previas: this._previas,
            contadores: this._contadores,
            abrirPreferencias: () => this.openPreferences(),
            pastas: this._pastas,
            // No menu do botão direito e na busca do launcher.
            acoes: [{
                nome: tr('Copiar texto da tela'), icone: 'insert-text-symbolic', termos: 'ocr ler imagem read image',
                acao: () => this._texto.copiar(),
            }, {
                nome: tr('Grupos de janelas ao lado'), icone: 'focus-windows-symbolic', soMac: true,
                termos: 'janelas grupos lateral palco organizador stage manager windows groups',
                acao: () => this._settings.set_boolean('side-groups', !this._settings.get_boolean('side-groups')),
            }, {
                nome: tr('Organizar widgets'), icone: 'preferences-desktop-wallpaper-symbolic',
                termos: 'widget relogio calendario clima area de trabalho desktop clock calendar weather',
                acao: () => this._widgets.organizar(),
            }, {
                nome: tr('Atalhos do teclado'), icone: 'input-keyboard-symbolic', termos: 'teclas ajuda keys help',
                acao: () => this._atalhos.abrir(),
            }],
        });
        this._barras.enable();

        this._avisos = new Avisos(this._settings);
        this._avisos.enable();
        // Troque apenas as superfícies. Histórico, foco e sessão permanecem ativos.
        const remontar = () => {
            this._avisos.disable();
            this._barras.disable();
            this._shelf.disable();
            this._shelf.enable();
            this._barras.enable();
            this._avisos.enable();
        };
        this._settings.connectObject('changed::shelf-layout', remontar, 'changed::dock-position', () => {
            if (this._settings.get_string('shelf-layout') === 'macos')
                remontar();
        }, this);
        this._settings.connectObject('changed::uniform-icons', remontar, this);
        this._visual = new VisualDoTema(this._settings);
        this._visual.enable();
        // <github>
        this._icones = new Icones(this._settings);
        this._icones.enable();
        // </github>
        this._teclaSuper = new TeclaSuper(this._settings, () => this._barras.todas);
        this._teclaSuper.enable();
        this._historico = new Historico(this._settings, {
            aoMudar: () => this._shelf.organizar(),
            aoAbrir: () => this._barras.principal.autohide.revelar(),
        });
        this._historico.enable();
        this._foco = new Foco(this._settings, () => this._shelf.organizar());
        this._foco.enable();
        this._encaixes = new Encaixes(this._settings);
        this._encaixes.enable();
        this._memoria = new Memoria(this._settings);
        this._memoria.enable();
        this._recursos = new Recursos(this._settings, {
            memoria: this._memoria, aoMudar: () => this._shelf.organizar(),
        });
        this._recursos.enable();
        this._servicos = new Servicos(this._settings);
        this._servicos.enable();
        this._programas = new Programas(this._settings, {
            aoMudar: () => this._shelf.organizar(),
            escolher: () => this._abrirEm('programas'),
        });
        this._programas.enable();
        this._ociosos = new Ociosos(this._settings);
        this._ociosos.enable();
        this._acordado = new Acordado();
        this._acordado.enable();
        this._perfis = new Perfis(this._settings, {
            foco: this._foco, acordado: this._acordado, escolher: () => this._abrirEm('perfis'),
        });
        this._perfis.enable();
        this._luz = new Luz();
        this._luz.enable();
        this._central = new Central(this._settings, {
            focus: () => this._foco._bloco, nightLight: () => this._luz._bloco,
            awake: () => this._acordado._bloco, profiles: () => this._perfis._bloco,
        });
        this._central.enable();
        this._palco = new Palco(this._settings);
        this._palco.enable();
        this._widgets = new Widgets(this._settings, this._memoria);
        this._widgets.enable();
        this._volumes = new Volumes();
        this._volumes.enable();
        this._cantos = new Cantos(this._settings, {
            abrirLauncher: () => {
                this._barras.principal.autohide.revelar();
                this._barras.principal.launcher.painel.alternar();
            },
        });
        this._cantos.enable();
        this._resumo = new Resumo(this._settings);
        this._resumo.enable();
        this._tarefas = new Tarefas(this._settings);
        this._tarefas.enable();
        let aoMudarTom;
        // <github>
        this._nautilus = new Nautilus(this._settings, this.dir);
        this._nautilus.enable();
        aoMudarTom = tom => this._nautilus?.mudarTom(tom);
        // </github>
        this._papel = new Papel(this._settings, this.dir, aoMudarTom);
        this._papel.enable();
        this._mesas = new Mesas(this._settings, this._reabridor, () => this._shelf.organizar());
        this._mesas.enable();
        this._celular = new Celular(this._settings, () => this._shelf.organizar());
        this._celular.enable();
        this._dicas = new Dicas();
        this._dicas.enable();
        this._alternar = new Alternar(this._settings);
        this._alternar.enable();
        this._indicador = new Indicador(this._settings);
        this._indicador.enable();
        this._captura = new Captura(this._settings, this._texto);
        this._captura.enable();
        // <github>
        this._atualizar = new Atualizar(this._settings, this.dir);
        this._atualizar.enable();
        // </github>
        this._nota = new Nota(this._settings, {
            aoMudar: () => this._shelf.organizar(),
            aoAbrir: () => this._barras.principal.autohide.revelar(),
        });
        this._nota.enable();
        this._bateria = new Bateria(this._settings);
        this._bateria.enable();
        this._boasVindas = new BoasVindas(this._settings, () => this.openPreferences());
        this._boasVindas.enable();
        // Depois das mesas, para cada janela voltar à sua.
        this._retomar = new Retomar(this._settings, this._reabridor);
        this._retomar.enable();

        // A barra já mostra os apps: a dash do overview seria repetida.
        const {dash} = Main.overview;
        dash.hide();
        dash.height = 0;
        // Oculta, ela não tem ícones carregados para medir e geraria erros.
        dash._adjustIconSize = () => {};
    }

    // As configurações, já na parte pedida.
    _abrirEm(parte) {
        this._settings.set_string('preferences-at', parte);
        this.openPreferences();
    }

    // O GNOME não abre a segunda janela de configurações: traz a que já existe.
    openPreferences() {
        const aberta = global.display.list_all_windows().find(j =>
            j.get_wm_class() === 'org.gnome.Shell.Extensions' && j.get_title() === this.metadata.name);
        if (aberta)
            Main.activateWindow(aberta);
        else
            super.openPreferences();
    }

    disable() {
        // <github>
        // A extensão continua ativa na tela de bloqueio (unlock-dialog) só para o
        // visual dela. A barra já se desligou ao bloquear.
        Main.sessionMode.disconnectObject(this);
        this._telaBloqueio.despir();
        this._telaBloqueio = null;
        // </github>
        if (this._ligada)
            this._desligarBarra();
        this._settings = null;
    }

    _desligarBarra() {
        this._ligada = false;
        this._settings.disconnectObject(this);
        // Antes dos blocos que ela tirou do lugar.
        this._central.disable();
        this._central = null;
        this._palco.disable();
        this._palco = null;
        this._widgets.disable();
        this._widgets = null;
        // Antes do foco e do não dormir, que ele pode ter mudado.
        this._perfis.disable();
        this._perfis = null;
        this._retomar.disable();
        this._retomar = null;
        this._reabridor.disable();
        this._reabridor = null;
        this._boasVindas.disable();
        this._boasVindas = null;
        this._bateria.disable();
        this._bateria = null;
        this._nota.disable();
        this._nota = null;
        // <github>
        this._atualizar.disable();
        this._atualizar = null;
        // </github>
        this._captura.disable();
        this._captura = null;
        this._indicador.disable();
        this._indicador = null;
        this._alternar.disable();
        this._alternar = null;
        this._dicas.disable();
        this._dicas = null;
        this._celular.disable();
        this._celular = null;
        this._mesas.disable();
        this._mesas = null;
        this._papel.disable();
        this._papel = null;
        // <github>
        this._nautilus.disable();
        this._nautilus = null;
        // </github>
        this._tarefas.disable();
        this._tarefas = null;
        this._resumo.disable();
        this._resumo = null;
        this._cantos.disable();
        this._cantos = null;
        this._volumes.disable();
        this._volumes = null;
        this._luz.disable();
        this._luz = null;
        this._acordado.disable();
        this._acordado = null;
        this._ociosos.disable();
        this._ociosos = null;
        this._programas.disable();
        this._programas = null;
        this._servicos.disable();
        this._servicos = null;
        this._recursos.disable();
        this._recursos = null;
        this._memoria.disable();
        this._memoria = null;
        this._encaixes.disable();
        this._encaixes = null;
        this._foco.disable();
        this._foco = null;
        this._historico.disable();
        this._historico = null;
        this._teclaSuper.disable();
        this._teclaSuper = null;
        this._avisos.disable();
        this._avisos = null;
        // <github>
        this._icones.disable();
        this._icones = null;
        // </github>

        const {dash} = Main.overview;
        delete dash._adjustIconSize;
        dash.height = -1;
        dash.show();
        dash._queueRedisplay();

        this._barras.disable();
        this._barras = null;
        this._pastas.disable();
        this._pastas = null;
        this._previas.destroy();
        this._previas = null;
        this._contadores.destroy();
        this._contadores = null;
        this._tote.disable();
        this._tote = null;
        this._atalhos.disable();
        this._atalhos = null;
        this._texto.disable();
        this._texto = null;
        this._troca.disable();
        this._troca = null;
        this._shelf.disable();
        this._shelf = null;
    }
}
