import Clutter from 'gi://Clutter';
import St from 'gi://St';

import {iniciais, tomDoNome} from './logica.js';

let tema = null;

// Apps sem ícone próprio recebem do GNOME uma engrenagem igual para todos.
function temIcone(app) {
    const icone = app.app_info?.get_icon();
    if (!icone)
        return false;
    tema ??= new St.IconTheme();
    return !!tema.lookup_by_gicon(icone, 64, 0);
}

export const esquecerTema = () => (tema = null);

// Todos os ícones do mesmo tamanho e contorno, sobre uma placa arredondada.
// Quem não tem ícone próprio ganha a inicial do nome.
export function iconeEmPlaca(app, tamanho) {
    const proprio = temIcone(app);
    const placa = new St.Bin({
        style_class: 'beira-placa',
        style: `width: ${tamanho}px; height: ${tamanho}px; border-radius: ${Math.round(tamanho * 0.23)}px;`,
        x_align: Clutter.ActorAlign.CENTER, y_align: Clutter.ActorAlign.CENTER,
    });
    if (proprio) {
        placa.child = app.create_icon_texture(Math.round(tamanho * 0.76));
    } else {
        placa.style += ` background-color: ${tomDoNome(app.get_name())};`;
        placa.child = new St.Label({
            text: iniciais(app.get_name()), style: `font-size: ${Math.round(tamanho * 0.5)}px; margin: 0; height: ${Math.round(tamanho * 0.64)}px;`,
            style_class: 'beira-placa-letra',
        });
    }
    placa.child.set({x_align: Clutter.ActorAlign.CENTER, y_align: Clutter.ActorAlign.CENTER, x_expand: true, y_expand: true});
    return placa;
}

export const usaPlacas = settings =>
    settings.get_string('shelf-layout') === 'macos' && settings.get_boolean('uniform-icons');
