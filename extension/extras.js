import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';

import {tr} from './textos.js';

const LIGADO = Gio.SettingsBindFlags.DEFAULT;

// A parte das configurações que usa os scripts da instalação pelo GitHub. O
// pacote do site de extensões leva outra no lugar: loja/extras.js.
export class Extras {
    constructor(prefs) {
        this._prefs = prefs;
    }

    get explicacaoDoRelatorio() {
        return tr('Junta as versões e os erros da barra para você conferir antes. Nada é enviado sozinho.');
    }

    inicio() {
        return [];
    }

    // A fonte em uso é a do sistema: a chave mostra e muda essa configuração.
    aparencia() {
        const sistema = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
        const ligada = () => sistema.get_string('font-name').startsWith('Google Sans Flex ');
        const explicacao = tr('Usa a Google Sans Flex no sistema. Na primeira vez, baixa 4 MB do Google Fonts.');
        const linha = new Adw.SwitchRow({
            title: tr('Fonte do ChromeOS'), subtitle: explicacao, active: ligada(),
        });
        const mostrar = () => (linha.active = ligada());
        sistema.connect('changed::font-name', mostrar);
        linha.connect('notify::active', () => {
            if (linha.active === ligada())
                return;
            linha.sensitive = false;
            this._ferramenta(['visual.sh', linha.active ? 'fonte' : 'sem-fonte'], erro => {
                linha.sensitive = true;
                linha.subtitle = erro === null ? explicacao : tr('Não foi possível trocar a fonte: {}', erro);
                mostrar();
            });
        });
        return [linha];
    }

    instalarCelular() {
        return this._instalar({
            titulo: tr('Conectar um Android'),
            subtitulo: tr('Instala o GSConnect neste computador. No celular, instale o app KDE Connect.'),
            script: 'celular.sh',
            pronto: tr('Pronto. Saia da sessão e entre de novo; depois, pareie pelo app KDE Connect no celular.'),
        });
    }

    instalarLeitor() {
        return this._instalar({
            titulo: tr('Leitor de texto'),
            subtitulo: tr('Instala o Tesseract, com português e inglês (cerca de 10 MB). A leitura é feita neste computador.'),
            script: 'texto.sh',
            pronto: tr('Pronto. Use Super+Shift+T e arraste sobre o texto.'),
        });
    }

    _instalar({titulo, subtitulo, script, pronto}) {
        const linha = new Adw.ActionRow({title: titulo, subtitle: subtitulo});
        const botao = new Gtk.Button({label: tr('Instalar'), valign: Gtk.Align.CENTER});
        botao.connect('clicked', () => {
            botao.sensitive = false;
            linha.subtitle = tr('Instalando…');
            this._ferramenta([script], erro => {
                botao.sensitive = erro !== null;
                botao.visible = erro !== null;
                linha.subtitle = erro === null ? pronto
                    : tr('Não foi possível instalar: {}', GLib.markup_escape_text(erro, -1));
            });
        });
        linha.add_suffix(botao);
        return linha;
    }

    versao(settings) {
        const avisar = new Adw.SwitchRow({
            title: tr('Avisar sobre versões novas'),
            subtitle: tr('Uma vez por dia, consulta o GitHub. Nada é instalado sem o seu clique.'),
        });
        settings.bind('update-check', avisar, 'active', LIGADO);

        const linha = new Adw.ActionRow({title: `Beira ${this._prefs.metadata['version-name']}`});
        const botao = new Gtk.Button({label: tr('Procurar atualização'), valign: Gtk.Align.CENTER});
        let nova = '';
        const falhou = erro => (linha.subtitle = GLib.markup_escape_text(tr('Não deu certo: {}', erro), -1));
        botao.connect('clicked', () => {
            botao.sensitive = false;
            linha.subtitle = nova ? tr('Instalando…') : tr('Procurando…');
            this._ferramenta(['atualizar.py', nova ? 'instalar' : 'procurar'], (erro, saida) => {
                botao.sensitive = true;
                if (erro !== null) {
                    falhou(erro);
                } else if (nova) {
                    linha.subtitle = tr('Versão {} instalada. Saia da sessão e entre de novo.', nova);
                    botao.visible = false;
                } else {
                    nova = saida.trim();
                    linha.subtitle = nova ? tr('A versão {} está disponível.', nova) : tr('Você tem a versão mais recente.');
                    if (nova) {
                        botao.label = tr('Atualizar');
                        botao.add_css_class('suggested-action');
                    }
                }
            });
        });
        linha.add_suffix(botao);
        return [avisar, linha];
    }

    relatorio(pronto) {
        this._ferramenta(['relatorio.py'], pronto);
    }

    final(window) {
        const group = new Adw.PreferencesGroup();
        const linha = new Adw.ActionRow({
            title: tr('Restaurar visual original'),
            subtitle: tr('Remove esta barra e devolve a dock e a barra superior do Ubuntu.'),
        });
        const botao = new Gtk.Button({
            label: tr('Restaurar…'), valign: Gtk.Align.CENTER, css_classes: ['destructive-action'],
        });
        botao.connect('clicked', () => this._confirmar(window));
        linha.add_suffix(botao);
        group.add(linha);
        return [group];
    }

    _confirmar(window) {
        const dialogo = new Adw.AlertDialog({
            heading: tr('Restaurar o visual original?'),
            body: tr('A Beira será removida e a dock do Ubuntu voltará. Seus apps e arquivos não são afetados.'),
            close_response: 'cancelar',
        });
        dialogo.add_response('cancelar', tr('Cancelar'));
        dialogo.add_response('restaurar', tr('Restaurar'));
        dialogo.set_response_appearance('restaurar', Adw.ResponseAppearance.DESTRUCTIVE);
        dialogo.connect('response', (_d, resposta) => {
            if (resposta === 'restaurar')
                this._executar(window);
        });
        dialogo.present(window);
    }

    _executar(window) {
        this._ferramenta(['restaurar.sh'], erro => {
            if (erro === null)
                window.close();
            else
                window.add_toast(new Adw.Toast({title: tr('Não foi possível restaurar: {}', erro)}));
        });
    }

    // Roda um script da barra; ao terminar, passa null ou a mensagem de erro, e a saída.
    _ferramenta([script, ...argumentos], pronto) {
        try {
            const caminho = this._prefs.dir.get_child('ferramentas').get_child(script).get_path();
            const processo = Gio.Subprocess.new([caminho, ...argumentos],
                Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE);
            processo.communicate_utf8_async(null, null, (p, res) => {
                const [, saida, erro] = p.communicate_utf8_finish(res);
                pronto(p.get_successful() ? null : erro.trim().split('\n').at(-1) || tr('erro desconhecido'), saida);
            });
        } catch (e) {
            pronto(e.message);
        }
    }
}
