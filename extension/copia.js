import GLib from 'gi://GLib';

import {tr} from './textos.js';

const FORMATO = 1;
// O que é do momento ou deste computador: não vai para o arquivo nem muda ao restaurar.
const DAQUI = [
    'focus-until', 'focus-had-banners', 'desks-before', 'accent-before', 'preferences-at', 'welcome-shown',
    'profile-active', 'profile-before', 'tasks', 'dock-folders', 'launcher-order', 'sound-before',
    'font-by-theme', 'icons-by-theme',
    // <github>
    'icon-theme', 'update-checked', 'update-notified',
    // </github>
];

const chaves = settings => settings.settings_schema.list_keys().filter(c => !DAQUI.includes(c)).sort();

// As opções mudadas pela pessoa, num texto que dá para guardar num arquivo.
export function copiar(settings, versao) {
    const opcoes = {};
    for (const chave of chaves(settings)) {
        const valor = settings.get_user_value(chave);
        if (valor !== null)
            opcoes[chave] = valor.print(true);
    }
    return `${JSON.stringify({beira: FORMATO, versao, opcoes}, null, 2)}\n`;
}

// Confere o arquivo inteiro antes de mudar qualquer coisa.
export function lerCopia(texto, settings) {
    let dados;
    try {
        dados = JSON.parse(texto);
    } catch {
        dados = null;
    }
    const opcoes = dados?.opcoes;
    if (!Number.isInteger(dados?.beira) || typeof opcoes !== 'object' || opcoes === null || Array.isArray(opcoes))
        throw new Error(tr('este arquivo não é uma cópia da Beira'));
    if (dados.beira > FORMATO)
        throw new Error(tr('a cópia é de uma versão mais nova da Beira'));
    const valores = new Map();
    // Uma opção que esta versão não tem fica de fora.
    for (const chave of chaves(settings).filter(c => Object.hasOwn(opcoes, c))) {
        const regra = settings.settings_schema.get_key(chave);
        let valor = null;
        try {
            valor = GLib.Variant.parse(regra.get_value_type(), String(opcoes[chave]), null, null);
        } catch {
            // Cai no aviso abaixo.
        }
        if (!valor || !regra.range_check(valor))
            throw new Error(tr('a opção {} tem um valor inválido', chave));
        valores.set(chave, valor);
    }
    return valores;
}

// O que não está na cópia volta ao padrão, para ficar igual a quando ela foi feita.
export function restaurar(settings, valores) {
    for (const chave of chaves(settings)) {
        if (valores.has(chave))
            settings.set_value(chave, valores.get(chave));
        else
            settings.reset(chave);
    }
}
