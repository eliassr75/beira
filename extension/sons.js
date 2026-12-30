import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

const TAXA = 22050;
const NOME = 'Beira';
// Notas em Hz, com o instante em que cada uma começa, em segundos.
const SONS = {
    'bell': [[660, 0]],
    'message-new-instant': [[880, 0], [1175, 0.09]],
    'complete': [[587, 0], [740, 0.1], [880, 0.2]],
    'dialog-warning': [[494, 0], [392, 0.14]],
    'dialog-error': [[330, 0], [262, 0.14]],
    'trash-empty': [[392, 0], [330, 0.07], [262, 0.14]],
    'device-added': [[523, 0], [784, 0.1]],
    'device-removed': [[784, 0], [523, 0.1]],
    'audio-volume-change': [[784, 0]],
    'screen-capture': [[1047, 0], [1319, 0.05]],
};

// Um WAV mono de 16 bits: cada nota é um seno com um harmônico e fim suave.
export function sintetizar(notas) {
    const total = Math.round((Math.max(...notas.map(([, t]) => t)) + 0.35) * TAXA);
    const dados = new DataView(new ArrayBuffer(44 + total * 2));
    const texto = (onde, t) => [...t].forEach((c, i) => dados.setUint8(onde + i, c.charCodeAt(0)));
    texto(0, 'RIFF');
    dados.setUint32(4, 36 + total * 2, true);
    texto(8, 'WAVEfmt ');
    dados.setUint32(16, 16, true);
    dados.setUint16(20, 1, true);
    dados.setUint16(22, 1, true);
    dados.setUint32(24, TAXA, true);
    dados.setUint32(28, TAXA * 2, true);
    dados.setUint16(32, 2, true);
    dados.setUint16(34, 16, true);
    texto(36, 'data');
    dados.setUint32(40, total * 2, true);
    for (let i = 0; i < total; i++) {
        let valor = 0;
        for (const [hz, inicio] of notas) {
            const t = i / TAXA - inicio;
            if (t < 0)
                continue;
            const forca = Math.min(1, t / 0.006) * Math.exp(-t * 14);
            valor += forca * (Math.sin(2 * Math.PI * hz * t) + 0.25 * Math.sin(4 * Math.PI * hz * t));
        }
        const fim = Math.min(1, (total - i) / 400);
        dados.setInt16(44 + i * 2, Math.max(-1, Math.min(1, valor * 0.32)) * fim * 32767, true);
    }
    return new Uint8Array(dados.buffer);
}

const pasta = () => GLib.build_filenamev([GLib.get_user_data_dir(), 'sounds', NOME]);
const sistema = () => new Gio.Settings({schema_id: 'org.gnome.desktop.sound'});

export const sonsLigados = () => sistema().get_string('theme-name') === NOME;

// Os sons são feitos aqui, na hora: nada é baixado nem copiado de outro sistema.
export function ligarSons(settings) {
    const som = sistema();
    const antes = som.get_string('theme-name');
    const onde = `${pasta()}/stereo`;
    GLib.mkdir_with_parents(onde, 0o755);
    for (const [nome, notas] of Object.entries(SONS))
        GLib.file_set_contents(`${onde}/${nome}.wav`, sintetizar(notas));
    const base = (antes === NOME ? settings.get_string('sound-before') : antes) || 'freedesktop';
    GLib.file_set_contents(`${pasta()}/index.theme`,
        `[Sound Theme]\nName=${NOME}\nInherits=${base}\nDirectories=stereo\n\n[stereo]\nOutputProfile=stereo\n`);
    if (antes !== NOME)
        settings.set_string('sound-before', antes);
    som.set_string('theme-name', NOME);
}

export function desligarSons(settings) {
    const som = sistema();
    const antes = settings.get_string('sound-before');
    if (som.get_string('theme-name') === NOME) {
        if (antes)
            som.set_string('theme-name', antes);
        else
            som.reset('theme-name');
    }
    settings.reset('sound-before');
    // Apaga só os arquivos que a Beira criou.
    for (const nome of Object.keys(SONS))
        GLib.unlink(`${pasta()}/stereo/${nome}.wav`);
    GLib.unlink(`${pasta()}/index.theme`);
    GLib.rmdir(`${pasta()}/stereo`);
    GLib.rmdir(pasta());
}
