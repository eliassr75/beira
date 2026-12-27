import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {corDaBarra, textoSobre} from './logica.js';

const CLASSES = {claro: 'texto-claro', escuro: 'texto-escuro'};

// Aplica a cor e a transparência escolhidas por cima do tema.
export class Fundo {
    constructor(settings) {
        this._settings = settings;
        this._estilo = null;
    }

    enable() {
        this._settings.connectObject(
            'changed::bar-color', () => this._aplicar(),
            'changed::opacity', () => this._aplicar(), this);
        Main.panel.connectObject(
            // O tema mudou entre claro e escuro.
            'style-changed', () => this._aplicar(),
            // O overview apaga o estilo do painel ao abrir e fechar.
            'notify::style', () => this._garantir(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        Main.panel.disconnectObject(this);
        Main.panel.style = null;
        Object.values(CLASSES).forEach(c => Main.panel.remove_style_class_name(c));
    }

    _corDoTema() {
        const [achou, cor] = Main.panel.get_theme_node().lookup_color('-barra-cor', false);
        return achou ? [cor.red, cor.green, cor.blue] : [27, 27, 31];
    }

    _aplicar() {
        const escolhida = this._settings.get_string('bar-color');
        const opacidade = this._settings.get_int('opacity');
        const texto = textoSobre(escolhida);
        for (const [nome, classe] of Object.entries(CLASSES)) {
            if (nome === texto)
                Main.panel.add_style_class_name(classe);
            else
                Main.panel.remove_style_class_name(classe);
        }
        this._estilo = escolhida || opacidade < 100
            ? `background-color: ${corDaBarra(escolhida, this._corDoTema(), opacidade)};`
            : null;
        this._garantir();
    }

    _garantir() {
        if (Main.panel.style !== this._estilo)
            Main.panel.style = this._estilo;
    }
}
