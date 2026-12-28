import GLib from 'gi://GLib';
import Shell from 'gi://Shell';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as MessageTray from 'resource:///org/gnome/shell/ui/messageTray.js';

import {ler, medirUnidades, pararServico, raizDosApps, servicoDaPessoa, unidadeDe} from './consumo.js';
import {apertoDeMemoria, chaveDaUnidade, lerMemoria, passoDoAviso, somarPorApp, tamanhoLegivel} from './logica.js';
import {ICONE} from './servicos.js';
import {tr} from './textos.js';

const INTERVALO = 5;
const FOLGADO = 0.2;
const MAXIMO = 2;
// Fechar algo menor que isto não resolveria.
const MINIMO = 300 * 1024 ** 2;

// Avisa quando a memória está acabando e oferece fechar o que mais pesa.
export class Memoria {
    constructor(settings) {
        this._settings = settings;
        this._id = 0;
        this._estado = {};
        this._aviso = null;
        this._raiz = raizDosApps();
        this._unidadeDe = unidadeDe;
        this._servicoDaPessoa = servicoDaPessoa;
        this._pararServico = pararServico;
    }

    enable() {
        this._settings.connectObject('changed::memory-warning', () => this._aplicar(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._desligar();
    }

    _aplicar() {
        this._desligar();
        if (!this._settings.get_boolean('memory-warning'))
            return;
        this._id = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, INTERVALO, () => {
            this._verificar();
            return GLib.SOURCE_CONTINUE;
        });
    }

    _desligar() {
        if (this._id)
            GLib.source_remove(this._id);
        this._id = 0;
        this._estado = {};
        this._retirar();
    }

    medir() {
        return lerMemoria(ler('/proc/meminfo'), ler('/proc/pressure/memory'));
    }

    _verificar() {
        const medida = this.medir();
        const aperto = apertoDeMemoria(medida);
        this._estado = passoDoAviso(this._estado, {
            aperto,
            folgado: medida.livre / medida.total > FOLGADO,
            agora: GLib.get_monotonic_time() / 1e6,
        });
        if (this._estado.acao === 'avisar')
            this._avisar(aperto).catch(e => console.error(e));
        else if (this._estado.acao === 'retirar')
            this._retirar();
    }

    // Apps com janela e serviços da pessoa, do mais pesado para o mais leve.
    // Fechar um app pede a ele que feche: ele pode perguntar se deve salvar.
    async listar(peso, minimo) {
        const consumo = somarPorApp(medirUnidades(this._raiz));
        const achados = new Map();
        for (const app of Shell.AppSystem.get_default().get_running()) {
            const janelas = app.get_windows();
            for (const pid of new Set(janelas.map(j => j.get_pid()))) {
                const unidade = this._unidadeDe(pid);
                const chave = unidade && chaveDaUnidade(unidade);
                // Apps instalados pelo navegador dividem o processo com ele.
                if (consumo.has(chave) && !(achados.get(chave)?.janelas >= janelas.length))
                    achados.set(chave, {app, janelas: janelas.length});
            }
        }
        const apps = new Map();
        for (const [chave, {app}] of achados)
            apps.set(app, (apps.get(app) ?? 0) + peso(consumo.get(chave)));
        const itens = [...apps].map(([app, bytes]) => ({
            id: app.get_id(), app, nome: app.get_name(), bytes, rotulo: tr('Fechar {}', app.get_name()),
            fechar: () => app.request_quit(),
        }));
        for (const [chave, medida] of consumo) {
            if (achados.has(chave) || !chave.endsWith('.service') || peso(medida) < minimo)
                continue;
            const nome = await this._servicoDaPessoa(chave);
            if (nome) {
                itens.push({
                    id: chave, gicon: ICONE, nome, bytes: peso(medida), rotulo: tr('Parar {}', nome),
                    fechar: () => this._pararServico(chave),
                });
            }
        }
        return itens.filter(i => i.bytes >= minimo).sort((a, b) => b.bytes - a.bytes);
    }

    async _pesados(aperto) {
        // O que está no swap só importa quando é o swap que está no fim.
        const peso = ({ram, troca}) => aperto === 'troca' ? ram + troca : ram;
        return (await this.listar(peso, MINIMO)).slice(0, MAXIMO);
    }

    async _avisar(aperto) {
        const pesados = await this._pesados(aperto);
        // Pode ter sido desligado enquanto media.
        if (!this._id || !this._estado.ativo)
            return;
        this._retirar();
        const [maior] = pesados;
        const fonte = new MessageTray.Source({title: tr('Memória'), iconName: 'dialog-warning-symbolic'});
        Main.messageTray.add(fonte);
        this._aviso = new MessageTray.Notification({
            source: fonte,
            title: tr('A memória está acabando'),
            body: maior
                ? tr('{} usa {}. Salve seu trabalho e feche algo para o computador não travar.', maior.nome, tamanhoLegivel(maior.bytes))
                : tr('Salve seu trabalho e feche algo para o computador não travar.'),
            // Travar é pior que interromper: aparece mesmo no modo foco.
            urgency: MessageTray.Urgency.CRITICAL,
        });
        for (const {rotulo, fechar} of pesados)
            this._aviso.addAction(rotulo, fechar);
        this._aviso.connect('destroy', () => (this._aviso = null));
        fonte.addNotification(this._aviso);
    }

    _retirar() {
        this._aviso?.destroy();
        this._aviso = null;
    }
}
