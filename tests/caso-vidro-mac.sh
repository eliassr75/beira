S="$EXT._settings"; D="$EXT._barras.principal.barra"; P="$D.fundo"
js "$S.set_string('shelf-layout','macos'); 1" >/dev/null; sleep 1
afirma 'lente e desfoque' "['beira-lente','beira-vidro'].every(n=>!!$P.get_effect(n))" true
foto lente
js "$P.get_effect('beira-lente').enabled=false; 1" >/dev/null; sleep .5; foto sem-lente
js "$S.set_boolean('dock-power-save',true)" >/dev/null; sleep .5; foto economia
afirma 'economia elimina ambos' "['beira-lente','beira-vidro'].every(n=>!$P.get_effect(n))" true
if grep -niE "$UUID|JS ERROR|CRITICAL|shader.*error|failed to compile" "$SAIDA/shell.log" |head -8|grep .; then FALHAS=$((FALHAS+1)); fi
if python3 - "$SAIDA" <<'PY'
from pathlib import Path
from PIL import Image, ImageChops
import sys
p = Path(sys.argv[1])
a, b = [Image.open(p / (n+'.png')).convert('RGB') for n in ('lente','sem-lente')]
d = ImageChops.difference(a,b)
assert max(v for _,v in d.crop((720,1008,1200,1018)).getextrema()) > 8
assert max(v for _,v in d.crop((920,1030,1000,1050)).getextrema()) <= 3
PY
then echo 'ok    borda alterada e centro preservado'; else echo 'FALHA pixels'; FALHAS=$((FALHAS+1)); fi
# Painel sobre papel liso: sem fundo e com o texto que se lê nele. Na dock, o contrário do tema pede mais cor.
js "$S.set_boolean('dock-power-save',false)" >/dev/null; $G org.gnome.desktop.background picture-options none
COR="(n=>{let c=n.get_theme_node(); return [Main.panel.get_theme_node().get_background_color().alpha,c.get_foreground_color().red>128?'claro':'escuro'].join()})(Main.panel.statusArea.dateMenu)"
for cor in ffffff:0,escuro 000000:0,claro 204a87:0,claro; do
    $G org.gnome.desktop.background primary-color "#${cor%%:*}"; sleep 1.1; foto "fundo-${cor%%:*}"
    afirma "painel sobre ${cor%%:*}" "$COR" "${cor#*:}"
    val "$P.get_theme_node().get_background_color().alpha" >"$SAIDA/${cor%%:*}"
done
echo "      dock: $(cat "$SAIDA/ffffff") sobre branco, $(cat "$SAIDA/000000") sobre preto"
if [ "$(cat "$SAIDA/ffffff")" != "$(cat "$SAIDA/000000")" ]; then echo 'ok    ajusta opacidade ao fundo'; else echo 'FALHA contraste'; FALHAS=$((FALHAS+1)); fi
janela org.cros.Um 1; sleep 2.2; js "global.get_window_actors().find(a=>a.meta_window.title==='org.cros.Um 0').meta_window.maximize(); 1" >/dev/null; sleep .9; foto maximizada
afirma 'com janela maximizada, o fundo volta' "Main.panel.get_theme_node().get_background_color().alpha" 255
js "Main.overview.show(); 1" >/dev/null; sleep .8; foto visao; js "Main.overview.hide(); 1" >/dev/null; sleep .6
$G org.gnome.desktop.a11y.interface high-contrast true; sleep 1; afirma 'alto contraste sem transparencia' "[Main.panel,$P].map(p=>p.get_theme_node().get_background_color().alpha).join()" 255,255
