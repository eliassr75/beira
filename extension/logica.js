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
