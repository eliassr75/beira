import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as MessageTray from 'resource:///org/gnome/shell/ui/messageTray.js';
import {SelectArea} from 'resource:///org/gnome/shell/ui/screenshot.js';

import {arrumarTexto} from './logica.js';
import {tr} from './textos.js';

const ATALHO = 'text-shortcut';
const ICONE = 'insert-text-symbolic';
// Menor que isto foi um clique, e não uma seleção.
const MINIMO = 8;
const LIMITE = 30;
const REDESENHAR = 100;

// Copia o texto de um pedaço da tela, mesmo de imagens e vídeos. A leitura é
// feita neste computador, e a imagem não é gravada em disco.
export class Texto {
    constructor(settings, pasta, abrirPreferencias) {
        this._settings = settings;
        this._leitor = pasta.get_child('leitor.js').get_path();
        this._abrirPreferencias = abrirPreferencias;
        this._ocupado = false;
        this._esperas = new Map();
    }

    enable() {
        Main.wm.addKeybinding(ATALHO, this._settings, Meta.KeyBindingFlags.IGNORE_AUTOREPEAT,
            Shell.ActionMode.NORMAL, () => this.copiar());
    }

    disable() {
        Main.wm.removeKeybinding(ATALHO);
        this._desligado = true;
        this._seletor?._grabHelper.ungrab();
        this._processo?.force_exit();
        for (const [id, resolver] of this._esperas) {
            GLib.source_remove(id);
            resolver();
        }
        this._esperas.clear();
    }

    copiar() {
        this._comLeitor(() => this._copiar());
    }

    copiarDaImagem(arquivo) {
        this._comLeitor(async () => {
            const [, conteudo] = arquivo.load_contents(null);
            await this._copiarTexto(new GLib.Bytes(conteudo));
        });
    }

    _comLeitor(acao) {
        if (this._ocupado)
            return;
        if (!GLib.find_program_in_path('tesseract')) {
            this._avisar(tr('Falta o leitor de texto'),
                tr('Instale em Configurações da barra → Copiar texto da tela.'),
                [tr('Abrir configurações'), this._abrirPreferencias]);
            return;
        }
        this._ocupado = true;
        acao().catch(e => {
            if (!this._desligado)
                Main.notifyError(tr('Não foi possível ler o texto'), e.message);
        }).finally(() => (this._ocupado = false));
    }

    async _copiar() {
        // O menu de onde veio o clique ainda está sumindo.
        await this._esperar(REDESENHAR);
        const area = this._desligado ? null : await this._selecionar();
        if (this._desligado || !area || area.width < MINIMO || area.height < MINIMO)
            return;
        await this._esperar(REDESENHAR);
        if (this._desligado)
            return;
        await this._copiarTexto(await this._fotografar(area));
    }

    async _copiarTexto(imagem) {
        const texto = arrumarTexto(await this._ler(imagem));
        if (this._desligado)
            return;
        if (!texto) {
            this._avisar(tr('Nenhum texto encontrado'), tr('Selecione só o texto, com um pouco de folga em volta.'));
            return;
        }
        St.Clipboard.get_default().set_text(St.ClipboardType.CLIPBOARD, texto);
        this._avisar(tr('Texto copiado'), texto);
    }

    _esperar(ms) {
        return new Promise(resolver => {
            const id = GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
                this._esperas.delete(id);
                resolver();
                return GLib.SOURCE_REMOVE;
            });
            this._esperas.set(id, resolver);
        });
    }

    async _selecionar() {
        const seletor = new SelectArea();
        this._seletor = seletor;
        const {x, y, width} = Main.layoutManager.primaryMonitor;
        const dica = new St.Label({
            style_class: 'chromeos-dica', text: tr('Arraste sobre o texto que quer copiar. Esc cancela.'),
        });
        seletor.add_child(dica);
        dica.set_position(x + Math.round((width - dica.width) / 2), y + 48);
        seletor._panGesture.connect('recognize', () => dica.hide());
        try {
            return await seletor.selectAsync();
        } finally {
            this._seletor = null;
        }
    }

    async _fotografar({x, y, width, height}) {
        const fluxo = Gio.MemoryOutputStream.new_resizable();
        await new Shell.Screenshot().screenshot_area(x, y, width, height, fluxo);
        fluxo.close(null);
        return fluxo.steal_as_bytes();
    }

    async _ler(imagem) {
        const processo = Gio.Subprocess.new(['gjs', '-m', this._leitor],
            Gio.SubprocessFlags.STDIN_PIPE | Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE);
        this._processo = processo;
        let demorou = false;
        const limite = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, LIMITE, () => {
            demorou = true;
            processo.force_exit();
            return GLib.SOURCE_CONTINUE;
        });
        try {
            const [saida, erro] = await new Promise((resolver, falhar) => {
                processo.communicate_async(imagem, null, (p, res) => {
                    try {
                        const [, ...partes] = p.communicate_finish(res);
                        resolver(partes.map(b => new TextDecoder().decode(b.toArray())));
                    } catch (e) {
                        falhar(e);
                    }
                });
            });
            if (demorou)
                throw new Error(tr('Demorou demais. Selecione um pedaço menor.'));
            if (!processo.get_successful())
                throw new Error(erro.trim().split('\n').at(-1) || tr('O leitor de texto falhou.'));
            return saida;
        } finally {
            GLib.source_remove(limite);
            this._processo = null;
        }
    }

    _avisar(title, body, acao = null) {
        const source = new MessageTray.Source({title: 'Beira', iconName: ICONE});
        Main.messageTray.add(source);
        const aviso = new MessageTray.Notification({source, title, body, isTransient: true});
        if (acao)
            aviso.addAction(...acao);
        source.addNotification(aviso);
    }
}
