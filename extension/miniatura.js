import Cogl from 'gi://Cogl';
import GdkPixbuf from 'gi://GdkPixbuf';
import Gio from 'gi://Gio';
import St from 'gi://St';

Gio._promisify(GdkPixbuf.Pixbuf, 'new_from_stream_at_scale_async', 'new_from_stream_finish');

// Desenha no ator a imagem do fluxo, reduzida e na proporção original. Só a
// versão reduzida fica na memória.
export async function desenhar(ator, fluxo, largura, altura, cancelavel) {
    const {scaleFactor} = St.ThemeContext.get_for_stage(global.stage);
    const reduzida = await GdkPixbuf.Pixbuf.new_from_stream_at_scale_async(fluxo,
        largura * scaleFactor, altura * scaleFactor, true, cancelavel);
    if (cancelavel.is_cancelled())
        return;
    const {width, height} = reduzida;
    const conteudo = St.ImageContent.new_with_preferred_size(width, height);
    conteudo.set_bytes(global.stage.context.get_backend().get_cogl_context(),
        reduzida.read_pixel_bytes(),
        reduzida.has_alpha ? Cogl.PixelFormat.RGBA_8888 : Cogl.PixelFormat.RGB_888,
        width, height, reduzida.rowstride);
    ator.set({content: conteudo, width, height});
}
