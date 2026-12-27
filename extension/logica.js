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
