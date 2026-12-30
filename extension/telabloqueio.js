import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const CLASSE = 'beira-bloqueio';
// Quanto o papel de parede escurece, atrás do relógio e atrás da senha.
const SOMBRA_RELOGIO = 0.44;
const SOMBRA_SENHA = 0.6;

// O visual da tela de bloqueio: estilo e fundo, nada mais. O campo de senha, as
// teclas e o desbloqueio são os do GNOME, e este arquivo não toca neles. Se algo
// aqui falhar, fica a tela original.
export class TelaDeBloqueio {
    constructor(settings) {
        this._settings = settings;
        this._tela = null;
        this._sombra = null;
    }

    // Chamada com a tela já bloqueada.
    vestir() {
        // O GNOME cria uma tela nova a cada bloqueio.
        const tela = Main.screenShield?._dialog;
        if (!tela || tela === this._tela || !this._settings.get_boolean('lock-screen-style') ||
            St.Settings.get().high_contrast)
            return;
        this.despir();
        this._tela = tela;
        tela.connectObject('destroy', () => (this._tela = null), this);
        try {
            this._mudarFundo(tela);
            tela.add_style_class_name(CLASSE);
            if (this._settings.get_string('shelf-layout') === 'macos')
                tela.add_style_class_name('beira-bloqueio-mac');
            Main.panel.add_style_class_name(CLASSE);
        } catch (e) {
            console.warn(`Tela de bloqueio: ${e.message}`);
            this.despir();
        }
    }

    // Ao desbloquear, a tela ainda está subindo: só a barra volta ao normal.
    soltarBarra() {
        Main.panel.remove_style_class_name(CLASSE);
    }

    despir() {
        this.soltarBarra();
        const tela = this._tela;
        this._tela = null;
        if (!tela)
            return;
        tela.disconnectObject(this);
        tela._adjustment?.disconnectObject(this);
        tela.remove_style_class_name(CLASSE);
        tela.remove_style_class_name('beira-bloqueio-mac');
        // Volta a valer a do GNOME, com o desfoque dele.
        delete tela._updateBackgroundEffects;
        this._sombra?.destroy();
        this._desfoque(tela, true);
    }

    // Sem o desfoque, que é o que pesa. No lugar dele, uma camada escura, mais
    // forte quando a senha aparece.
    _mudarFundo(tela) {
        const escurecer = () => {
            const andamento = Math.min(Math.max(tela._adjustment.value, 0), 1);
            this._sombra.opacity = 255 * (SOMBRA_RELOGIO + (SOMBRA_SENHA - SOMBRA_RELOGIO) * andamento);
        };
        // O GNOME refaz o fundo, e chama esta função, quando muda o monitor ou a escala.
        tela._updateBackgroundEffects = () => {
            this._desfoque(tela, false);
            this._sombra?.destroy();
            const sombra = new St.Widget({style_class: 'beira-bloqueio-sombra'});
            this._sombra = sombra;
            sombra.connect('destroy', () => {
                if (this._sombra === sombra)
                    this._sombra = null;
            });
            sombra.set_size(global.stage.width, global.stage.height);
            tela._backgroundGroup.add_child(sombra);
            escurecer();
        };
        tela._adjustment.connectObject('notify::value', () => this._sombra && escurecer(), this);
        tela._updateBackgroundEffects();
    }

    _desfoque(tela, ligado) {
        for (const fundo of tela._backgroundGroup ?? [])
            fundo.get_effect('blur')?.set_enabled(ligado);
    }
}
