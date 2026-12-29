import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Pango from 'gi://Pango';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as MessageTray from 'resource:///org/gnome/shell/ui/messageTray.js';

import {lerHorario, quandoLembra} from './logica.js';
import {tr} from './textos.js';

const MAXIMO = 50;
const LETRAS = 200;
const ADIAR = 10;

const agora = () => Math.floor(Date.now() / 1000);
// O relógio avisa a cada minuto cheio: um lembrete no meio dele atrasaria.
const daquiA = minutos => Math.ceil((agora() + minutos * 60) / 60) * 60;
const amanhaCedo = () => {
    const d = new Date();
    return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 9).getTime() / 1000);
};

// Uma lista de tarefas simples no menu da data, abaixo dos compromissos. Cada
// tarefa é [feita, texto, lembrete], com o lembrete em segundos desde 1970 ou 0.
export class Tarefas {
    constructor(settings) {
        this._settings = settings;
        this._secao = null;
        this._relogio = null;
        this._escolhendo = null;
        this._avisos = new Map();
    }

    enable() {
        this._migrar();
        this._settings.connectObject(
            'changed::task-list', () => this._aplicar(),
            'changed::task-items', () => this._secao && this._mostrar(), this);
        this._aplicar();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._desligar();
    }

    // Até a 1.7, as tarefas não tinham lembrete e ficavam em outra chave.
    _migrar() {
        const antigas = this._settings.get_value('tasks').deepUnpack();
        if (!antigas.length)
            return;
        this._gravar([...this._ler(), ...antigas.map(([feita, texto]) => [feita, texto, 0])].slice(0, MAXIMO));
        this._settings.reset('tasks');
    }

    _aplicar() {
        this._desligar();
        if (this._settings.get_boolean('task-list'))
            this._ligar();
    }

    _ligar() {
        const eventos = Main.panel.statusArea.dateMenu?._eventsItem;
        if (!eventos)
            return;
        // As mesmas caixas dos compromissos, para ter a mesma aparência.
        this._secao = new St.BoxLayout({style_class: 'events-button chromeos-proximos', x_expand: true});
        const dentro = new St.BoxLayout({
            style_class: 'events-box', orientation: Clutter.Orientation.VERTICAL, x_expand: true,
        });
        this._secao.add_child(dentro);
        const topo = new St.BoxLayout({x_expand: true});
        topo.add_child(new St.Label({
            style_class: 'events-title', text: tr('Tarefas'), x_expand: true, y_align: Clutter.ActorAlign.CENTER,
        }));
        this._limpar = this._botao(tr('Limpar feitas'), () => {
            this._gravar(this._ler().filter(([feita]) => !feita));
            this._campo.grab_key_focus();
        });
        topo.add_child(this._limpar);
        dentro.add_child(topo);

        this._lista = new St.BoxLayout({orientation: Clutter.Orientation.VERTICAL, x_expand: true});
        dentro.add_child(this._lista);
        this._campo = new St.Entry({
            style_class: 'chromeos-tarefas-campo', hint_text: tr('Nova tarefa'), can_focus: true, x_expand: true,
        });
        this._campo.clutter_text.max_length = LETRAS;
        this._campo.clutter_text.connect('activate', () => this._adicionar());
        dentro.add_child(this._campo);
        this._criarEscolha(dentro);
        const coluna = eventos.get_parent();
        coluna.insert_child_at_index(this._secao, coluna.get_children().indexOf(eventos) + 1);
        Main.panel.statusArea.dateMenu.menu.connectObject('open-state-changed', () => this._escolher(null), this);
        this._mostrar();
    }

    _desligar() {
        this._relogio?.disconnectObject(this);
        this._relogio = null;
        Main.panel.statusArea.dateMenu?.menu.disconnectObject(this);
        // O bloqueio de tela também passa por aqui: sem resposta, o lembrete volta depois.
        const avisos = [...this._avisos.values()];
        this._avisos.clear();
        avisos.forEach(a => a.destroy());
        this._secao?.destroy();
        this._secao = null;
        this._escolhendo = null;
    }

    _botao(label, acao) {
        const botao = new St.Button({style_class: 'chromeos-tote-pasta', label, can_focus: true});
        botao.connect('clicked', acao);
        return botao;
    }

    _ler() {
        return this._settings.get_value('task-items').deepUnpack().map(([f, t, l]) => [f, t, Number(l)]);
    }

    _gravar(tarefas) {
        this._settings.set_value('task-items', new GLib.Variant('a(bsx)', tarefas));
    }

    _adicionar() {
        const texto = this._campo.text.trim();
        const tarefas = this._ler();
        if (!texto || tarefas.length >= MAXIMO)
            return;
        this._campo.text = '';
        this._gravar([...tarefas, [false, texto, 0]]);
    }

    _mostrar() {
        const tarefas = this._ler();
        // Refazer a lista não pode tirar o teclado de onde ele estava.
        const linhas = this._lista.get_children();
        const foco = global.stage.key_focus;
        const linha = linhas.findIndex(l => foco && l.contains(foco));
        const coluna = linha < 0 ? 0 : linhas[linha].get_children().indexOf(foco);
        this._lista.destroy_all_children();
        tarefas.forEach((t, i) => this._lista.add_child(this._novaLinha(t, i)));
        this._limpar.visible = tarefas.some(([feita]) => feita);
        if (linha >= 0) {
            const nova = this._lista.get_child_at_index(Math.min(linha, tarefas.length - 1));
            (nova?.get_child_at_index(coluna) ?? this._campo).grab_key_focus();
        }
        if (this._escolhendo && !this._achar(this._escolhendo))
            this._escolher(null);
        this._vigiar(tarefas);
    }

    _novaLinha(tarefa, i) {
        const [feita, texto, lembrete] = tarefa;
        const linha = new St.BoxLayout({x_expand: true});
        const dentro = new St.BoxLayout({style_class: 'chromeos-tote-linha', x_expand: true, x_align: Clutter.ActorAlign.FILL});
        dentro.add_child(new St.Icon({
            icon_name: feita ? 'checkbox-checked-symbolic' : 'checkbox-symbolic', icon_size: 16,
        }));
        const textos = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL, x_expand: true, y_align: Clutter.ActorAlign.CENTER,
        });
        const rotulo = new St.Label({text: texto, x_expand: true});
        rotulo.clutter_text.set({line_wrap: true, line_wrap_mode: Pango.WrapMode.WORD_CHAR, ellipsize: Pango.EllipsizeMode.NONE});
        if (feita)
            rotulo.add_style_class_name('chromeos-tarefa-feita');
        textos.add_child(rotulo);
        const quando = lembrete && !feita ? quandoLembra(new Date(lembrete * 1000), new Date()) : '';
        if (quando)
            textos.add_child(new St.Label({style_class: 'chromeos-painel-detalhe', text: quando}));
        dentro.add_child(textos);
        const marcar = new St.Button({
            style_class: 'chromeos-tote-arquivo chromeos-tarefa', child: dentro, can_focus: true, x_expand: true,
            toggle_mode: true, checked: feita, accessible_name: quando ? `${texto}, ${quando}` : texto,
        });
        // Marcar como feita também tira o lembrete.
        marcar.connect('clicked', () => this._gravar(this._ler().map((t, j) => j === i ? [!t[0], t[1], 0] : t)));
        linha.add_child(marcar);
        if (!feita)
            linha.add_child(this._acao('alarm-symbolic', tr('Lembrar de {}', texto), () => this._escolher(tarefa)));
        linha.add_child(this._acao('window-close-symbolic', tr('Apagar {}', texto),
            () => this._gravar(this._ler().filter((_t, j) => j !== i))));
        return linha;
    }

    _acao(icone, nome, acao) {
        const botao = new St.Button({
            style_class: 'chromeos-tote-acao', can_focus: true, y_align: Clutter.ActorAlign.CENTER,
            accessible_name: nome, child: new St.Icon({icon_name: icone, icon_size: 14}),
        });
        botao.connect('clicked', acao);
        return botao;
    }

    // ---- Lembretes ----

    // Toma o lugar do campo de tarefa nova enquanto a pessoa escolhe o horário.
    _criarEscolha(pai) {
        this._escolha = new St.BoxLayout({
            style_class: 'chromeos-lembrete', orientation: Clutter.Orientation.VERTICAL, x_expand: true, visible: false,
        });
        this._pergunta = new St.Label({style_class: 'chromeos-painel-detalhe'});
        this._escolha.add_child(this._pergunta);
        const prontos = new St.BoxLayout({style_class: 'chromeos-lembrete-prontos'});
        prontos.add_child(this._botao(tr('Em 1 hora'), () => this._marcar(daquiA(60))));
        prontos.add_child(this._botao(tr('Amanhã cedo'), () => this._marcar(amanhaCedo())));
        this._tirar = this._botao(tr('Tirar'), () => this._marcar(0));
        prontos.add_child(this._tirar);
        this._escolha.add_child(prontos);
        this._horario = new St.Entry({
            style_class: 'chromeos-tarefas-campo', hint_text: tr('Outro horário, como 14:30'), can_focus: true, x_expand: true,
        });
        this._horario.clutter_text.connect('activate', () => {
            const quando = lerHorario(this._horario.text, new Date());
            if (quando)
                this._marcar(Math.floor(quando.getTime() / 1000));
            else
                this._pergunta.text = tr('Não entendi o horário. Tente como 14:30.');
        });
        this._escolha.connect('key-press-event', (_a, evento) => {
            if (evento.get_key_symbol() !== Clutter.KEY_Escape)
                return Clutter.EVENT_PROPAGATE;
            this._escolher(null);
            this._campo.grab_key_focus();
            return Clutter.EVENT_STOP;
        });
        this._escolha.add_child(this._horario);
        pai.add_child(this._escolha);
    }

    _escolher(tarefa) {
        this._escolhendo = tarefa;
        this._escolha.visible = tarefa !== null;
        this._campo.visible = tarefa === null;
        if (!tarefa)
            return;
        this._pergunta.text = tr('Quando lembrar de “{}”?', tarefa[1]);
        this._tirar.visible = tarefa[2] > 0;
        this._horario.text = '';
        this._horario.grab_key_focus();
    }

    _marcar(quando) {
        const tarefa = this._escolhendo;
        this._escolher(null);
        this._campo.grab_key_focus();
        this._trocar(tarefa, t => [t[0], t[1], quando]);
    }

    // A lista pode ter mudado desde então: procura pelo conteúdo.
    _achar([, texto, lembrete]) {
        return this._ler().find(([feita, t, l]) => !feita && t === texto && l === lembrete);
    }

    _trocar([, texto, lembrete], nova) {
        const tarefas = this._ler();
        const i = tarefas.findIndex(([feita, t, l]) => !feita && t === texto && l === lembrete);
        if (i < 0)
            return;
        tarefas[i] = nova(tarefas[i]);
        this._gravar(tarefas);
    }

    // Sem lembrete marcado, não acompanha o relógio.
    _vigiar(tarefas) {
        const marcadas = tarefas.filter(([feita, , lembrete]) => !feita && lembrete);
        if (marcadas.length && !this._relogio) {
            this._relogio = Main.panel.statusArea.dateMenu._clock;
            this._relogio.connectObject('notify::clock', () => this._lembrar(this._ler()), this);
        } else if (!marcadas.length) {
            this._relogio?.disconnectObject(this);
            this._relogio = null;
        }
        // Resolvida pela lista, a tarefa não precisa mais do aviso.
        const chaves = marcadas.map(t => this._chave(t));
        [...this._avisos].filter(([chave]) => !chaves.includes(chave)).forEach(([chave, aviso]) => {
            this._avisos.delete(chave);
            aviso.destroy();
        });
        this._lembrar(tarefas);
    }

    _chave([, texto, lembrete]) {
        return `${lembrete} ${texto}`;
    }

    _lembrar(tarefas) {
        tarefas.filter(t => !t[0] && t[2] && t[2] <= agora() && !this._avisos.has(this._chave(t)))
            .forEach(t => this._avisar(t));
    }

    _avisar(tarefa) {
        const source = new MessageTray.Source({title: tr('Tarefas'), iconName: 'alarm-symbolic'});
        Main.messageTray.add(source);
        const aviso = new MessageTray.Notification({
            source, title: tarefa[1], body: tr('Lembrete: {}', quandoLembra(new Date(tarefa[2] * 1000), new Date())),
            // A pessoa pediu este aviso: aparece mesmo no modo foco e espera por ela.
            urgency: MessageTray.Urgency.CRITICAL,
        });
        const chave = this._chave(tarefa);
        this._avisos.set(chave, aviso);
        // Depois da ação, quem fecha o aviso é o GNOME.
        const responder = nova => () => {
            this._avisos.delete(chave);
            this._trocar(tarefa, nova);
        };
        aviso.addAction(tr('Feita'), responder(t => [true, t[1], 0]));
        aviso.addAction(tr('Mais {} minutos', ADIAR), responder(t => [false, t[1], daquiA(ADIAR)]));
        aviso.connect('activated', () => Main.panel.statusArea.dateMenu.menu.open());
        aviso.connect('destroy', () => {
            // Fechado pela pessoa, e não por aqui: já cumpriu o papel.
            if (this._avisos.get(chave) !== aviso)
                return;
            this._avisos.delete(chave);
            this._trocar(tarefa, t => [false, t[1], 0]);
        });
        source.addNotification(aviso);
    }
}
