// Lê o texto de uma imagem PNG: gjs -m leitor.js < imagem.png
// Roda fora da barra, para ela não parar enquanto a imagem é preparada.
import GdkPixbuf from 'gi://GdkPixbuf';
import Gio from 'gi://Gio';
import GioUnix from 'gi://GioUnix';
import GLib from 'gi://GLib';
import System from 'system';

const IDIOMAS = ['por', 'eng'];
// Letras de tela são pequenas para o leitor; em imagens grandes, ampliar só atrasa.
const AMPLIAR = 2;
const MAXIMO_DE_PONTOS = 12000000;

const PIPE = Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE;

let imagem = GdkPixbuf.Pixbuf.new_from_stream(new GioUnix.InputStream({fd: 0}), null);
const {width, height} = imagem;
if (width * height * AMPLIAR ** 2 <= MAXIMO_DE_PONTOS)
    imagem = imagem.scale_simple(width * AMPLIAR, height * AMPLIAR, GdkPixbuf.InterpType.BILINEAR);
const [, png] = imagem.save_to_bufferv('png', [], []);

const [, instalados] = Gio.Subprocess.new(['tesseract', '--list-langs'], PIPE).communicate_utf8(null, null);
const idiomas = IDIOMAS.filter(i => instalados.split('\n').includes(i));
const leitor = Gio.Subprocess.new(
    ['tesseract', 'stdin', 'stdout', ...idiomas.length ? ['-l', idiomas.join('+')] : []],
    PIPE | Gio.SubprocessFlags.STDIN_PIPE);
const [, texto, erro] = leitor.communicate(new GLib.Bytes(png), null);
if (!leitor.get_successful()) {
    printerr(new TextDecoder().decode(erro.toArray()));
    System.exit(1);
}
print(new TextDecoder().decode(texto.toArray()));
