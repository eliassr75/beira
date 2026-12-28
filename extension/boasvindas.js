import Clutter from 'gi://Clutter';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as ModalDialog from 'resource:///org/gnome/shell/ui/modalDialog.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

// O que vem desligado, porque muda a barra ou um costume da pessoa.
const OPCOES = [
    ['clipboard-history', 'edit-paste-symbolic', 'Histórico de cópias e emojis', 'Super+V mostra o que você copiou.'],
    ['quick-note', 'document-edit-symbolic', 'Nota rápida', 'Super+Shift+N abre um bloquinho na barra.'],
    ['named-desks', 'view-grid-symbolic', 'Mesas com nome', 'Dá nome às áreas de trabalho e mostra a atual.'],
    ['super-launcher', 'view-app-grid-symbolic', 'Tecla Super abre o launcher', 'No lugar da visão geral das janelas.'],
    ['battery-saver', 'battery-low-symbolic', 'Economia de bateria', 'Liga antes de a bateria ficar no fim.'],
];

// Uma vez só, apresenta o que a barra faz e vem desligado.
export class BoasVindas {
    constructor(settings, abrirPreferencias) {
        this._settings = settings;
        this._abrirPreferencias = abrirPreferencias;
        this._dialogo = null;
    }

    enable() {
        if (this._settings.get_boolean('welcome-shown'))
            return;
        if (Main.layoutManager._startingUp)
            Main.layoutManager.connectObject('startup-complete', () => this.abrir(), this);
        else
            this.abrir();
    }

    disable() {
        Main.layoutManager.disconnectObject(this);
        // Interrompida, aparece de novo: só conta como vista quando é fechada.
        const dialogo = this._dialogo;
        this._dialogo = null;
        dialogo?.destroy();
    }

    abrir() {
        if (this._dialogo)
            return;
        Main.layoutManager.disconnectObject(this);
        const dialogo = new ModalDialog.ModalDialog({styleClass: 'chromeos-atalhos', destroyOnClose: true});
        this._dialogo = dialogo;
        dialogo.connect('destroy', () => (this._dialogo = null));
        const {contentLayout} = dialogo;
        contentLayout.add_child(new St.Label({
            style_class: 'chromeos-boasvindas-titulo', text: 'Boas-vindas à Beira', x_align: Clutter.ActorAlign.CENTER,
        }));
        const texto = new St.Label({
            style_class: 'chromeos-boasvindas-texto', x_align: Clutter.ActorAlign.CENTER,
            text: 'Estes recursos vêm desligados. Ligue os que quiser; dá para mudar depois, clicando com o botão direito na barra.',
        });
        texto.clutter_text.line_wrap = true;
        contentLayout.add_child(texto);
        this._linhas = OPCOES.map(opcao => this._linha(...opcao));
        this._linhas.forEach(linha => contentLayout.add_child(linha));
        dialogo.addButton({
            label: 'Mais opções', action: () => {
                this._concluir();
                this._abrirPreferencias();
            },
        });
        dialogo.addButton({label: 'Começar', action: () => this._concluir(), default: true, key: Clutter.KEY_Escape});
        // Sem o controle do teclado e do mouse, tenta na próxima sessão.
        if (!dialogo.open())
            dialogo.destroy();
    }

    _concluir() {
        this._settings.set_boolean('welcome-shown', true);
        this._dialogo.close();
    }

    _linha(chave, icone, nome, explicacao) {
        const linha = new St.Button({
            style_class: 'chromeos-painel-linha', can_focus: true, track_hover: true, x_expand: true,
            toggle_mode: true, checked: this._settings.get_boolean(chave), accessible_name: nome,
        });
        const caixa = new St.BoxLayout({style_class: 'chromeos-painel-linha-conteudo', x_expand: true});
        caixa.add_child(new St.Icon({icon_name: icone, icon_size: 20, y_align: Clutter.ActorAlign.CENTER}));
        const textos = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL, x_expand: true, y_align: Clutter.ActorAlign.CENTER,
        });
        textos.add_child(new St.Label({text: nome}));
        textos.add_child(new St.Label({style_class: 'chromeos-painel-detalhe', text: explicacao}));
        caixa.add_child(textos);
        const chavinha = new PopupMenu.Switch(linha.checked);
        chavinha.y_align = Clutter.ActorAlign.CENTER;
        caixa.add_child(chavinha);
        linha.child = caixa;
        linha.connect('notify::checked', () => {
            chavinha.state = linha.checked;
            this._settings.set_boolean(chave, linha.checked);
        });
        return linha;
    }
}
