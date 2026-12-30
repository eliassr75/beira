S="$EXT._settings"; N="$EXT._barras.principal.launcher.painel"
js "$S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep .8
# O provedor simulado retorna um PDF local com uma miniatura no cache isolado.
python3 - <<'PYTHON'
import hashlib, os
from pathlib import Path
from PIL import Image, PngImagePlugin
pdf = Path(os.environ['XDG_DATA_HOME']) / 'Fictícia' / 'relatorio de vendas.pdf'
pdf.parent.mkdir()
imagem = Image.new('RGB', (96, 120), '#4381bb')
imagem.save(pdf)
cache = Path(os.environ['XDG_CACHE_HOME']) / 'thumbnails' / 'normal'
cache.mkdir(parents=True, exist_ok=True)
nome = hashlib.md5(pdf.as_uri().encode(), usedforsecurity=False).hexdigest()
dados = PngImagePlugin.PngInfo()
dados.add_text('Thumb::URI', pdf.as_uri())
dados.add_text('Thumb::MTime', str(int(pdf.stat().st_mtime)))
imagem.save(cache / (nome + '.png'), pnginfo=dados)
PYTHON
HOME="$XDG_DATA_HOME" gjs -m "$RAIZ/tests/arquivos-falso.js" >"$SAIDA/consultas.txt" 2>&1 & FALSO=$!
js 'global.vk=global.stage.context.get_backend().get_default_seat().create_virtual_device(imports.gi.Clutter.InputDeviceType.KEYBOARD_DEVICE); 1' >/dev/null
tecla(){ js "global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$1,1); global.vk.notify_keyval(global.get_current_time(),imports.gi.Clutter.KEY_$1,0)" >/dev/null; sleep .4; }
busca(){ js "$N._busca.set_text('$1')" >/dev/null; sleep "${2:-1.3}"; }
gsettings reset org.gnome.desktop.search-providers disabled
abre(){ js "$N.buscaRapida(); 1" >/dev/null; sleep .5; }
abre
afirma 'busca no alto da tela' "const y=$N.menu.actor.get_transformed_position()[1]; y>=100 && y<=140" true
busca '8*8' .2; tecla Return
afirma 'sem historico por padrao' "$N._historico.length" 0
js "$S.set_boolean('quick-search-history',true)" >/dev/null
abre; busca '2+3' .2; tecla Return
abre; foto historico
afirma 'busca recente' "$N._resultados[0].label_actor.text" '2+3'
tecla Return
afirma 'reabre consulta sem executar' "[$N.menu.isOpen,$N._busca.text].join()" true,2+3
busca relatorio 1.8; tecla Down; foto arquivo
afirma 'miniatura do cache e tamanho do PDF' "const a=$N._resultados[0].get_next_sibling(); a.get_first_child().gicon instanceof imports.gi.Gio.FileIcon && !!a.get_last_child().text" true
afirma 'arquivo com acoes ao focar' "$N._resultados[0].get_next_sibling().visible" true
js "$N._resultados[0].get_next_sibling().get_children().find(b=>b.label==='Copiar caminho').emit('clicked',1); 1" >/dev/null; sleep .6
js "imports.gi.St.Clipboard.get_default().get_text(1,(c,t)=>{global.caminho=t}); 1" >/dev/null; sleep .3
afirma 'copia caminho local' "global.caminho.endsWith('relatorio de vendas.pdf')" true
js "$S.reset('quick-search-history')" >/dev/null
afirma 'desligar limpa consultas' "$N._historico.length" 0
kill "$FALSO"
if grep -nE "$UUID|JS ERROR|CRITICAL" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
