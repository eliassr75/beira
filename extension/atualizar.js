import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as MessageTray from 'resource:///org/gnome/shell/ui/messageTray.js';
import * as SystemActions from 'resource:///org/gnome/shell/misc/systemActions.js';

import {esperaDaProcura} from './logica.js';
import {tr} from './textos.js';

const NOVIDADES = 'https://github.com/eliassr75/beira/commits/main';

// Uma vez por dia, pergunta ao GitHub se há versão nova. Só baixa e instala
// quando a pessoa pede.
export class Atualizar {
    constructor(settings, pasta) {
        this._settings = settings;
        this._script = pasta.get_child('ferramentas').get_child('atualizar.py');
        this._id = 0;
    }

    enable() {
        this._settings.connectObject('changed::update-check', () => this._agendar(), this);
        this._agendar();
    }

    disable() {
        this._desligado = true;
        this._settings.disconnectObject(this);
        this._cancelar();
        this._procura?.force_exit();
        this._aviso?.destroy();
        this._aviso = null;
    }

    _cancelar() {
        if (this._id)
            GLib.source_remove(this._id);
        this._id = 0;
    }

    _agendar(falhou = false) {
        this._cancelar();
        if (this._desligado || !this._settings.get_boolean('update-check') || !this._script.query_exists(null))
            return;
        const agora = Math.floor(Date.now() / 1000);
        const espera = esperaDaProcura(agora, this._settings.get_int64('update-checked'), falhou);
        this._id = GLib.timeout_add_seconds(GLib.PRIORITY_LOW, espera, () => {
            this._id = 0;
            this.procurar().then(() => this._agendar(), () => this._agendar(true));
            return GLib.SOURCE_REMOVE;
        });
    }

    async procurar() {
        const versao = (await this._rodar('procurar')).trim();
        if (this._desligado)
            return;
        this._settings.set_int64('update-checked', Math.floor(Date.now() / 1000));
        // Cada versão é avisada uma vez; depois, ela continua nas configurações.
        if (!versao || versao === this._settings.get_string('update-notified'))
            return;
        this._settings.set_string('update-notified', versao);
        this._avisar(tr('Beira {} disponível', versao), tr('A instalação leva alguns segundos e mantém suas configurações.'),
            [tr('Atualizar'), () => this.instalar()],
            [tr('O que mudou'), () => Gio.AppInfo.launch_default_for_uri(NOVIDADES, global.create_app_launch_context(0, -1))]);
    }

    async instalar() {
        try {
            await this._rodar('instalar');
            this._avisar(tr('Beira atualizada'), tr('Saia da sessão e entre de novo para usar a versão nova.'),
                [tr('Sair agora…'), () => SystemActions.getDefault().activateLogout()]);
        } catch (e) {
            this._avisar(tr('Não foi possível atualizar a Beira'), e.message,
                [tr('Tentar de novo'), () => this.instalar()]);
        }
    }

    async _rodar(acao) {
        const processo = Gio.Subprocess.new([this._script.get_path(), acao],
            Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE);
        // Uma instalação em andamento nunca é interrompida: ficaria pela metade.
        if (acao === 'procurar')
            this._procura = processo;
        const [saida, erro] = await new Promise((resolver, falhar) => {
            processo.communicate_utf8_async(null, null, (p, res) => {
                try {
                    resolver(p.communicate_utf8_finish(res).slice(1));
                } catch (e) {
                    falhar(e);
                }
            });
        });
        if (acao === 'procurar')
            this._procura = null;
        if (!processo.get_successful())
            throw new Error(erro.trim().split('\n').at(-1) || tr('erro desconhecido'));
        return saida;
    }

    _avisar(title, body, ...acoes) {
        if (this._desligado)
            return;
        this._aviso?.destroy();
        const source = new MessageTray.Source({title: 'Beira', iconName: 'software-update-available-symbolic'});
        Main.messageTray.add(source);
        const aviso = new MessageTray.Notification({source, title, body});
        acoes.forEach(acao => aviso.addAction(...acao));
        aviso.connect('destroy', () => {
            if (this._aviso === aviso)
                this._aviso = null;
        });
        this._aviso = aviso;
        source.addNotification(aviso);
    }
}
