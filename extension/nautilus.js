import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {tingirCinzas} from './cores.js';
import {tr} from './textos.js';

const FOLHA = 'beira-arquivos.css';
// restaurar.sh procura esta mesma linha.
const LINHA = `@import url("${FOLHA}"); /* Beira */`;

// O app Arquivos com o visual da Beira. Os apps leem o gtk.css da pessoa ao
// abrir: aqui entra uma linha só, que aponta para uma folha à parte.
export class Nautilus {
    constructor(settings, pasta) {
        this._settings = settings;
        this._pasta = pasta;
        this._tom = null;
        this._destino = Gio.File.new_for_path(GLib.build_filenamev([GLib.get_user_config_dir(), 'gtk-4.0']));
    }

    enable() {
        // Ao iniciar, quem chama é o papel de parede, quando descobre o tom.
        this._settings.connectObject('changed::files-style', () => this._aplicar(), this);
    }

    disable() {
        this._settings.disconnectObject(this);
    }

    mudarTom(tom) {
        this._tom = tom;
        if (this._settings.get_boolean('files-style'))
            this._aplicar();
    }

    _aplicar() {
        const ligado = this._settings.get_boolean('files-style');
        try {
            // Com contraste alto, valem as bordas e as cores do sistema.
            if (ligado && !St.Settings.get().high_contrast)
                this._por();
            else
                this._tirar();
        } catch (e) {
            console.warn(`Visual do app Arquivos: ${e.message}`);
            if (!ligado)
                return;
            this._settings.set_boolean('files-style', false);
            Main.notifyError(tr('O visual do app Arquivos não foi aplicado'),
                tr('Já existe um tema próprio em ~/.config/gtk-4.0, e ele não foi mexido.'));
        }
    }

    // O texto do gtk.css, ou vazio se ele não existe.
    _ler() {
        const arquivo = this._destino.get_child('gtk.css');
        let info;
        try {
            info = arquivo.query_info('standard::is-symlink', Gio.FileQueryInfoFlags.NOFOLLOW_SYMLINKS, null);
        } catch (e) {
            if (e.matches(Gio.IOErrorEnum, Gio.IOErrorEnum.NOT_FOUND))
                return '';
            throw e;
        }
        // Um atalho leva ao arquivo de um tema, que não é da pessoa.
        if (info.get_is_symlink())
            throw new Error('gtk.css: symlink');
        return new TextDecoder('utf-8', {fatal: true}).decode(arquivo.load_contents(null)[1]);
    }

    _gravar(nome, texto) {
        this._destino.get_child(nome).replace_contents(new TextEncoder().encode(texto), null, false,
            Gio.FileCreateFlags.NONE, null);
    }

    _por() {
        const texto = this._ler();
        const original = new TextDecoder().decode(this._pasta.get_child('nautilus.css').load_contents(null)[1]);
        GLib.mkdir_with_parents(this._destino.get_path(), 0o700);
        this._gravar(FOLHA, this._tom === null ? original : tingirCinzas(original, this._tom));
        if (texto.split('\n').includes(LINHA))
            return;
        // Um @import só vale antes das outras regras.
        const [charset = ''] = /^@charset[^\n]*\n/.exec(texto) ?? [];
        this._gravar('gtk.css', `${charset}${LINHA}\n${texto.slice(charset.length)}`);
    }

    _tirar() {
        const texto = this._ler();
        const resto = texto.split('\n').filter(l => l !== LINHA).join('\n');
        if (resto !== texto) {
            if (resto.trim())
                this._gravar('gtk.css', resto);
            else
                this._destino.get_child('gtk.css').delete(null);
        }
        const folha = this._destino.get_child(FOLHA);
        if (folha.query_exists(null))
            folha.delete(null);
    }
}
