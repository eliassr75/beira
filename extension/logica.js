// Regras puras, sem dependência do Shell, para poderem ser testadas com gjs.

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
        return 'agora';
    if (minutos < 60)
        return `há ${minutos} min`;
    const horas = Math.floor(minutos / 60);
    if (horas < 24)
        return `há ${horas} h`;
    const dias = Math.floor(horas / 24);
    return dias === 1 ? 'há 1 dia' : `há ${dias} dias`;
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
    {parte: [0, 0, 1 / 2, 1], nome: 'Metade esquerda', emPe: 'Metade de cima'},
    {parte: [1 / 2, 0, 1 / 2, 1], nome: 'Metade direita', emPe: 'Metade de baixo'},
];
const MAIOR_ANTES = [
    {parte: [0, 0, 2 / 3, 1], nome: 'Dois terços à esquerda', emPe: 'Dois terços em cima'},
    {parte: [2 / 3, 0, 1 / 3, 1], nome: 'Um terço à direita', emPe: 'Um terço embaixo'},
];
const MAIOR_DEPOIS = [
    {parte: [0, 0, 1 / 3, 1], nome: 'Um terço à esquerda', emPe: 'Um terço em cima'},
    {parte: [1 / 3, 0, 2 / 3, 1], nome: 'Dois terços à direita', emPe: 'Dois terços embaixo'},
];
const CANTOS = [
    {parte: [0, 0, 1 / 2, 1 / 2], nome: 'Canto superior esquerdo'},
    {parte: [1 / 2, 0, 1 / 2, 1 / 2], nome: 'Canto superior direito'},
    {parte: [0, 1 / 2, 1 / 2, 1 / 2], nome: 'Canto inferior esquerdo'},
    {parte: [1 / 2, 1 / 2, 1 / 2, 1 / 2], nome: 'Canto inferior direito'},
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
    return mega < 1000 ? `${Math.round(mega)} MB` : `${(mega / 1024).toFixed(1).replace('.', ',')} GB`;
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
        return `${nomes.slice(0, maximo).join(', ')} e mais ${sobra}`;
    return nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes[0] ?? '';
}

// ---- Mesas ----

export const nomeDaMesa = (nomes, i) => nomes[i]?.trim() || `Mesa ${i + 1}`;

export function mudarNomeDaMesa(nomes, quantas, i, novo) {
    const todos = Array.from({length: quantas}, (_v, n) => nomeDaMesa(nomes, n));
    todos[i] = novo.trim().slice(0, 40) || todos[i];
    return todos;
}

export function nomeDeMesaNova(nomes) {
    let n = nomes.length + 1;
    while (nomes.includes(`Mesa ${n}`))
        n++;
    return `Mesa ${n}`;
}
