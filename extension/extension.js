import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {Avisos} from './avisos.js';
import {Barras} from './barras.js';
import {Celular} from './celular.js';
import {Contadores} from './contadores.js';
import {Encaixes} from './encaixes.js';
import {Foco} from './foco.js';
import {Historico} from './historico.js';
import {Icones} from './icones.js';
import {Memoria} from './memoria.js';
import {Mesas} from './mesas.js';
import {Papel} from './papel.js';
import {Previas} from './previas.js';
import {Retomar} from './retomar.js';
import {Servicos} from './servicos.js';
import {Shelf} from './shelf.js';
import {TeclaSuper} from './teclasuper.js';
import {Tote} from './tote.js';
import {TrocaDeMenus} from './troca.js';

export default class ChromeosShelfExtension extends Extension {
    enable() {
        this._settings = this.getSettings();

        this._shelf = new Shelf(this._settings);
        this._shelf.enable();
        this._troca = new TrocaDeMenus();
        this._troca.enable();
        this._tote = new Tote(this._settings, () => this._shelf.organizar());
        this._tote.enable();

        this._previas = new Previas(this._settings);
        this._contadores = new Contadores(this._settings);
        this._barras = new Barras(this._settings, {
            previas: this._previas,
            contadores: this._contadores,
            abrirPreferencias: () => this.openPreferences(),
        });
        this._barras.enable();

        this._avisos = new Avisos(this._settings);
        this._avisos.enable();
        this._icones = new Icones(this._settings);
        this._icones.enable();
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
        this._servicos = new Servicos(this._settings);
        this._servicos.enable();
        this._papel = new Papel(this._settings, this.dir);
        this._papel.enable();
        this._mesas = new Mesas(this._settings, () => this._shelf.organizar());
        this._mesas.enable();
        this._celular = new Celular(this._settings, () => this._shelf.organizar());
        this._celular.enable();
        // Depois das mesas, para cada janela voltar à sua.
        this._retomar = new Retomar(this._settings);
        this._retomar.enable();

        // A barra já mostra os apps: a dash do overview seria repetida.
        const {dash} = Main.overview;
        dash.hide();
        dash.height = 0;
        // Oculta, ela não tem ícones carregados para medir e geraria erros.
        dash._adjustIconSize = () => {};
    }

    disable() {
        this._retomar.disable();
        this._retomar = null;
        this._celular.disable();
        this._celular = null;
        this._mesas.disable();
        this._mesas = null;
        this._papel.disable();
        this._papel = null;
        this._servicos.disable();
        this._servicos = null;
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
        this._icones.disable();
        this._icones = null;

        const {dash} = Main.overview;
        delete dash._adjustIconSize;
        dash.height = -1;
        dash.show();
        dash._queueRedisplay();

        this._barras.disable();
        this._barras = null;
        this._previas.destroy();
        this._previas = null;
        this._contadores.destroy();
        this._contadores = null;
        this._tote.disable();
        this._tote = null;
        this._troca.disable();
        this._troca = null;
        this._shelf.disable();
        this._shelf = null;
        this._settings = null;
    }
}
