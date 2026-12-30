import GLib from 'gi://GLib';

import * as DND from 'resource:///org/gnome/shell/ui/dnd.js';

const BORDA = 48;
const PASSO = 10;
// Parte do botão que, de cada lado, insere em vez de juntar.
const LATERAL = 0.25;
const VIRAR = 600;

// Arrastar apps dentro do launcher, com a lista rolando perto das bordas.
export class Arrasto {
    constructor(rolagem, aoVirar = null) {
        this._rolagem = rolagem;
        this._aoVirar = aoVirar;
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

    // Com aoSoltar, o botão também recebe apps; com aoInserir, os lados dele
    // recebem qualquer item, que muda de lugar.
    preparar(botao, {app = null, icone = null, aoSoltar = null, aoInserir = null, item = app?.get_id()}) {
        const serve = origem => aoSoltar && origem?.appDoLauncher && origem.appDoLauncher !== app;
        const lado = (origem, x) => {
            if (!aoInserir || !origem?.itemDoLauncher || origem.itemDoLauncher === item)
                return null;
            if (x < botao.width * LATERAL)
                return 'antes';
            return x > botao.width * (1 - LATERAL) ? 'depois' : null;
        };
        botao._delegate = {
            appDoLauncher: app,
            itemDoLauncher: item,
            getDragActor: icone,
            getDragActorSource: () => botao,
            handleDragOver: (origem, _ator, x) => {
                const onde = lado(origem, x);
                if (!onde && !serve(origem))
                    return DND.DragMotionResult.CONTINUE;
                this._marcar(botao, onde ?? 'alvo');
                return DND.DragMotionResult.MOVE_DROP;
            },
            acceptDrop: (origem, _ator, x) => {
                const onde = lado(origem, x);
                if (onde) {
                    aoInserir(origem.itemDoLauncher, onde === 'depois');
                    return true;
                }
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

    _marcar(botao, como = 'alvo') {
        ['alvo', 'antes', 'depois'].forEach(c => this._alvo?.remove_style_class_name(c));
        this._alvo = botao;
        botao?.add_style_class_name(como);
    }

    _comecar() {
        this.terminar();
        [this._x, this._y] = global.get_pointer();
        DND.addDragMonitor(this._monitor);
        let desde = 0;
        this._relogio = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 16, () => {
            const [lado, topo] = this._rolagem.get_transformed_position();
            if (this._aoVirar) {
                const agora = GLib.get_monotonic_time() / 1000;
                const direcao = this._x < lado + BORDA ? -1 : this._x > lado + this._rolagem.width - BORDA ? 1 : 0;
                if (!direcao) {
                    desde = 0;
                } else if (!desde) {
                    desde = agora;
                } else if (agora - desde > VIRAR) {
                    desde = agora;
                    this._aoVirar(direcao);
                }
            }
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
