// Contas e conversões digitadas na busca. Sem dependência do Shell e sem
// eval: o texto é lido por um analisador próprio.

import {emPortugues} from './textos.js';

const MAXIMO = 100;

// [símbolo ou null, fator, nomes]; com símbolo, o resultado usa o símbolo.
const GRANDEZAS = {
    comprimento: [
        ['mm', 0.001, 'mm'], ['cm', 0.01, 'cm'], ['m', 1, 'm'], ['km', 1000, 'km'],
        ['mi', 1609.344, 'mi'], ['pol', 0.0254, 'pol'], ['in', 0.0254, 'in'], [emPortugues ? 'pés' : 'ft', 0.3048, 'ft'], ['jd', 0.9144, 'jd yd'],
        [null, 0.001, 'milimetro milimetros millimeter millimeters millimetre millimetres'], [null, 0.01, 'centimetro centimetros centimeter centimeters centimetre centimetres'],
        [null, 1, 'metro metros meter meters metre metres'], [null, 1000, 'quilometro quilometros kilometer kilometers kilometre kilometres'],
        [null, 1609.344, 'milha milhas mile miles'], [null, 0.0254, 'polegada polegadas inch inches'],
        [null, 0.3048, 'pe pes foot feet'], [null, 0.9144, 'jarda jardas yard yards'],
    ],
    massa: [
        ['mg', 1e-6, 'mg'], ['g', 0.001, 'g'], ['kg', 1, 'kg'], ['t', 1000, 't'],
        ['lb', 0.45359237, 'lb lbs'], ['oz', 0.028349523125, 'oz'],
        [null, 0.001, 'grama gramas gram grams'], [null, 1, 'quilo quilos quilograma quilogramas kilo kilos kilogram kilograms'],
        [null, 1000, 'tonelada toneladas tonne tonnes'], [null, 0.45359237, 'libra libras pound pounds'],
        [null, 0.028349523125, 'onca oncas ounce ounces'],
    ],
    volume: [
        ['ml', 0.001, 'ml'], ['L', 1, 'l'], ['m³', 1000, 'm3 m³'],
        [null, 1, 'litro litros liter liters litre litres'], [null, 0.001, 'mililitro mililitros milliliter milliliters millilitre millilitres'],
        [null, 3.785411784, 'galao galoes gal gallon gallons'],
    ],
    area: [
        ['cm²', 1e-4, 'cm2 cm²'], ['m²', 1, 'm2 m²'], ['km²', 1e6, 'km2 km²'], ['ha', 1e4, 'ha'],
        [emPortugues ? 'pés²' : 'ft²', 0.09290304, 'ft2 ft²'], [null, 1e4, 'hectare hectares'],
        [null, 4046.8564224, 'acre acres'],
    ],
    tempo: [
        ['ms', 0.001, 'ms'], ['s', 1, 's'], ['min', 60, 'min'], ['h', 3600, 'h'],
        [null, 1, 'segundo segundos second seconds'], [null, 60, 'minuto minutos minute minutes'], [null, 3600, 'hora horas hour hours'],
        [null, 86400, 'dia dias day days'], [null, 604800, 'semana semanas week weeks'],
    ],
    velocidade: [
        ['m/s', 1, 'm/s'], ['km/h', 1 / 3.6, 'km/h kmh'], ['mph', 0.44704, 'mph'],
        [null, 1852 / 3600, 'no nos knot knots'],
    ],
    dados: [
        ['B', 1, 'b'], ['kB', 1e3, 'kb'], ['MB', 1e6, 'mb'], ['GB', 1e9, 'gb'], ['TB', 1e12, 'tb'],
        ['KiB', 1024, 'kib'], ['MiB', 1024 ** 2, 'mib'], ['GiB', 1024 ** 3, 'gib'], ['TiB', 1024 ** 4, 'tib'],
        [null, 1, 'byte bytes'],
    ],
};

// Temperatura não é só um fator: [para Kelvin, de Kelvin].
const TEMPERATURAS = {
    '°C': ['c celsius', v => v + 273.15, k => k - 273.15],
    '°F': ['f fahrenheit', v => (v + 459.67) * 5 / 9, k => k * 9 / 5 - 459.67],
    'K': ['k kelvin', v => v, k => k],
};

const UNIDADES = new Map();
for (const [grandeza, lista] of Object.entries(GRANDEZAS)) {
    for (const [simbolo, fator, nomes] of lista) {
        for (const nome of nomes.split(' '))
            UNIDADES.set(nome, {grandeza, simbolo, para: v => v * fator, de: v => v / fator});
    }
}
for (const [simbolo, [nomes, para, de]] of Object.entries(TEMPERATURAS)) {
    for (const nome of nomes.split(' '))
        UNIDADES.set(nome, {grandeza: 'temperatura', simbolo, para, de});
}

// Em inglês, a vírgula separa os milhares e o ponto, os decimais.
const trocarSinais = texto => texto.replace(/[.,]/g, c => c === ',' ? '.' : ',');

function numero(texto) {
    if (/^\d+$/.test(texto))
        return Number(texto);
    if (/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(texto))
        return Number(texto.replaceAll('.', '').replace(',', '.'));
    if (/^[1-9]\d{0,2}(,\d{3})+\.\d+$/.test(texto))
        return Number(texto.replaceAll(',', ''));
    if (/^\d+[.,]\d+$/.test(texto))
        return Number(texto.replace(',', '.'));
    throw new SyntaxError(texto);
}

class Analisador {
    constructor(texto, pt) {
        this._pt = pt;
        this._partes = texto.match(/\d[\d.,]*|[a-z]+|\S/g) ?? [];
        this._i = 0;
        this.operacoes = 0;
    }

    resolver() {
        const {valor} = this._soma();
        if (this._i < this._partes.length)
            throw new SyntaxError(this._partes[this._i]);
        return valor;
    }

    _aceita(...opcoes) {
        return opcoes.includes(this._partes[this._i]) ? this._partes[this._i++] : null;
    }

    _soma() {
        let a = this._produto();
        let sinal;
        while ((sinal = this._aceita('+', '-', '−'))) {
            const b = this._produto();
            // Como nas calculadoras de bolso: 200 + 10% soma 10% de 200.
            const parcela = b.porcento ? a.valor * b.valor : b.valor;
            a = {valor: sinal === '+' ? a.valor + parcela : a.valor - parcela};
            this.operacoes++;
        }
        return a;
    }

    _produto() {
        let a = this._sinal();
        let op;
        while ((op = this._aceita('*', 'x', '×', '/', '÷', ...a.porcento ? ['de', 'of'] : []))) {
            const b = this._sinal();
            a = {valor: '/÷'.includes(op) ? a.valor / b.valor : a.valor * b.valor};
            this.operacoes++;
        }
        return a;
    }

    _sinal() {
        if (!this._aceita('-', '−'))
            return this._potencia();
        const a = this._sinal();
        return {...a, valor: -a.valor};
    }

    _potencia() {
        const base = this._porcento();
        if (!this._aceita('^'))
            return base;
        this.operacoes++;
        return {valor: base.valor ** this._sinal().valor};
    }

    _porcento() {
        const valor = this._basico();
        return this._aceita('%') ? {valor: valor / 100, porcento: true} : {valor};
    }

    _basico() {
        if (this._aceita('(')) {
            const {valor} = this._soma();
            if (!this._aceita(')'))
                throw new SyntaxError('parêntese');
            return valor;
        }
        if (this._aceita('raiz', 'sqrt', '√')) {
            this.operacoes++;
            return Math.sqrt(this._basico());
        }
        const parte = this._partes[this._i++] ?? '';
        return numero(this._pt ? parte : trocarSinais(parte));
    }
}

function resolver(texto, pt) {
    const analisador = new Analisador(texto, pt);
    const valor = analisador.resolver();
    return {valor, operacoes: analisador.operacoes};
}

function resultado(valor, pt, unidade = '') {
    if (!Number.isFinite(valor))
        return null;
    const local = pt ? 'pt-BR' : 'en-US';
    const exato = Number(valor.toPrecision(12));
    const grande = Math.abs(exato) >= 1e15 || exato !== 0 && Math.abs(exato) < 1e-9;
    const simples = grande
        ? String(exato).replace('.', pt ? ',' : '.')
        : exato.toLocaleString(local, {maximumSignificantDigits: 12, useGrouping: false});
    const texto = grande ? simples : exato.toLocaleString(local, {maximumSignificantDigits: 12});
    return {texto: unidade ? `${texto} ${unidade}` : texto, copiar: simples};
}

const semAcento = nome => nome.normalize('NFD').replace(/[\u0300-\u036f°º]/g, '').trim();
const CONVERSAO = /^([\d\s.,+\-*/x×÷^()%]*[\d)])\s*([^\d\s].*?)\s+(?:em|para|pra|in|to)\s+(.+)$/;
const DATA = /^\d{1,2}\/\d{1,2}\/\d{2,4}$/;

// Devolve {texto, copiar}, ou null quando o texto não é uma conta.
export function calcular(entrada, pt = emPortugues) {
    const texto = entrada.trim().toLowerCase().replace(/^=/, '').trim();
    if (!texto || texto.length > MAXIMO || DATA.test(texto))
        return null;
    try {
        const conversao = CONVERSAO.exec(texto);
        if (conversao) {
            const de = UNIDADES.get(semAcento(conversao[2]));
            const para = UNIDADES.get(semAcento(conversao[3]));
            if (!de || de.grandeza !== para?.grandeza)
                return null;
            return resultado(para.de(de.para(resolver(conversao[1], pt).valor)), pt, para.simbolo ?? conversao[3]);
        }
        const {valor, operacoes} = resolver(texto, pt);
        return operacoes ? resultado(valor, pt) : null;
    } catch (e) {
        if (e instanceof SyntaxError)
            return null;
        throw e;
    }
}
