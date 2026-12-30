import GLib from 'gi://GLib';
import Mtk from 'gi://Mtk';
import Shell from 'gi://Shell';

// Informa a cada janela onde está o seu ícone, para a animação de minimizar
// ir até ele. Sem isso, o Shell usa o canto superior esquerdo.
export class Destinos {
    constructor(apps, barra, cuida) {
        this._apps = apps;
        this._barra = barra;
        // Com uma barra por monitor, cada uma responde pelas janelas do seu.
        this._cuida = cuida;
        this._id = 0;
    }

    enable() {
        const agendar = () => this._agendar();
        const {_box: box} = this._apps;
        const observar = item => item.connectObject('notify::allocation', agendar, this);

        box.get_children().forEach(observar);
        box.connectObject(
            'child-added', (_box, item) => observar(item),
            'notify::allocation', agendar, this);
        this._apps.connectObject('notify::allocation', agendar, 'pagina-alterada', agendar, this);
        this._barra.caixa.connectObject('notify::allocation', agendar, this);
        Shell.WindowTracker.get_default().connectObject('tracked-windows-changed', agendar, this);
        global.display.connectObject('window-entered-monitor', agendar, this);
        // Ao encerrar a sessão, os ícones somem antes desta passada.
        this._apps.connectObject('destroy', () => {
            this._cancelar();
            this._encerrando = true;
        }, this);
        this._agendar();
    }

    _cancelar() {
        if (this._id)
            GLib.source_remove(this._id);
        this._id = 0;
    }

    disable() {
        this._cancelar();
        const {_box: box} = this._apps;
        box.get_children().forEach(item => item.disconnectObject(this));
        box.disconnectObject(this);
        this._apps.disconnectObject(this);
        this._barra.caixa.disconnectObject(this);
        global.display.disconnectObject(this);
        Shell.WindowTracker.get_default().disconnectObject(this);
        global.get_window_actors().map(a => a.meta_window).filter(w => w && this._cuida(w))
            .forEach(w => w.set_icon_geometry(null));
    }

    atualizar() {
        this._agendar();
    }

    // Espera o layout terminar e junta mudanças seguidas numa só passada.
    _agendar() {
        if (this._id || this._encerrando)
            return;
        this._id = GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            this._id = 0;
            this._atualizar();
            return GLib.SOURCE_REMOVE;
        });
    }

    _atualizar() {
        for (const item of this._apps._box.get_children()) {
            const {child} = item;
            const icone = child?.app && this._apps.destinoDoIcone(item);
            if (!icone)
                continue;
            const [x, y] = icone.get_transformed_position();
            const [width, height] = icone.get_transformed_size();
            if (!Number.isFinite(x) || !width)
                continue;
            const destino = new Mtk.Rectangle({
                x: Math.round(x),
                // Com a barra recolhida, vale a posição que ela tem quando aparece.
                y: Math.round(y - this._barra.painel.translation_y),
                width: Math.round(width),
                height: Math.round(height),
            });
            child.app.get_windows().filter(w => this._cuida(w)).forEach(w => w.set_icon_geometry(destino));
        }
    }
}
