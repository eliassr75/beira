import Clutter from 'gi://Clutter';
import Cogl from 'gi://Cogl';
import GdkPixbuf from 'gi://GdkPixbuf';
import Gio from 'gi://Gio';
import St from 'gi://St';

import {miniatura} from './logica.js';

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

// Um reflexo da janela que o compositor já mantém: não gera cópia da imagem.
export function reflexo(janela, largura) {
    const altura = Math.round(largura * 0.625);
    const m = miniatura(janela.get_frame_rect(), janela.get_buffer_rect(), largura, altura);
    const recorte = new Clutter.Actor({
        clip_to_allocation: true, x: m.x, y: m.y, width: m.largura, height: m.altura,
    });
    recorte.add_child(new Clutter.Clone({
        source: janela.get_compositor_private(),
        x: m.cloneX, y: m.cloneY, width: m.cloneLargura, height: m.cloneAltura,
    }));
    const area = new St.Widget({
        style_class: 'chromeos-previa-imagem', width: largura, height: altura,
    });
    area.add_child(recorte);
    return area;
}
