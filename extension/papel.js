import GdkPixbuf from 'gi://GdkPixbuf';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {textoNaFaixa} from './logica.js';
import {cinzasDoGnome, destaqueDoTom, tingirCss, tomDosPixels} from './cores.js';

const LADO = 64;
const ESPERA = 300;

const lerImagem = arquivo => new Promise((resolver, falhar) => {
    arquivo.read_async(GLib.PRIORITY_LOW, null, (_a, res) => {
        try {
            const fluxo = arquivo.read_finish(res);
            GdkPixbuf.Pixbuf.new_from_stream_at_scale_async(fluxo, LADO, LADO, true, null, (_p, pronto) => {
                try {
                    resolver(GdkPixbuf.Pixbuf.new_from_stream_finish(pronto));
                } catch (e) {
                    falhar(e);
                }
            });
        } catch (e) {
            falhar(e);
        }
    });
});

function amostra(pixels, canais, faixa = pixels) {
    let brilho = 0;
    for (let i = 0; i < pixels.length; i += canais)
        brilho += 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
    return {tom: tomDosPixels(pixels, canais), claro: brilho * canais > 150 * pixels.length,
        texto: textoNaFaixa(faixa, canais)};
}

function tomDaImagem(imagem) {
    const {width, height, rowstride} = imagem;
    const canais = imagem.n_channels;
    const bytes = imagem.read_pixel_bytes().toArray();
    // As linhas podem ter sobra no fim.
    const pixels = [];
    for (let y = 0; y < height; y++)
        pixels.push(...bytes.subarray(y * rowstride, y * rowstride + width * canais));
    // O painel superior cobre só o alto da imagem.
    return amostra(pixels, canais, pixels.slice(0, Math.ceil(height * 0.06) * width * canais));
}

// Dá à barra e aos menus o tom do papel de parede, com uma folha de estilo
// gerada a partir da original.
export class Papel {
    constructor(settings, pasta, aoMudarTom = () => {}) {
        this._aoMudarTom = aoMudarTom;
        this._settings = settings;
        this._pasta = pasta;
        this._folha = null;
        this._vez = 0;
        this._esperaId = 0;
        this._vigia = null;
    }

    enable() {
        this._papel = new Gio.Settings({schema_id: 'org.gnome.desktop.background'});
        this._interface = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
        this._interface.connectObject('changed::accent-color', () => this._aoMudarDestaque(), this);
        this._papel.connectObject('changed', () => this._agendar(), this);
        St.Settings.get().connectObject(
            'notify::color-scheme', () => this._agendar(),
            'notify::high-contrast', () => this._agendar(), this);
        this._settings.connectObject('changed::wallpaper-colors', () => this._agendar(),
            'changed::wallpaper-accent', () => this._agendar(), this);
        this._atualizar();
    }

    disable() {
        this._contraste(null);
        this._vez++;
        if (this._esperaId)
            GLib.source_remove(this._esperaId);
        this._esperaId = 0;
        this._papel.disconnectObject(this);
        this._papel = null;
        St.Settings.get().disconnectObject(this);
        this._settings.disconnectObject(this);
        // O bloqueio de tela também desativa a extensão: a cor continua.
        if (!Main.sessionMode.isLocked)
            this._destacar(null);
        this._interface.disconnectObject(this);
        this._interface = null;
        this._vigiar(null);
        this._trocar(null);
    }

    // Trocar o papel muda várias chaves de uma vez.
    _agendar() {
        if (this._esperaId)
            GLib.source_remove(this._esperaId);
        this._esperaId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, ESPERA, () => {
            this._esperaId = 0;
            this._atualizar();
            return GLib.SOURCE_REMOVE;
        });
    }

    // Alguns programas trocam a imagem sem mudar o nome do arquivo.
    _vigiar(arquivo) {
        this._vigia?.disconnectObject(this);
        this._vigia?.cancel();
        this._vigia = null;
        if (!arquivo)
            return;
        try {
            this._vigia = arquivo.monitor_file(Gio.FileMonitorFlags.WATCH_MOVES, null);
            this._vigia.connectObject('changed', () => this._agendar(), this);
        } catch (e) {
            console.debug(`Papel de parede sem acompanhamento: ${e.message}`);
        }
    }

    async _tom(variante) {
        const solida = this._papel.get_string('picture-options') === 'none';
        const uri = this._papel.get_string(variante === 'dark' ? 'picture-uri-dark' : 'picture-uri');
        if (solida || !uri) {
            this._vigiar(null);
            const cor = this._papel.get_string('primary-color');
            // O GNOME também aceita #rrrrggggbbbb.
            const digitos = cor.length === 13 ? 4 : 2;
            const canais = [0, 1, 2].map(i => parseInt(cor.slice(1 + i * digitos, 3 + i * digitos), 16));
            return canais.some(Number.isNaN) ? null : amostra(canais, 3);
        }
        const arquivo = Gio.File.new_for_uri(uri);
        this._vigiar(arquivo);
        try {
            return tomDaImagem(await lerImagem(arquivo));
        } catch (e) {
            // Sem a imagem, ficam as cores de sempre.
            console.debug(`Tom do papel de parede indisponível: ${e.message}`);
            return null;
        }
    }

    _contraste(claro, texto) {
        for (const classe of ['beira-fundo-claro', 'beira-fundo-escuro', 'beira-topo-claro', 'beira-topo-escuro'])
            Main.uiGroup.remove_style_class_name(classe);
        if (claro != null)
            Main.uiGroup.add_style_class_name(claro ? 'beira-fundo-claro' : 'beira-fundo-escuro');
        if (texto)
            Main.uiGroup.add_style_class_name(`beira-topo-${texto}`);
    }

    async _atualizar() {
        const vez = ++this._vez;
        if (!this._settings.get_boolean('wallpaper-colors') || St.Settings.get().high_contrast) {
            this._vigiar(null);
            this._destacar(null);
            this._trocar(null);
            this._contraste(null);
            this._aoMudarTom(null);
            return;
        }
        const variante = Main.getStyleVariant();
        const cores = await this._tom(variante);
        if (vez !== this._vez)
            return;
        const tom = cores?.tom ?? null;
        this._contraste(cores?.claro, cores?.texto);
        this._destacar(tom);
        this._aoMudarTom(tom);
        if (tom === null) {
            this._trocar(null);
            return;
        }
        try {
            const original = this._pasta.get_child(`stylesheet-${variante}.css`);
            const css = tingirCss(
                new TextDecoder().decode(original.load_contents(null)[1]) + cinzasDoGnome(variante), tom);
            // O Shell só relê uma folha se o arquivo for outro.
            const pasta = GLib.build_filenamev([GLib.get_user_cache_dir(), 'chromeos-shelf']);
            GLib.mkdir_with_parents(pasta, 0o700);
            const folha = Gio.File.new_for_path(`${pasta}/cores-${variante}-${Math.round(tom)}.css`);
            GLib.file_set_contents(folha.get_path(), css);
            this._trocar(folha);
        } catch (e) {
            console.warn(`Cores do papel de parede: ${e.message}`);
            this._trocar(null);
        }
    }

    // A cor de destaque é do sistema: vale também nos apps. A de antes fica guardada.
    _destacar(tom) {
        const antes = this._settings.get_string('accent-before');
        if (tom !== null && this._settings.get_boolean('wallpaper-accent')) {
            if (!antes)
                this._settings.set_string('accent-before', this._interface.get_string('accent-color'));
            this._destaque = destaqueDoTom(tom);
            this._interface.set_string('accent-color', this._destaque);
        } else if (antes) {
            this._destaque = antes;
            this._interface.set_string('accent-color', antes);
            this._settings.reset('accent-before');
        }
    }

    // Se a pessoa escolher outra cor nas Configurações, a escolha dela vale.
    _aoMudarDestaque() {
        if (!this._settings.get_string('accent-before') || !this._destaque ||
            this._interface.get_string('accent-color') === this._destaque)
            return;
        this._settings.reset('accent-before');
        this._settings.set_boolean('wallpaper-accent', false);
    }

    _trocar(folha) {
        const antiga = this._folha;
        if (antiga === folha || folha && antiga?.equal(folha))
            return;
        const tema = St.ThemeContext.get_for_stage(global.stage).get_theme();
        // Põe a nova antes de tirar a antiga, para não piscar.
        if (folha)
            tema.load_stylesheet(folha);
        if (antiga) {
            tema.unload_stylesheet(antiga);
            antiga.delete_async(GLib.PRIORITY_LOW, null, (a, res) => {
                try {
                    a.delete_finish(res);
                } catch {
                    // Já não estava lá.
                }
            });
        }
        this._folha = folha;
    }
}
