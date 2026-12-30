import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

// A fonte e os ícones que combinam com cada tema da Beira.
export const DO_TEMA = {
    chromeos: {fonte: 'Google Sans Flex', icones: 'Tela-circle'},
    macos: {fonte: 'Inter', icones: 'WhiteSur'},
};
const CHAVES = {fonte: 'font-by-theme', icones: 'icons-by-theme'};

const sistema = () => new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
// Os nomes do Yaru para as cores de destaque do GNOME; o laranja é o próprio Yaru.
const YARU = {teal: 'prussiangreen', green: 'olive', pink: 'magenta', slate: 'sage', brown: 'wartybrown'};

const semVariante = tema => tema.replace(/-(dark|light)$/, '');

export const fonteEmUso = (desktop = sistema()) =>
    desktop.get_string('font-name').match(/^(.*?),?\s+[\d.]+$/)?.[1] ?? desktop.get_string('font-name');
export const iconesEmUso = (desktop = sistema()) => semVariante(desktop.get_string('icon-theme')).replace(/^Yaru-.*/, 'Yaru');

const pastasDeIcones = () => [`${GLib.get_user_data_dir()}/icons`, `${GLib.get_home_dir()}/.icons`,
    ...GLib.get_system_data_dirs().map(d => `${d}/icons`)];
const temTema = nome => pastasDeIcones().some(p => GLib.file_test(`${p}/${nome}/index.theme`, GLib.FileTest.EXISTS));

// Um nome por tema, sem as variantes clara e escura nem as cores do Yaru, que seguem a cor de destaque.
export function temasDeIcones() {
    const nomes = new Set();
    for (const pasta of pastasDeIcones()) {
        let itens;
        try {
            itens = Gio.File.new_for_path(pasta).enumerate_children('standard::name', Gio.FileQueryInfoFlags.NONE, null);
        } catch {
            // Nem todas existem.
            continue;
        }
        for (const info of itens) {
            const nome = semVariante(info.get_name());
            if (/^(hicolor|locolor|default|HighContrast|Yaru-.*)$/.test(nome))
                continue;
            // Temas só de cursor também têm index.theme, mas não têm pastas de ícones.
            const arquivo = new GLib.KeyFile();
            try {
                arquivo.load_from_file(`${pasta}/${info.get_name()}/index.theme`, GLib.KeyFileFlags.NONE);
                if (arquivo.get_string('Icon Theme', 'Directories'))
                    nomes.add(nome);
            } catch {
                // Pasta comum ou tema de cursor.
            }
        }
    }
    return [...nomes].sort((a, b) => a.localeCompare(b));
}

function usarFonte(nome) {
    const desktop = sistema();
    const tamanho = desktop.get_string('font-name').match(/[\d.]+$/)?.[0] ?? '11';
    if (nome !== fonteEmUso(desktop))
        desktop.set_string('font-name', `${nome} ${tamanho}`);
}

function usarIcones(nome, settings) {
    const desktop = sistema();
    const destaque = desktop.get_string('accent-color');
    const nomes = nome === 'Yaru' ? [`Yaru-${YARU[destaque] ?? destaque}`, nome] : [nome];
    const escuro = desktop.get_string('color-scheme') === 'prefer-dark';
    const tema = nomes.flatMap(n => escuro ? [`${n}-dark`, n] : [n, `${n}-light`]).find(temTema);
    if (!tema)
        return;
    // <github>
    // O Ubuntu já cuida das variantes do Yaru. Nos outros, a Beira mantém a escolha.
    if (nome !== 'Yaru' && temTema(`${nome}-dark`))
        settings.set_string('icon-theme', nome);
    else
        settings.reset('icon-theme');
    // </github>
    if (desktop.get_string('icon-theme') !== tema)
        desktop.set_string('icon-theme', tema);
}

const ler = (settings, chave) => settings.get_value(chave).deepUnpack();

// Guarda a escolha para o tema em uso e aplica. Na primeira, o outro tema fica com o que estava valendo.
export function escolher(settings, tipo, nome) {
    const chave = CHAVES[tipo];
    const mapa = ler(settings, chave);
    const antes = tipo === 'fonte' ? fonteEmUso() : iconesEmUso();
    const atual = settings.get_string('shelf-layout');
    for (const layout of Object.keys(DO_TEMA))
        mapa[layout] ??= antes;
    mapa[atual] = nome;
    settings.set_value(chave, new GLib.Variant('a{ss}', mapa));
    aplicar(settings, [tipo]);
}

export function aplicar(settings, tipos = Object.keys(CHAVES)) {
    const layout = settings.get_string('shelf-layout');
    for (const tipo of tipos) {
        const nome = ler(settings, CHAVES[tipo])[layout];
        if (!nome)
            continue;
        if (tipo === 'fonte')
            usarFonte(nome);
        else
            usarIcones(nome, settings);
    }
}

// Troca a fonte e os ícones junto com o tema da Beira, para quem escolheu um par para cada.
export class VisualDoTema {
    constructor(settings) {
        this._settings = settings;
    }

    enable() {
        this._settings.connectObject('changed::shelf-layout', () => aplicar(this._settings), this);
    }

    disable() {
        this._settings.disconnectObject(this);
    }
}
