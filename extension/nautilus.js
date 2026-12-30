import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {tingirCinzas} from './cores.js';
import {tr} from './textos.js';

const FOLHA = 'beira-arquivos.css';
// restaurar.sh reconhece a linha e o cabeçalho da versão 1.7.
const CABECALHO = /^\/\* Visual da Beira no app Arquivos\. Tudo aqui vale só para a janela dele\. \*\/\n/;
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
        // O papel de parede aplica o tom. Limpe também ajustes antigos feitos com a extensão inativa.
        if (!this._settings.get_boolean('files-style'))
            this._aplicar(false);
        this._settings.connectObject('changed::files-style', () => this._aplicar(),
            'changed::shelf-layout', () => {
                if (this._settings.get_boolean('files-style'))
                    this._aplicar();
            }, this);
    }

    disable() {
        this._settings.disconnectObject(this);
        // O bloqueio de tela também desliga a barra. Sem os arquivos, o app
        // Arquivos poderia abrir com o visual antigo na próxima sessão.
        if (!Main.sessionMode.isLocked)
            this._aplicar(false);
    }

    mudarTom(tom) {
        this._tom = tom;
        if (this._settings.get_boolean('files-style'))
            this._aplicar();
    }

    _aplicar(ligado = this._settings.get_boolean('files-style')) {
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

    _ler(nome) {
        const arquivo = this._destino.get_child(nome);
        const tipo = arquivo.query_file_type(Gio.FileQueryInfoFlags.NOFOLLOW_SYMLINKS, null);
        if (tipo === Gio.FileType.UNKNOWN && !arquivo.query_exists(null))
            return null;
        if (tipo !== Gio.FileType.REGULAR)
            throw new Error(nome);
        return new TextDecoder('utf-8', {fatal: true, ignoreBOM: true}).decode(arquivo.load_contents(null)[1]);
    }

    _estado() {
        if (this._destino.query_file_type(Gio.FileQueryInfoFlags.NOFOLLOW_SYMLINKS, null) === Gio.FileType.SYMBOLIC_LINK)
            throw new Error('gtk-4.0: symlink');
        const texto = this._ler('gtk.css') ?? '';
        const importado = texto.split('\n').includes(LINHA);
        const folha = this._ler(FOLHA);
        if (folha !== null && (!importado || !CABECALHO.test(folha)))
            throw new Error(FOLHA);
        return {texto, importado, folha};
    }

    _gravar(nome, texto) {
        this._destino.get_child(nome).replace_contents(new TextEncoder().encode(texto), null, false,
            Gio.FileCreateFlags.NONE, null);
    }

    _por() {
        const {texto, importado} = this._estado();
        let original = new TextDecoder().decode(this._pasta.get_child('nautilus.css').load_contents(null)[1]);
        if (this._settings.get_string('shelf-layout') !== 'macos')
            original = original.split('/* macOS */')[0];
        GLib.mkdir_with_parents(this._destino.get_path(), 0o700);
        this._gravar(FOLHA, this._tom === null ? original : tingirCinzas(original, this._tom));
        if (importado)
            return;
        // Um @import só vale antes das outras regras.
        const [charset = ''] = /^@charset[^\n]*\n/.exec(texto) ?? [];
        this._gravar('gtk.css', `${charset}${LINHA}\n${texto.slice(charset.length)}`);
    }

    _tirar() {
        const {texto, importado, folha} = this._estado();
        if (!importado)
            return;
        const resto = texto.split('\n').filter(l => l !== LINHA).join('\n');
        if (resto)
            this._gravar('gtk.css', resto);
        else
            this._destino.get_child('gtk.css').delete(null);
        if (folha !== null)
            this._destino.get_child(FOLHA).delete(null);
    }
}
