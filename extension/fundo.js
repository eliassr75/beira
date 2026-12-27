import {corDaBarra, textoSobre} from './logica.js';

const CLASSES = {claro: 'texto-claro', escuro: 'texto-escuro'};

// Aplica a cor e a transparência escolhidas por cima do tema.
export class Fundo {
    constructor(settings, painel) {
        this._painel = painel;
        this._settings = settings;
        this._estilo = null;
    }

    enable() {
        this._settings.connectObject(
            'changed::bar-color', () => this._aplicar(),
            'changed::opacity', () => this._aplicar(), this);
        this._painel.connectObject(
            // O tema mudou entre claro e escuro.
            'style-changed', () => this._aplicar(),
            // O overview apaga o estilo do painel ao abrir e fechar.
            'notify::style', () => this._garantir(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._painel.disconnectObject(this);
        this._painel.style = null;
        Object.values(CLASSES).forEach(c => this._painel.remove_style_class_name(c));
    }

    _corDoTema() {
        const [achou, cor] = this._painel.get_theme_node().lookup_color('-barra-cor', false);
        return achou ? [cor.red, cor.green, cor.blue] : [27, 27, 31];
    }

    _aplicar() {
        const escolhida = this._settings.get_string('bar-color');
        const opacidade = this._settings.get_int('opacity');
        const texto = textoSobre(escolhida);
        for (const [nome, classe] of Object.entries(CLASSES)) {
            if (nome === texto)
                this._painel.add_style_class_name(classe);
            else
                this._painel.remove_style_class_name(classe);
        }
        this._estilo = escolhida || opacidade < 100
            ? `background-color: ${corDaBarra(escolhida, this._corDoTema(), opacidade)};`
            : null;
        this._garantir();
    }

    _garantir() {
        if (this._painel.style !== this._estilo)
            this._painel.style = this._estilo;
    }
}
