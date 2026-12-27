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
