import Clutter from 'gi://Clutter';

import {InjectionManager} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

// Com um menu da barra aberto, o GNOME troca para o de outro ícone quando o
// mouse passa por cima, e um clique só fecha. Aqui a troca é no clique.
export class TrocaDeMenus {
    enable() {
        this._injections = new InjectionManager();
        const gerente = Main.panel.menuManager;
        const troca = this;
        this._injections.overrideMethod(gerente, '_changeMenu', original => function (menu) {
            // Pelo teclado, o foco já está no botão; pelo mouse, não.
            const foco = global.stage.get_key_focus();
            if (foco && menu.sourceActor.contains(foco))
                original.call(this, menu);
        });
        this._injections.overrideMethod(gerente, 'addMenu', original => function (menu, posicao) {
            original.call(this, menu, posicao);
            troca._observar(menu);
        });
        gerente._menus.forEach(menu => this._observar(menu));
    }

    disable() {
        this._injections.clear();
        Main.panel.menuManager._menus.forEach(menu => menu.actor.disconnectObject(this));
    }

    // Roda depois do GNOME, que já fechou o menu aberto.
    _observar(menu) {
        menu.actor?.disconnectObject(this);
        menu.actor?.connectObject('captured-event', (_ator, evento) => {
            const tipo = evento.type();
            const clique = tipo === Clutter.EventType.TOUCH_BEGIN ||
                tipo === Clutter.EventType.BUTTON_PRESS && evento.get_button() !== Clutter.BUTTON_MIDDLE;
            if (!clique)
                return Clutter.EVENT_PROPAGATE;
            const alvo = global.stage.get_event_actor(evento);
            const outro = Main.panel.menuManager._findMenuForSource(alvo);
            if (!outro || outro === menu || menu.actor.contains(alvo))
                return Clutter.EVENT_PROPAGATE;
            outro.open();
            return Clutter.EVENT_STOP;
        }, this);
    }
}
