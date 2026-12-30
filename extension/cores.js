// Contas de cor, sem dependência do Shell. Usam o espaço OKLCH, em que mudar o
// tom não muda o brilho percebido: o contraste do texto continua o mesmo.

const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const gama = v => v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;

function paraOklch(canais) {
    const [r, g, b] = canais.map(v => linear(v / 255));
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const eixoA = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
    const eixoB = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    return {
        brilho: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
        croma: Math.hypot(eixoA, eixoB),
        tom: (Math.atan2(eixoB, eixoA) * 180 / Math.PI + 360) % 360,
    };
}

function deOklch({brilho, croma, tom}) {
    const a = croma * Math.cos(tom * Math.PI / 180);
    const b = croma * Math.sin(tom * Math.PI / 180);
    const l = (brilho + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (brilho - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (brilho - 0.0894841775 * a - 1.2914855480 * b) ** 3;
    return [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
    ].map(v => Math.round(255 * gama(Math.max(0, Math.min(1, v)))));
}

const FATIA = 10;
const FATIAS = 360 / FATIA;
const CROMA_MINIMO = 0.012;

// O tom que mais aparece na imagem, em graus, ou null se ela quase não tem cor.
export function tomDosPixels(pixels, canais) {
    const quantidade = Math.floor(pixels.length / canais);
    const x = new Array(FATIAS).fill(0);
    const y = new Array(FATIAS).fill(0);
    const peso = new Array(FATIAS).fill(0);
    let total = 0;
    for (let i = 0; i < quantidade * canais; i += canais) {
        const {croma, tom} = paraOklch([pixels[i], pixels[i + 1], pixels[i + 2]]);
        const fatia = Math.floor(tom / FATIA) % FATIAS;
        // Cores vivas contam mais que as apagadas.
        x[fatia] += croma * Math.cos(tom * Math.PI / 180);
        y[fatia] += croma * Math.sin(tom * Math.PI / 180);
        peso[fatia] += croma;
        total += croma;
    }
    if (!quantidade || total / quantidade < CROMA_MINIMO)
        return null;
    // Junta cada fatia com as vizinhas, para um tom na divisa não se dividir.
    const somar = (lista, i) => [-1, 0, 1].reduce((t, d) => t + lista[(i + d + FATIAS) % FATIAS], 0);
    const somas = peso.map((_p, i) => somar(peso, i));
    const maior = somas.indexOf(Math.max(...somas));
    return (Math.atan2(somar(y, maior), somar(x, maior)) * 180 / Math.PI + 360) % 360;
}

function tingirCanais(canais, tom) {
    const {brilho} = paraOklch(canais);
    // Superfícies escuras aguentam mais cor; nas claras e no texto, só um toque.
    const croma = brilho < 0.5 ? 0.03 : 0.013;
    return deOklch({brilho, croma, tom});
}

const canaisDoHex = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const paraHex = canais => `#${canais.map(v => v.toString(16).padStart(2, '0')).join('')}`;

export const tingir = (hex, tom) => paraHex(tingirCanais(canaisDoHex(hex), tom));

const DE_COR = /^(color|caret-color|-barlevel(-active)?-background-color|-barlevel-overdrive-color|-barra-cor|box-shadow|background(-color|-gradient-(start|end|direction))?|border(-(left|right|top|bottom))?(-color)?)$/;

const ehCinza = canais => new Set(canais).size > 1 && paraOklch(canais).croma < 0.04;

// Troca o tom dos cinzas de um texto CSS.
export const tingirCinzas = (css, tom) => css
    .replace(/#[0-9a-f]{6}\b/gi, hex => {
        const canais = canaisDoHex(hex);
        return ehCinza(canais) ? paraHex(tingirCanais(canais, tom)) : hex;
    })
    .replace(/rgba\((\d+),\s*(\d+),\s*(\d+),/g, (original, ...grupos) => {
        const canais = grupos.slice(0, 3).map(Number);
        return ehCinza(canais) ? `rgba(${tingirCanais(canais, tom).join(', ')},` : original;
    });

// Uma folha só com as cores da original, com o tom dos cinzas trocado. Preto,
// branco e cores vivas ficam como estão.
export function tingirCss(css, tom) {
    // As regras que não mudam também vão, senão as tingidas, que valem mais,
    // esconderiam estados como o de foco.
    return [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^}]*)\}/g)]
        .flatMap(([, seletores, corpo]) => {
            const cores = corpo.split(';').map(d => d.trim())
                .filter(d => DE_COR.test(d.split(':')[0].trim()));
            if (!cores.length)
                return [];
            // #uiGroup contém toda a interface: na frente, faz a regra valer
            // mais que a original.
            // As classes do papel de parede e do tema macOS ficam no próprio #uiGroup.
            const alvo = seletores.split(',').map(s => s.trim())
                .map(s => /^\.beira-((fundo|topo)-(claro|escuro)|mac) /.test(s) ? `#uiGroup${s}` : `#uiGroup ${s}`).join(', ');
            return [`${alvo} { ${cores.map(c => tingirCinzas(c, tom)).join('; ')}; }`];
        }).join('\n');
}

// Os cinzas que vêm do tema do GNOME, para combinarem com os da barra.
const DO_GNOME = {
    dark: {normal: '#44454b', mouse: '#4d4e55', clique: '#585961', seta: '#53545b', setaMouse: '#5d5e66',
        dia: '#37383d', diaMouse: '#4a4c54'},
    light: {normal: '#dfe3ec', mouse: '#d5d9e3', clique: '#c9cedb', seta: '#d3d8e3', setaMouse: '#c9cedb',
        dia: '#f7f9ff', diaMouse: '#e9edf6'},
};

export function cinzasDoGnome(variante) {
    const c = DO_GNOME[variante];
    const mais = variante === 'dark' ? 'st-lighten' : 'st-darken';
    const caixas = ['.quick-toggle', '.quick-settings-system-item .icon-button', '.quick-toggle-menu',
        '.message', '.events-button', '.world-clocks-button', '.weather-button', '.calendar',
        '.datemenu-today-button'];
    const seta = '.quick-toggle-has-menu .quick-toggle-menu-button';
    const regra = (seletores, cor) => `${seletores} { background-color: ${cor}; }`;
    const todas = estado => caixas.map(s => s + estado).join(', ');
    const dias = estado => ['.calendar-day-heading', '.calendar-day', '.calendar-month-header .calendar-month-label',
        '.calendar-month-header .pager-button'].map(s => `.calendar ${s}${estado}`).join(', ');
    const botoes = estado => ['.message .message-header .message-expand-button', '.message .message-header .message-close-button',
        '.message-notification-group .message-collapse-button', '.notification-button', '.message-list-controls .button']
        .map(s => s + estado).join(', ');
    return [
        regra(todas(''), c.normal),
        // O calendário é uma caixa, e não um botão: não reage ao mouse.
        regra(todas(':hover').replace('.calendar:hover, ', ''), c.mouse),
        regra(todas(':active').replace('.calendar:active, ', ''), c.clique),
        regra('.quick-toggle:checked', '-st-accent-color'),
        regra('.quick-toggle:checked:hover', `${mais}(-st-accent-color, 4%)`),
        regra('.quick-toggle:checked:active', `${mais}(-st-accent-color, 9%)`),
        regra(seta, c.seta),
        regra(`${seta}:hover, ${seta}:active`, c.setaMouse),
        regra(`${seta}:checked`, 'st-mix(-st-accent-color, white, 85%)'),
        regra(`${seta}:checked:hover, ${seta}:checked:active`,
            `${mais}(st-mix(-st-accent-color, white, 85%), 4%)`),
        regra(dias(''), c.dia),
        regra(`${dias(':hover')}, ${dias(':selected')}`, c.diaMouse),
        regra('.calendar .calendar-day.calendar-today', '-st-accent-color'),
        regra('.calendar .calendar-day.calendar-today:hover', `${mais}(-st-accent-color, 4%)`),
        regra(botoes(''), c.seta),
        regra(botoes(':hover'), c.setaMouse),
        regra('.background-apps-quick-toggle, .background-apps-quick-toggle:hover', 'transparent'),
    ].join('\n');
}

// As cores de destaque como o Ubuntu as desenha, diferentes das do GNOME puro.
// As quase cinzas (slate e brown) ficam de fora.
const DESTAQUES = {
    blue: '#0073e5', teal: '#308280', green: '#4b8501', yellow: '#9f6c00',
    orange: '#d34615', red: '#da3450', pink: '#b34cb3', purple: '#7764d8',
};

export function destaqueDoTom(tom) {
    const distancia = hex => Math.abs((paraOklch(canaisDoHex(hex)).tom - tom + 540) % 360 - 180);
    return Object.keys(DESTAQUES).reduce((a, b) => distancia(DESTAQUES[b]) < distancia(DESTAQUES[a]) ? b : a);
}
