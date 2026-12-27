import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

// O botão "Estilo escuro" do Ubuntu devolve os ícones do Yaru a cada troca.
// Mantém o tema escolhido, na variante clara ou escura.
export class Icones {
    constructor(settings) {
        this._settings = settings;
        this._id = 0;
    }

    enable() {
        this._interface = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
        this._estiloMudou = false;
        this._emUso = this._usaOTema();
        const estilo = () => {
            this._estiloMudou = true;
            this._agendar();
        };
        this._interface.connectObject(
            'changed::color-scheme', estilo,
            'changed::accent-color', estilo,
            'changed::icon-theme', () => this._agendar(), this);
    }

    disable() {
        if (this._id)
            GLib.source_remove(this._id);
        this._id = 0;
        this._interface.disconnectObject(this);
        this._interface = null;
    }

    _usaOTema() {
        const tema = this._settings.get_string('icon-theme');
        return tema !== '' &&
            [tema, `${tema}-dark`].includes(this._interface.get_string('icon-theme'));
    }

    // As mudanças de estilo e de ícones chegam separadas; espera as duas.
    _agendar() {
        if (this._id)
            return;
        this._id = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 300, () => {
            this._id = 0;
            this._ajustar();
            return GLib.SOURCE_REMOVE;
        });
    }

    _ajustar() {
        const tema = this._settings.get_string('icon-theme');
        if (this._estiloMudou && this._emUso && tema) {
            const escuro = this._interface.get_string('color-scheme') === 'prefer-dark';
            this._interface.set_string('icon-theme', escuro ? `${tema}-dark` : tema);
        }
        this._estiloMudou = false;
        // Trocar os ícones sem mudar o estilo é escolha da pessoa.
        this._emUso = this._usaOTema();
    }
}
