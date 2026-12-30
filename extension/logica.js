// Regras puras, sem dependência do Shell, para poderem ser testadas com gjs.

import {LOCAL, emPortugues, tr} from './textos.js';

// A curva desloca os centros. Sua derivada dá a escala sem sobrepor os vizinhos.
export function ondaDaDock(distancia, passo, folga) {
    const raio = passo * 1.35;
    const alcance = Math.min(raio * 0.5, Math.max(0, folga));
    const t = Math.tanh(distancia / raio);
    return {x: alcance * t, escala: 1 + alcance / raio * (1 - t * t)};
}

// Os escolhidos primeiro; o que é novo ou não foi citado vem depois.
export const ordemDosModulos = (escolhida, todos) => {
    const validos = [...new Set(escolhida)].filter(id => todos.includes(id));
    return [...validos, ...todos.filter(id => !validos.includes(id))];
};

// A primeira letra ou número do nome, para apps sem ícone.
export const iniciais = nome => (nome.match(/[\p{L}\p{N}]/u)?.[0] ?? '•').toLocaleUpperCase();

const TONS = ['#3b6fd4', '#2f8f6b', '#b4552d', '#8a4fc2', '#b23a62', '#4f6b7d'];
export const tomDoNome = nome => TONS[[...nome].reduce((soma, c) => (soma * 31 + c.codePointAt(0)) % 9973, 0) % TONS.length];

export const TIPOS_DE_WIDGET = ['clock', 'calendar', 'weather', 'resources'];

export function lerWidgets(texto) {
    let lista;
    try {
        lista = JSON.parse(texto);
    } catch {
        return [];
    }
    if (!Array.isArray(lista))
        return [];
    const fracao = v => Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
    return lista.filter(w => TIPOS_DE_WIDGET.includes(w?.tipo)).slice(0, 12).map(({tipo, x, y, tamanho}) => ({
        tipo, x: fracao(x), y: fracao(y), tamanho: [0, 1, 2].includes(tamanho) ? tamanho : 1,
    }));
}

// As semanas do mês, com 0 nos dias que são de outro. mes vai de 0 a 11.
export function diasDoMes(ano, mes, inicio) {
    const vazios = (new Date(ano, mes, 1).getDay() - inicio + 7) % 7;
    const dias = [...Array(vazios).fill(0), ...Array.from({length: new Date(ano, mes + 1, 0).getDate()}, (_, i) => i + 1)];
    while (dias.length % 7)
        dias.push(0);
    return emLinhas(dias, 7);
}

export const sinaisDoIcone = tamanho => ({
    ponto: Math.max(3, Math.round(tamanho / 11)), letra: Math.max(8, Math.round(tamanho * 0.22)),
});

export function alturaDaBarra(settings) {
    // 18 px de moldura e 10 px entre a dock e a borda da tela.
    return settings.get_string('shelf-layout') === 'macos'
        ? settings.get_int('dock-icon-size') + 28 : settings.get_int('shelf-height');
}

export function acaoDoClique(janelas, focada) {
    if (janelas === 0)
        return 'abrir';
    if (!focada)
        return 'focar';
    return janelas === 1 ? 'minimizar' : 'alternar';
}

const MINIMO = 16;

export function tamanhoDoIcone(preferido, quantidade, larguraLivre, folga) {
    if (quantidade === 0)
        return preferido;
    const cabe = Math.floor(larguraLivre / quantidade) - folga;
    return Math.max(MINIMO, Math.min(preferido, cabe));
}

function rgb(hex) {
    return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
}

const HEX = /^#[0-9a-f]{6}$/i;

export function corDaBarra(escolhida, doTema, opacidade) {
    const [r, g, b] = HEX.test(escolhida) ? rgb(escolhida) : doTema;
    return `rgba(${r}, ${g}, ${b}, ${opacidade / 100})`;
}

// Cor de texto legível sobre a cor escolhida; null mantém a do tema.
export function textoSobre(escolhida) {
    if (!HEX.test(escolhida))
        return null;
    const [r, g, b] = rgb(escolhida);
    return (r * 299 + g * 587 + b * 114) / 1000 > 140 ? 'escuro' : 'claro';
}

export function emLinhas(itens, colunas) {
    const linhas = [];
    for (let i = 0; i < itens.length; i += colunas)
        linhas.push(itens.slice(i, i + colunas));
    return linhas;
}

const PREVIA_IDEAL = 220;
const PREVIA_MINIMA = 120;
const JANELA_IDEAL = 280;
const JANELA_MINIMA = 80;

// Colunas e largura das miniaturas do Alt+Tab: as maiores com que todas cabem.
export function gradeDeJanelas(janelas, larguraLivre, alturaLivre, {borda, titulo, espaco}) {
    let grade;
    for (let largura = JANELA_IDEAL; largura >= JANELA_MINIMA; largura -= 10) {
        const cabem = Math.max(1, Math.floor((larguraLivre + espaco) / (largura + borda + espaco)));
        const linhas = Math.max(1, Math.ceil(janelas / cabem));
        // Linhas equilibradas: 5 janelas em duas linhas ficam 3 e 2.
        grade = {colunas: Math.max(1, Math.ceil(janelas / linhas)), largura};
        if (linhas * (largura * 0.625 + titulo + borda + espaco) <= alturaLivre)
            break;
    }
    return grade;
}

// Depois de ligar, só solta com folga, para não ficar indo e voltando.
const FOLGA_DA_BATERIA = 5;

export function passoDaBateria({nivel, descarregando, limite, ligada}) {
    if (ligada)
        return !descarregando || nivel > limite + FOLGA_DA_BATERIA ? 'soltar' : null;
    return descarregando && nivel <= limite ? 'ligar' : null;
}

// <github>
const DIA = 24 * 60 * 60;

// Segundos até procurar versão nova: um dia depois da última vez, mas nunca
// logo ao entrar na sessão. Se falhou, tenta de novo em uma hora.
export function esperaDaProcura(agora, ultima, falhou) {
    if (falhou)
        return 60 * 60;
    // Uma data no futuro é de um relógio que estava errado.
    return Math.max(90, ultima > agora ? 0 : ultima + DIA - agora);
}
// </github>

// Quantas prévias cabem lado a lado, e com que largura de imagem.
export function previasQueCabem(janelas, larguraLivre, borda) {
    const maximo = Math.max(1, Math.floor(larguraLivre / (PREVIA_MINIMA + borda)));
    const quantidade = Math.min(janelas, maximo);
    const largura = Math.min(PREVIA_IDEAL, Math.floor(larguraLivre / quantidade) - borda);
    return {quantidade, largura};
}

// Encaixa a moldura da janela na área, centralizada e sem ampliar. O clone
// inclui a sombra em volta, que fica fora do recorte.
export function miniatura(moldura, total, largura, altura) {
    const escala = Math.min(1, largura / moldura.width, altura / moldura.height);
    const l = Math.round(moldura.width * escala);
    const a = Math.round(moldura.height * escala);
    return {
        x: Math.round((largura - l) / 2),
        y: Math.round((altura - a) / 2),
        largura: l,
        altura: a,
        cloneX: (total.x - moldura.x) * escala,
        cloneY: (total.y - moldura.y) * escala,
        cloneLargura: total.width * escala,
        cloneAltura: total.height * escala,
    };
}

export function haQuanto(segundos) {
    const minutos = Math.floor(segundos / 60);
    if (minutos < 1)
        return tr('agora');
    if (minutos < 60)
        return tr('há {} min', minutos);
    const horas = Math.floor(minutos / 60);
    if (horas < 24)
        return tr('há {} h', horas);
    const dias = Math.floor(horas / 24);
    return dias === 1 ? tr('há 1 dia') : tr('há {} dias', dias);
}

// O item novo vai para o topo; um igual sai de onde estava. Imagens têm um
// limite próprio, porque ocupam mais memória.
export function comNovoItem(itens, novo, maximo, maximoImagens) {
    let imagens = 0;
    return [novo, ...itens.filter(i => i.tipo !== novo.tipo || i.chave !== novo.chave)]
        .filter(i => i.tipo !== 'imagem' || ++imagens <= maximoImagens)
        .slice(0, maximo);
}

export function resumoDoTexto(texto) {
    return texto.slice(0, 400).trim().replace(/\s+/g, ' ').slice(0, 200);
}

// Pastas ocultas e dependências de projetos só atrapalham na busca.
export function arquivosQueInteressam(uris, maximo) {
    return uris.filter(uri => uri.startsWith('file://') && !/\/(\.|node_modules\/)/.test(uri.slice(7)))
        .slice(0, maximo);
}

const semAcentos = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Cada palavra digitada precisa ser o começo de alguma palavra do emoji. Vêm
// antes os que têm a busca no nome, e não só nas palavras relacionadas.
export function buscarEmojis(emojis, texto, maximo) {
    const palavras = semAcentos(texto).split(/\s+/).filter(p => p);
    if (!palavras.length)
        return [];
    const casa = alvo => palavras.every(p => ` ${alvo}`.includes(` ${p}`));
    const achados = emojis.filter(([, , termos]) => casa(termos));
    const noNome = new Set(achados.filter(([, nome]) => casa(semAcentos(nome))));
    return [...noNome, ...achados.filter(e => !noNome.has(e))].slice(0, maximo);
}

export function comRecente(recentes, novo, maximo) {
    return [novo, ...recentes.filter(r => r !== novo)].slice(0, maximo);
}

// Lança um erro se o arquivo não for legível; itens desconhecidos são ignorados.
export function lerFixados(json) {
    return JSON.parse(json)
        .filter(i => typeof i?.texto === 'string' &&
            (i.tipo === 'texto' || i.tipo === 'arquivo' && typeof i.chave === 'string'))
        .map(({tipo, texto, chave}) => ({tipo, texto, chave: tipo === 'texto' ? texto : chave}));
}

export function minutosRestantes(segundos) {
    return Math.max(1, Math.ceil(segundos / 60));
}

export function textoDoContador(quantidade) {
    if (!Number.isFinite(quantidade) || quantidade <= 0)
        return '';
    return quantidade > 99 ? '99+' : String(Math.floor(quantidade));
}

const METADES = [
    {parte: [0, 0, 1 / 2, 1], nome: tr('Metade esquerda'), emPe: tr('Metade de cima')},
    {parte: [1 / 2, 0, 1 / 2, 1], nome: tr('Metade direita'), emPe: tr('Metade de baixo')},
];
const MAIOR_ANTES = [
    {parte: [0, 0, 2 / 3, 1], nome: tr('Dois terços à esquerda'), emPe: tr('Dois terços em cima')},
    {parte: [2 / 3, 0, 1 / 3, 1], nome: tr('Um terço à direita'), emPe: tr('Um terço embaixo')},
];
const MAIOR_DEPOIS = [
    {parte: [0, 0, 1 / 3, 1], nome: tr('Um terço à esquerda'), emPe: tr('Um terço em cima')},
    {parte: [1 / 3, 0, 2 / 3, 1], nome: tr('Dois terços à direita'), emPe: tr('Dois terços embaixo')},
];
const CANTOS = [
    {parte: [0, 0, 1 / 2, 1 / 2], nome: tr('Canto superior esquerdo')},
    {parte: [1 / 2, 0, 1 / 2, 1 / 2], nome: tr('Canto superior direito')},
    {parte: [0, 1 / 2, 1 / 2, 1 / 2], nome: tr('Canto inferior esquerdo')},
    {parte: [1 / 2, 1 / 2, 1 / 2, 1 / 2], nome: tr('Canto inferior direito')},
];

// Os formatos de encaixe, em frações [x, y, largura, altura] da área livre. Num
// monitor em pé, as divisões são uma sobre a outra.
export function formatos(emPe) {
    const virar = ({parte: [x, y, l, a], emPe: nome}) => ({parte: [y, x, a, l], nome});
    const divisoes = [METADES, MAIOR_ANTES, MAIOR_DEPOIS];
    return [...emPe ? divisoes.map(f => f.map(virar)) : divisoes, CANTOS];
}

// Arredonda as bordas, e não os tamanhos, para as partes vizinhas encostarem.
export function retanguloDaCelula([x, y, largura, altura], area) {
    const borda = (inicio, total, fracao) => inicio + Math.round(total * fracao);
    const x1 = borda(area.x, area.width, x);
    const y1 = borda(area.y, area.height, y);
    return {
        x: x1, y: y1,
        width: borda(area.x, area.width, x + largura) - x1,
        height: borda(area.y, area.height, y + altura) - y1,
    };
}

const areaComum = (a, b) =>
    Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
    Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

// `janelas` vem da mais alta para a mais baixa. A primeira que cobre um pedaço
// razoável da parte decide: se ela está encaixada ali, a parte está ocupada.
export function celulaLivre(celula, janelas) {
    const tamanho = r => r.width * r.height;
    const janela = janelas.find(j => areaComum(j, celula) > tamanho(celula) * 0.1);
    if (!janela)
        return true;
    return areaComum(janela, celula) < Math.max(tamanho(janela), tamanho(celula)) * 0.85;
}

// `espera` é a parte do tempo em que todos os programas ficaram parados
// esperando memória nos últimos 10 s, em porcentagem.
export function lerMemoria(meminfo, pressao) {
    const campo = nome => Number(meminfo.match(new RegExp(`^${nome}:\\s+(\\d+)`, 'm'))?.[1] ?? 0) * 1024;
    return {
        total: campo('MemTotal'),
        livre: campo('MemAvailable'),
        trocaTotal: campo('SwapTotal'),
        trocaLivre: campo('SwapFree'),
        espera: Number(pressao.match(/^full avg10=([\d.]+)/m)?.[1] ?? 0),
    };
}

// Tempo total e parado do processador, da primeira linha de /proc/stat. Os
// campos de máquinas virtuais já estão somados nos dois primeiros.
export function lerCpu(stat) {
    const campos = stat.match(/^cpu +(.+)$/m)?.[1].split(' ').slice(0, 8).map(Number) ?? [];
    return {total: campos.reduce((a, b) => a + b, 0), parado: (campos[3] ?? 0) + (campos[4] ?? 0)};
}

// De 0 a 1, entre duas leituras; null enquanto não dá para saber.
export function usoDaCpu(antes, agora) {
    const total = agora.total - (antes?.total ?? agora.total);
    return total > 0 ? Math.max(0, Math.min(1, 1 - (agora.parado - antes.parado) / total)) : null;
}

export function apertoDeMemoria({total, livre, trocaTotal, trocaLivre, espera}) {
    const folga = livre / total;
    if (folga < 0.08 || folga < 0.15 && espera >= 10)
        return 'ram';
    // Com o swap no fim, o sistema começa a encerrar programas por conta própria.
    if (trocaTotal > 0 && trocaLivre / trocaTotal < 0.1 && folga < 0.2)
        return 'troca';
    return null;
}

const LEITURAS_SEGUIDAS = 2;
const ENTRE_AVISOS = 600;

// Decide o que fazer a cada leitura. Um pico rápido não conta, e o aviso não
// se repete antes de 10 minutos.
export function passoDoAviso({seguidas = 0, ultimo = null, ativo = false}, {aperto, folgado, agora}) {
    if (!aperto) {
        return ativo && folgado
            ? {ultimo, ativo: false, acao: 'retirar'}
            : {ultimo, ativo};
    }
    seguidas++;
    if (seguidas < LEITURAS_SEGUIDAS || ultimo !== null && agora - ultimo < ENTRE_AVISOS)
        return {seguidas, ultimo, ativo};
    return {seguidas, ultimo: agora, ativo: true, acao: 'avisar'};
}

// O systemd separa cada app numa unidade. Devolve a do processo, a partir de
// /proc/PID/cgroup, ou null se ele não for de um app.
export function unidadeDoProcesso(cgroup) {
    const [primeira, segunda] = cgroup.match(/\/app\.slice\/(\S+)/)?.[1].split('/') ?? [];
    if (!primeira)
        return null;
    // Estas agrupam apps diferentes, abertos pelo D-Bus.
    return primeira.startsWith('app-dbus') && segunda ? `${primeira}/${segunda}` : primeira;
}

// Um app pode ocupar várias unidades, com o mesmo número no fim do nome.
export const chaveDaUnidade = nome => nome.match(/-(\d+)\.scope$/)?.[1] ?? nome;

export function somarPorApp(unidades) {
    const soma = new Map();
    for (const {nome, ram, troca} of unidades) {
        const chave = chaveDaUnidade(nome);
        const antes = soma.get(chave) ?? {ram: 0, troca: 0};
        soma.set(chave, {ram: antes.ram + ram, troca: antes.troca + troca});
    }
    return soma;
}

export function tamanhoLegivel(bytes) {
    const mega = bytes / 1024 ** 2;
    return mega < 1000 ? `${Math.round(mega)} MB` : `${(mega / 1024).toFixed(1).replace('.', emPortugues ? ',' : '.')} GB`;
}

// ---- Continuar de onde parou ----

const FRACAO = v => Number.isFinite(v) && v >= -1 && v <= 2;

// O arquivo pode estar cortado ou ter sido mexido: o que não faz sentido sai.
export function lerSessao(texto) {
    let dados;
    try {
        dados = JSON.parse(texto);
    } catch {
        return [];
    }
    if (!Array.isArray(dados?.janelas))
        return [];
    return dados.janelas.filter(j => typeof j?.app === 'string' && j.app &&
        [j.mesa, j.monitor].every(n => Number.isInteger(n) && n >= 0) &&
        [j.x, j.y, j.largura, j.altura].every(FRACAO) && j.largura > 0 && j.altura > 0);
}

// Em frações da área livre, a posição vale também se a tela mudar.
export const emFracao = (r, area) => ({
    x: (r.x - area.x) / area.width, y: (r.y - area.y) / area.height,
    largura: r.width / area.width, altura: r.height / area.height,
});

export function deFracao(f, area) {
    const width = Math.min(area.width, Math.round(f.largura * area.width));
    const height = Math.min(area.height, Math.round(f.altura * area.height));
    const caber = (v, inicio, sobra) => Math.max(inicio, Math.min(inicio + sobra, v));
    return {
        x: caber(area.x + Math.round(f.x * area.width), area.x, area.width - width),
        y: caber(area.y + Math.round(f.y * area.height), area.y, area.height - height),
        width, height,
    };
}

// Um app por vez, das primeiras mesas para as últimas, sem os já abertos.
export const appsParaReabrir = (janelas, abertos) =>
    [...new Set([...janelas].sort((a, b) => a.mesa - b.mesa).map(j => j.app))]
        .filter(app => !abertos.includes(app));

// Tira da lista, e devolve, o lugar da próxima janela do app.
export function tomarVaga(vagas, app) {
    const i = vagas.findIndex(v => v.app === app);
    return i < 0 ? null : vagas.splice(i, 1)[0];
}

export function listaDeNomes(nomes, maximo = 3) {
    const sobra = nomes.length - maximo;
    if (sobra > 0)
        return tr('{} e mais {}', nomes.slice(0, maximo).join(', '), sobra);
    return nomes.length > 1 ? tr('{} e {}', nomes.slice(0, -1).join(', '), nomes.at(-1)) : nomes[0] ?? '';
}

// ---- Mesas ----

export const nomeDaMesa = (nomes, i) => nomes[i]?.trim() || tr('Mesa {}', i + 1);

export function mudarNomeDaMesa(nomes, quantas, i, novo) {
    const todos = Array.from({length: quantas}, (_v, n) => nomeDaMesa(nomes, n));
    todos[i] = novo.trim().slice(0, 40) || todos[i];
    return todos;
}

export function nomeDeMesaNova(nomes) {
    let n = nomes.length + 1;
    while (nomes.includes(tr('Mesa {}', n)))
        n++;
    return tr('Mesa {}', n);
}

// As mesas salvas, sem o que estiver estragado.
export function lerMesasSalvas(texto) {
    let dados;
    try {
        dados = JSON.parse(texto);
    } catch {
        return [];
    }
    if (!Array.isArray(dados))
        return [];
    return dados.filter(m => typeof m?.nome === 'string' && m.nome)
        .map(m => ({nome: m.nome, janelas: lerSessao(JSON.stringify({janelas: m.janelas}))}))
        .filter(m => m.janelas.length);
}

// Salvar de novo com o mesmo nome atualiza; a mais antiga sai quando passa do limite.
export const comMesaSalva = (salvas, nova, maximo) =>
    [...salvas.filter(m => m.nome !== nova.nome), nova].slice(-maximo);

// ---- Programas parados ----

// Ocioso, um programa que espera pedidos gasta uns 2% de um núcleo; trabalhando, passa de 100%.
const TRABALHANDO = 0.05;

export function segundosDeCpu(texto) {
    const usado = /^usage_usec (\d+)/m.exec(texto)?.[1];
    return usado === undefined ? null : Number(usado) / 1e6;
}

export function passoDaOciosidade(antes, {cpu, agora, limite, intervalo}) {
    // Sem medida anterior, ou o serviço foi reiniciado.
    if (!antes || cpu < antes.cpu)
        return {cpu, agora, desde: agora, avisado: false, trabalhou: true, agir: false};
    const decorrido = agora - antes.agora;
    if (decorrido <= 0)
        return {...antes, trabalhou: false, agir: false};
    const trabalhou = (cpu - antes.cpu) / decorrido >= TRABALHANDO;
    const desde = trabalhou ? agora : antes.desde;
    const avisado = !trabalhou && antes.avisado;
    // Depois de uma pausa longa, como a tela bloqueada, a média esconderia um
    // trabalho que acabou de começar: espera a próxima medida.
    const recente = decorrido <= intervalo * 2;
    return {cpu, agora, desde, avisado, trabalhou, agir: recente && !avisado && agora - desde >= limite};
}

// ---- Configurações rápidas ----

export function tempoLegivel(segundos) {
    const minutos = Math.ceil(segundos / 60);
    const horas = Math.floor(minutos / 60);
    const resto = minutos % 60;
    if (!horas)
        return `${minutos} min`;
    return resto ? `${horas} h ${resto} min` : `${horas} h`;
}

export function horaLegivel(hora) {
    const minutos = Math.round(hora * 60) % 1440;
    const resto = minutos % 60;
    if (!emPortugues)
        return new Date(2000, 0, 1, 0, minutos).toLocaleTimeString(LOCAL, {hour: 'numeric', minute: '2-digit'});
    return `${Math.floor(minutos / 60)}h${resto ? String(resto).padStart(2, '0') : ''}`;
}

// Um horário que pode passar da meia-noite, como das 20h às 6h.
export const dentroDoHorario = (hora, de, ate) =>
    de < ate ? hora >= de && hora < ate : hora >= de || hora < ate;

// A mesma faixa das Configurações do GNOME, em Kelvin: menos é mais quente.
const FRACA = 4700;
const FORTE = 1700;
export const temperaturaDaLuz = v => Math.round(FRACA + (FORTE - FRACA) * Math.max(0, Math.min(1, v)));
export const intensidadeDaLuz = t => Math.max(0, Math.min(1, (FRACA - t) / (FRACA - FORTE)));

// ---- Web ----

const PESQUISAS = {
    google: ['Google', 'https://www.google.com/search?q='],
    duckduckgo: ['DuckDuckGo', 'https://duckduckgo.com/?q='],
    bing: ['Bing', 'https://www.bing.com/search?q='],
};

export function pesquisaNaWeb(motor, texto) {
    if (!PESQUISAS[motor])
        return null;
    const [nome, inicio] = PESQUISAS[motor];
    return {nome, uri: inicio + encodeURIComponent(texto.toWellFormed())};
}

// Só finais comuns: "foto.png" e "main.rs" são arquivos, não sites.
const FINAIS = 'com|org|net|br|gov|edu|io|dev|app|ai|me|info|tv|pt|uk|us|co|wiki|online|site|shop|store|blog';
const SITE = new RegExp(`^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\\.)+(?:${FINAIS})(?::\\d+)?(?:[/?#]\\S*)?$`, 'i');

export function enderecoDeSite(texto) {
    if (/^https?:\/\/[^\s/]+\S*$/i.test(texto))
        return texto;
    if (/^localhost(:\d+)?(\/\S*)?$/i.test(texto))
        return `http://${texto}`;
    return SITE.test(texto) ? `https://${texto}` : null;
}

// ---- Calendário ----

const meiaNoite = (d, dias = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + dias);

// Os de hoje o GNOME já mostra: ficam os que começam de amanhã em diante.
export function proximosEventos(eventos, agora, dias, maximo) {
    const inicio = meiaNoite(agora, 1);
    const fim = meiaNoite(agora, dias + 1);
    return eventos.filter(e => e.date >= inicio && e.date < fim)
        .sort((a, b) => a.date - b.date).slice(0, maximo);
}

export function quandoComeca({date, end}, agora) {
    const amanha = meiaNoite(agora, 1).getTime() === meiaNoite(date).getTime();
    const dia = amanha ? tr('Amanhã') : date.toLocaleDateString(LOCAL, {weekday: 'long', day: 'numeric'});
    const nome = dia[0].toUpperCase() + dia.slice(1);
    const oDiaTodo = date.getTime() === meiaNoite(date).getTime() && end - date >= 23 * 3600 * 1000;
    return oDiaTodo ? tr('{}, o dia todo', nome)
        : `${nome}, ${date.toLocaleTimeString(LOCAL, {hour: emPortugues ? '2-digit' : 'numeric', minute: '2-digit'})}`;
}

// '14:30', '14h', '9' ou '2:30 pm'. Se já passou, é amanhã.
export function lerHorario(texto, agora) {
    const partes = /^(\d{1,2})(?:\s*[h:]\s*(\d{2})?)?\s*([ap]m)?$/i.exec(texto.trim());
    if (!partes)
        return null;
    let hora = Number(partes[1]);
    const minuto = Number(partes[2] ?? 0);
    const metade = partes[3]?.toLowerCase();
    if (metade && (hora < 1 || hora > 12))
        return null;
    if (metade)
        hora = hora % 12 + (metade === 'pm' ? 12 : 0);
    if (hora > 23 || minuto > 59)
        return null;
    const em = dias => new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + dias, hora, minuto);
    return em(0) > agora ? em(0) : em(1);
}

export function quandoLembra(quando, agora) {
    const hora = quando.toLocaleTimeString(LOCAL, {hour: emPortugues ? '2-digit' : 'numeric', minute: '2-digit'});
    const dias = Math.round((meiaNoite(quando) - meiaNoite(agora)) / 86400000);
    const dia = {0: tr('Hoje'), 1: tr('Amanhã'), '-1': tr('Ontem')}[dias] ??
        quando.toLocaleDateString(LOCAL, {day: 'numeric', month: 'short'});
    return `${dia}, ${hora}`;
}

const semAcento = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Cada palavra buscada precisa começar uma palavra do texto.
export function combina(texto, busca) {
    const palavras = semAcento(texto).split(/[^\p{L}\p{N}]+/u);
    const buscadas = semAcento(busca).split(/\s+/).filter(b => b);
    return buscadas.length > 0 && buscadas.every(b => palavras.some(p => p.startsWith(b)));
}

// ---- Atalhos ----

const TECLAS = {
    Primary: 'Ctrl', Control: 'Ctrl', Ctrl: 'Ctrl', Left: '←', Right: '→', Up: '↑', Down: '↓',
    space: tr('Espaço'), slash: '/', Escape: 'Esc', Return: 'Enter', Print: 'Print Screen', Page_Up: 'Page Up',
    Page_Down: 'Page Down', Above_Tab: tr('Tecla acima do Tab'), equal: '=', minus: '-', plus: '+', comma: ',',
    period: '.', BackSpace: 'Backspace',
};
const ORDEM = ['Super', 'Ctrl', 'Alt', 'Shift'];

// '<Super><Shift>t' vira ['Super', 'Shift', 'T'].
export function teclasDoAtalho(atalho) {
    const nome = t => TECLAS[t] ?? (t.length === 1 ? t.toUpperCase() : t);
    const modificadores = [...atalho.matchAll(/<([^>]+)>/g)].map(m => nome(m[1]))
        .sort((a, b) => ORDEM.indexOf(a) - ORDEM.indexOf(b));
    const tecla = atalho.replace(/<[^>]+>/g, '');
    return tecla ? [...modificadores, nome(tecla)] : modificadores;
}

// As teclas de multimídia têm desenho próprio no teclado: fica a combinação.
export const atalhoPrincipal = atalhos => atalhos.find(a => a && !a.includes('XF86')) ?? null;

// ---- Texto da tela ----

export const arrumarTexto = texto => texto.replace(/\f/g, '').split('\n').map(l => l.trimEnd())
    .join('\n').replace(/\n{3,}/g, '\n\n').trim();

// Que texto se lê em toda a faixa de imagem atrás do painel: 'claro', 'escuro'
// ou nenhum dos dois, quando ela mistura partes claras e escuras.
export function textoNaFaixa(pixels, canais) {
    const linear = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    let menor = 1, maior = 0;
    for (let i = 0; i + 2 < pixels.length; i += canais) {
        const luz = 0.2126 * linear(pixels[i]) + 0.7152 * linear(pixels[i + 1]) + 0.0722 * linear(pixels[i + 2]);
        menor = Math.min(menor, luz);
        maior = Math.max(maior, luz);
    }
    if (menor > maior)
        return null;
    if (1.05 / (maior + 0.05) >= 4.5)
        return 'claro';
    return (menor + 0.05) / 0.06 >= 4.5 ? 'escuro' : null;
}

// Junta os blocos em linhas. O espaço que sobra ao lado de um bloco recebe o próximo que couber.
export function semBuracos(blocos, largura, colunas) {
    const linhas = [];
    for (const bloco of blocos) {
        const ocupa = largura(bloco);
        let linha = linhas.find(l => l.livre >= ocupa);
        if (!linha)
            linhas.push(linha = {livre: colunas, blocos: []});
        linha.livre -= ocupa;
        linha.blocos.push(bloco);
    }
    return linhas.map(l => l.blocos);
}
