import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Shell from 'gi://Shell';

import * as Signals from 'resource:///org/gnome/shell/misc/signals.js';

import {tr} from './textos.js';

const ESQUEMA = 'org.gnome.desktop.app-folders';

// As pastas de apps do próprio GNOME: as mesmas aparecem na grade dele.
export class Pastas extends Signals.EventEmitter {
    enable() {
        this._raiz = new Gio.Settings({schema_id: ESQUEMA});
        this._pastas = new Map();
        this._raiz.connectObject('changed::folder-children', () => this._reler(), this);
        this._reler();
    }

    disable() {
        this._raiz.disconnectObject(this);
        this._pastas.forEach(p => p.disconnectObject(this));
        this._pastas.clear();
        this._raiz = null;
        this.disconnectAll();
    }

    _abrir(id) {
        return new Gio.Settings({schema_id: `${ESQUEMA}.folder`, path: `${this._raiz.path}folders/${id}/`});
    }

    _reler() {
        this._pastas.forEach(p => p.disconnectObject(this));
        this._pastas = new Map(this._raiz.get_strv('folder-children').map(id => [id, this._abrir(id)]));
        this._pastas.forEach(p => p.connectObject('changed', () => this.emit('mudou'), this));
        this.emit('mudou');
    }

    // As pastas com algum destes apps, em ordem de nome.
    listar(apps) {
        const livres = new Map(apps.map(app => [app.get_id(), app]));
        return [...this._pastas].map(([id, pasta]) => {
            const categorias = pasta.get_strv('categories');
            const fora = pasta.get_strv('excluded-apps');
            const ids = new Set(pasta.get_strv('apps'));
            if (categorias.length) {
                apps.filter(app => app.app_info.get_categories()?.split(';').some(c => categorias.includes(c)))
                    .forEach(app => ids.add(app.get_id()));
            }
            const dela = [...ids].filter(app => !fora.includes(app)).map(app => livres.get(app)).filter(app => app);
            // Um app fica numa pasta só.
            dela.forEach(app => livres.delete(app.get_id()));
            return {id, nome: nomeDaPasta(pasta), apps: dela};
        }).filter(p => p.apps.length).sort((a, b) => a.nome.localeCompare(b.nome));
    }

    criar(apps, nome) {
        apps.forEach(app => this.tirar(app));
        const id = GLib.uuid_string_random();
        const pasta = this._abrir(id);
        pasta.set_string('name', nome);
        pasta.set_strv('apps', apps);
        this._raiz.set_strv('folder-children', [...this._raiz.get_strv('folder-children'), id]);
        return id;
    }

    guardar(id, app) {
        const destino = this._pastas.get(id);
        if (!destino)
            return;
        this.tirar(app, id);
        destino.set_strv('excluded-apps', destino.get_strv('excluded-apps').filter(a => a !== app));
        if (!destino.get_strv('apps').includes(app))
            destino.set_strv('apps', [...destino.get_strv('apps'), app]);
    }

    // De todas as pastas, menos a indicada.
    tirar(app, menos = null) {
        for (const [id, pasta] of [...this._pastas]) {
            if (id === menos)
                continue;
            const apps = pasta.get_strv('apps');
            const restantes = apps.filter(a => a !== app);
            if (pasta.get_strv('categories').length) {
                // Estas se enchem sozinhas, pelo tipo do app.
                const fora = pasta.get_strv('excluded-apps');
                if (!fora.includes(app))
                    pasta.set_strv('excluded-apps', [...fora, app]);
            } else if (apps.length && !restantes.length) {
                this.desfazer(id);
                continue;
            }
            if (restantes.length !== apps.length)
                pasta.set_strv('apps', restantes);
        }
    }

    renomear(id, nome) {
        const pasta = this._pastas.get(id);
        if (!pasta || !nome.trim() || nome.trim() === nomeDaPasta(pasta))
            return;
        pasta.set_string('name', nome.trim());
        pasta.set_boolean('translate', false);
    }

    // Os apps voltam para a lista.
    desfazer(id) {
        const pasta = this._pastas.get(id);
        if (!pasta)
            return;
        // Nesta ordem: fora da lista, o ícone dela na grade do GNOME já foi
        // destruído, mas ainda tentaria acompanhar as mudanças.
        pasta.settings_schema.list_keys().forEach(chave => pasta.reset(chave));
        this._raiz.set_strv('folder-children', this._raiz.get_strv('folder-children').filter(p => p !== id));
    }
}

function nomeDaPasta(pasta) {
    const nome = pasta.get_string('name');
    return (pasta.get_boolean('translate') && Shell.util_get_translated_folder_name(nome)) || nome || tr('Pasta');
}
