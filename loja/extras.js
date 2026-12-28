import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';

import * as Config from 'resource:///org/gnome/Shell/Extensions/js/misc/config.js';

import {tr} from './textos.js';

const DOCKS = [['ubuntu-dock@ubuntu.com', 'Ubuntu Dock'], ['dash-to-dock@micxgx.gmail.com', 'Dash to Dock']];
const GSCONNECT = 'https://extensions.gnome.org/extension/1319/gsconnect/';
const LEITOR = 'sudo apt install tesseract-ocr tesseract-ocr-por';

// As configurações que mudam conforme a origem da instalação. Aqui, nada é
// baixado nem instalado: a pessoa recebe o endereço ou o comando.
export class Extras {
    constructor(prefs) {
        this._prefs = prefs;
    }

    get explicacaoDoRelatorio() {
        return tr('Mostra as versões e as opções mudadas para você conferir antes. Nada é enviado sozinho.');
    }

    // Com outra dock ligada, a tela fica com duas. Só muda com o clique da pessoa.
    inicio() {
        const linhas = DOCKS.map(([uuid, nome]) => this._dock(uuid, nome)).filter(linha => linha);
        if (!linhas.length)
            return [];
        const grupo = new Adw.PreferencesGroup({
            title: tr('Só a Beira na tela'),
            description: tr('Se um dia remover a Beira, ligue a outra dock de novo no app Extensões.'),
        });
        linhas.forEach(linha => grupo.add(linha));
        return [grupo];
    }

    _dock(uuid, nome) {
        let info;
        try {
            [info] = this._extensoes('GetExtensionInfo', uuid);
        } catch (e) {
            console.warn(`${nome}: ${e.message}`);
            return null;
        }
        if (!info.uuid)
            return null;
        const linha = new Adw.SwitchRow({title: tr('Desligar a {}', nome), active: !info.enabled});
        linha.connect('notify::active', () => {
            try {
                this._extensoes(linha.active ? 'DisableExtension' : 'EnableExtension', uuid);
            } catch (e) {
                console.warn(`${nome}: ${e.message}`);
            }
        });
        return linha;
    }

    _extensoes(metodo, uuid) {
        return Gio.DBus.session.call_sync('org.gnome.Shell', '/org/gnome/Shell', 'org.gnome.Shell.Extensions',
            metodo, new GLib.Variant('(s)', [uuid]), null, Gio.DBusCallFlags.NONE, 3000, null).recursiveUnpack();
    }

    aparencia() {
        return [];
    }

    instalarCelular() {
        return this._linha(tr('Conectar um Android'),
            tr('A Beira usa o GSConnect, que é outra extensão. No celular, instale o app KDE Connect.'),
            tr('Abrir a página'), botao => Gtk.show_uri(botao.get_root(), GSCONNECT, 0));
    }

    instalarLeitor() {
        return this._linha(tr('Leitor de texto'), tr('A Beira usa o Tesseract. Copie o comando e cole no terminal.'),
            tr('Copiar o comando'), botao => {
                botao.get_clipboard().set(LEITOR);
                botao.label = tr('Copiado');
            });
    }

    _linha(title, subtitle, label, acao) {
        const linha = new Adw.ActionRow({title, subtitle});
        const botao = new Gtk.Button({label, valign: Gtk.Align.CENTER});
        botao.connect('clicked', () => acao(botao));
        linha.add_suffix(botao);
        return linha;
    }

    versao() {
        return [new Adw.ActionRow({title: `Beira ${this._prefs.metadata['version-name']}`})];
    }

    relatorio(pronto) {
        pronto(null, [
            `Beira: ${this._prefs.metadata['version-name']} (extensions.gnome.org)`,
            GLib.get_os_info('PRETTY_NAME') ?? '?',
            `GNOME: ${Config.PACKAGE_VERSION}`,
        ].join('\n'));
    }

    final() {
        return [];
    }
}
