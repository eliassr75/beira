import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {AppList} from './apps.js';
import {AutoHide} from './autohide.js';
import {Avisos} from './avisos.js';
import {Destinos} from './destinos.js';
import {Fundo} from './fundo.js';
import {Historico} from './historico.js';
import {Icones} from './icones.js';
import {Launcher} from './launcher.js';
import {MenuDaBarra} from './menu.js';
import {Previas} from './previas.js';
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

        this._launcher = new Launcher(this._settings);
        Main.panel._leftBox.insert_child_at_index(this._launcher, 0);
        this._previas = new Previas(this._settings);
        this._apps = new AppList(this._settings, this._previas);
        this._settings.connectObject('changed::apps-position',
            () => this._posicionarApps(), this);
        this._posicionarApps();

        this._destinos = new Destinos(this._apps);
        this._destinos.enable();
        this._avisos = new Avisos(this._settings);
        this._avisos.enable();
        this._icones = new Icones(this._settings);
        this._icones.enable();
        this._fundo = new Fundo(this._settings);
        this._fundo.enable();
        this._menu = new MenuDaBarra(this._settings, this._launcher,
            () => this.openPreferences());
        this._autohide = new AutoHide(this._settings);
        this._autohide.segurar = () => this._previas.aberta;
        this._autohide.enable();
        this._teclaSuper = new TeclaSuper(this._settings, this._launcher, this._autohide);
        this._teclaSuper.enable();
        this._historico = new Historico(this._settings, {
            aoMudar: () => this._shelf.organizar(),
            aoAbrir: () => this._autohide.revelar(),
        });
        this._historico.enable();

        // A barra já mostra os apps: a dash do overview seria repetida.
        const {dash} = Main.overview;
        dash.hide();
        dash.height = 0;
        // Oculta, ela não tem ícones carregados para medir e geraria erros.
        dash._adjustIconSize = () => {};
    }

    _posicionarApps() {
        const esquerda = this._settings.get_string('apps-position') === 'left';
        this._apps.get_parent()?.remove_child(this._apps);
        if (esquerda)
            Main.panel._leftBox.insert_child_above(this._apps, this._launcher);
        else
            Main.panel._centerBox.add_child(this._apps);
        this._apps._queueRedisplay();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._historico.disable();
        this._historico = null;
        this._teclaSuper.disable();
        this._teclaSuper = null;
        this._autohide.disable();
        this._autohide = null;
        this._menu.destroy();
        this._menu = null;
        this._destinos.disable();
        this._destinos = null;
        this._avisos.disable();
        this._avisos = null;
        this._icones.disable();
        this._icones = null;
        this._fundo.disable();
        this._fundo = null;

        const {dash} = Main.overview;
        delete dash._adjustIconSize;
        dash.height = -1;
        dash.show();
        dash._queueRedisplay();

        this._previas.fechar();
        this._apps.destroy();
        this._apps = null;
        this._previas.destroy();
        this._previas = null;
        this._launcher.destroy();
        this._launcher = null;
        this._tote.disable();
        this._tote = null;
        this._troca.disable();
        this._troca = null;
        this._shelf.disable();
        this._shelf = null;
        this._settings = null;
    }
}
