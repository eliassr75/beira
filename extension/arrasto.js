import GLib from 'gi://GLib';

import * as DND from 'resource:///org/gnome/shell/ui/dnd.js';

const BORDA = 48;
const PASSO = 10;

// Arrastar apps dentro do launcher, com a lista rolando perto das bordas.
export class Arrasto {
    constructor(rolagem) {
        this._rolagem = rolagem;
        this._alvo = null;
        this._relogio = 0;
        this._x = 0;
        this._y = 0;
        this._monitor = {
            // Chamado antes dos alvos: quem estiver sob o mouse se marca de novo.
            dragMotion: ({x, y}) => {
                this._x = x;
                this._y = y;
                this._marcar(null);
                return DND.DragMotionResult.CONTINUE;
            },
        };
    }

    // Com aoSoltar, o botão também recebe apps.
    preparar(botao, {app = null, icone = null, aoSoltar = null}) {
        const serve = origem => aoSoltar && origem?.appDoLauncher && origem.appDoLauncher !== app;
        botao._delegate = {
            appDoLauncher: app,
            getDragActor: icone,
            getDragActorSource: () => botao,
            handleDragOver: origem => {
                if (!serve(origem))
                    return DND.DragMotionResult.CONTINUE;
                this._marcar(botao);
                return DND.DragMotionResult.MOVE_DROP;
            },
            acceptDrop: origem => {
                if (!serve(origem))
                    return false;
                aoSoltar(origem.appDoLauncher);
                return true;
            },
        };
        botao.connect('destroy', () => {
            if (this._alvo === botao)
                this._alvo = null;
        });
        if (!icone)
            return;
        const arrastavel = DND.makeDraggable(botao, {timeoutThreshold: 200});
        arrastavel.connect('drag-begin', () => this._comecar());
        arrastavel.connect('drag-end', () => this.terminar());
    }

    _marcar(botao) {
        this._alvo?.remove_style_class_name('alvo');
        this._alvo = botao;
        botao?.add_style_class_name('alvo');
    }

    _comecar() {
        this.terminar();
        [this._x, this._y] = global.get_pointer();
        DND.addDragMonitor(this._monitor);
        this._relogio = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 16, () => {
            const [lado, topo] = this._rolagem.get_transformed_position();
            const fim = topo + this._rolagem.height;
            const {vadjustment} = this._rolagem;
            if (this._x < lado || this._x > lado + this._rolagem.width)
                return GLib.SOURCE_CONTINUE;
            if (this._y < topo + BORDA)
                vadjustment.value -= PASSO;
            else if (this._y > fim - BORDA)
                vadjustment.value += PASSO;
            return GLib.SOURCE_CONTINUE;
        });
    }

    terminar() {
        this._marcar(null);
        DND.removeDragMonitor(this._monitor);
        if (this._relogio)
            GLib.source_remove(this._relogio);
        this._relogio = 0;
    }
}
