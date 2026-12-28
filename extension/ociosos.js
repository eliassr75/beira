import GLib from 'gi://GLib';
import Shell from 'gi://Shell';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as MessageTray from 'resource:///org/gnome/shell/ui/messageTray.js';

import {guardar, retomar} from './bloqueio.js';
import {descreverServico, iniciarServico, ler, medirUnidade, pararServico, raizDosApps} from './consumo.js';
import {passoDaOciosidade, segundosDeCpu, tamanhoLegivel} from './logica.js';
import {ICONE} from './servicos.js';
import {tr} from './textos.js';

const INTERVALO = 60;
// Desligar algo menor que isto não faria diferença.
const MINIMO = 300 * 1024 ** 2;
const MODOS = ['ask', 'stop', 'never'];

// Percebe os programas dos botões que estão ligados sem fazer nada.
export class Ociosos {
    constructor(settings) {
        this._settings = settings;
        this._id = 0;
        this._raiz = raizDosApps();
        this._avisos = new Map();
        // É com a pessoa longe, e a tela bloqueada, que os programas ficam parados.
        this._estados = retomar('ociosos') ?? new Map();
        this._pararServico = pararServico;
        this._iniciarServico = iniciarServico;
        this._agora = () => GLib.get_monotonic_time() / 1e6;
    }

    enable() {
        this._settings.connectObject(
            'changed::service-toggles', () => this._aplicar(),
            'changed::idle-services', () => this._aplicar(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._desligar();
        guardar('ociosos', this._estados);
    }

    get _modo() {
        return MODOS[this._settings.get_enum('idle-services')];
    }

    _aplicar() {
        this._desligar();
        const nomes = this._settings.get_strv('service-toggles');
        for (const nome of this._estados.keys()) {
            if (!nomes.includes(nome))
                this._estados.delete(nome);
        }
        if (this._modo === 'never' || !nomes.length)
            return;
        this._id = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, INTERVALO, () => {
            this._verificar().catch(e => console.error(e));
            return GLib.SOURCE_CONTINUE;
        });
    }

    _desligar() {
        if (this._id)
            GLib.source_remove(this._id);
        this._id = 0;
        [...this._avisos.values()].forEach(a => a.destroy());
        this._avisos.clear();
    }

    async _verificar() {
        const limite = this._settings.get_int('idle-minutes') * 60;
        const agora = this._agora();
        await Promise.all(this._settings.get_strv('service-toggles').map(async nome => {
            const cpu = segundosDeCpu(ler(`${this._raiz}/${nome}/cpu.stat`));
            if (cpu === null) {
                this._estados.delete(nome);
                this._avisos.get(nome)?.destroy();
                return;
            }
            const estado = passoDaOciosidade(this._estados.get(nome), {cpu, agora, limite, intervalo: INTERVALO});
            this._estados.set(nome, estado);
            // Voltou a trabalhar: o aviso antigo não vale mais.
            if (estado.trabalhou)
                this._avisos.get(nome)?.destroy();
            if (!estado.agir)
                return;
            const {ram, troca} = medirUnidade(this._raiz, nome);
            if (ram + troca < MINIMO)
                return;
            estado.avisado = true;
            const dados = await descreverServico(nome);
            // Durante a consulta, a opção ou o serviço pode ter mudado.
            if (dados?.estado !== 'active' || !this._id || this._estados.get(nome) !== estado)
                return;
            this._agir(nome, dados.titulo, ram + troca, Math.floor((agora - estado.desde) / 60));
        }));
    }

    _agir(nome, titulo, bytes, minutos) {
        const app = Shell.AppSystem.get_default().lookup_app(nome.replace(/\.service$/, '.desktop'));
        const quem = app?.get_name() ?? titulo;
        const quanto = tamanhoLegivel(bytes);
        if (this._modo === 'stop') {
            this._pararServico(nome);
            this._avisar(nome, tr('{} foi desligado', quem),
                tr('Estava parado há {} min e ocupava {}.', minutos, quanto),
                [[tr('Ligar de novo'), () => this._iniciarServico(nome)]]);
        } else {
            this._avisar(nome, tr('{} está parado há {} min', quem, minutos),
                tr('Ele ocupa {}. Quer desligar para liberar a memória?', quanto),
                [[tr('Desligar'), () => this._pararServico(nome)], [tr('Manter ligado'), () => {}]]);
        }
    }

    _avisar(nome, title, body, acoes) {
        this._avisos.get(nome)?.destroy();
        const fonte = new MessageTray.Source({title: tr('Programas parados'), icon: ICONE});
        Main.messageTray.add(fonte);
        const aviso = new MessageTray.Notification({source: fonte, title, body});
        acoes.forEach(([rotulo, acao]) => aviso.addAction(rotulo, acao));
        this._avisos.set(nome, aviso);
        aviso.connect('destroy', () => {
            if (this._avisos.get(nome) === aviso)
                this._avisos.delete(nome);
        });
        fonte.addNotification(aviso);
    }
}
