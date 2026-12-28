C="$EXT._captura"; B="$C._caixa"; S="$EXT._settings"; F=$(mktemp -d)
imagem(){ python3 - "$1" <<'P'
import struct,sys,zlib
l,a=800,450
d=b''.join(b'\0'+bytes([60,120,200])*l for _ in range(a)); c=lambda t,b:struct.pack('>I',len(b))+t+b+struct.pack('>I',zlib.crc32(t+b))
open(sys.argv[1],'wb').write(b'\x89PNG\r\n\x1a\n'+c(b'IHDR',struct.pack('>IIBBBBB',l,a,8,2,0,0,0))+c(b'IDAT',zlib.compress(d))+c(b'IEND',b''))
P
}
imagem "$F/a.png"
ARQ="imports.gi.Gio.File.new_for_path('$F/a.png')"; tirar(){ js "Main.screenshotUI.emit('screenshot-taken',$ARQ); 1" >/dev/null; sleep .7; }
js "global.vp=global.stage.context.get_backend().get_default_seat().create_virtual_device(imports.gi.Clutter.InputDeviceType.POINTER_DEVICE); 1" >/dev/null
mouse(){ js "global.vp.notify_absolute_motion(global.get_current_time(),$1,$2-3); global.vp.notify_absolute_motion(global.get_current_time(),$1,$2)" >/dev/null; sleep .4; }
botao(){ js "global.vp.notify_button(global.get_current_time(),1,1)" >/dev/null; js "global.vp.notify_button(global.get_current_time(),1,0)" >/dev/null; sleep .6; }
centro(){ val "let a=$1; let [x,y]=a.get_transformed_position(); [Math.round(x+a.width/2),Math.round(y+a.height/2)].join(' ')"; }
acao(){ centro "$B.get_children()[2].get_children()[$1]"; }
mouse 900 300; tirar; foto captura
afirma 'aparece no canto, acima da barra' "let b=$B; [b.x,b.y+b.height+16===Main.layoutManager.panelBox.y].join()" 16,true
afirma 'imagem na proporcao' "let i=$B.get_children()[1].child; [i.width,i.height].join()" 240,135
mouse $(acao 1); foto captura-dica; afirma 'diz o que o botao faz' "$C._dica.text" 'Copiar o texto'
sleep 8; afirma 'espera com o mouse em cima' "!!$B" true
mouse 900 300; sleep 8; afirma 'some sozinha' "!!$B" false
tirar; js "$EXT._texto.copiarDaImagem=f=>{global.lida=f.get_basename()}; 1" >/dev/null; mouse $(acao 1); botao; afirma 'copiar o texto recebe a imagem' "[global.lida,!!$B].join()" a.png,false
mouse 900 300; tirar; tirar; afirma 'captura nova troca a anterior' "Main.uiGroup.get_children().filter(a=>a.style_class==='chromeos-captura').length" 1
mouse $(acao 3); botao
# O GNOME não tem lixeira em alguns discos, como um /tmp separado: aí o erro precisa aparecer.
afirma 'lixeira guarda o arquivo ou explica' "let foi=!$ARQ.query_exists(null); foi===imports.gi.GLib.file_test('$XDG_DATA_HOME/Trash/files/a.png',16)&&foi!==Main.messageTray.getSources().some(s=>s.notifications.some(n=>n.title==='Não foi possível concluir'))" true
imagem "$F/a.png"; mouse 900 300
# captura de verdade, pela tela do GNOME
js "Main.screenshotUI.open(0).catch(logError); 1" >/dev/null; sleep 1.5; js "Main.screenshotUI._screenButton.checked=true; Main.screenshotUI._onCaptureButtonClicked(); 1" >/dev/null; sleep 2.5; foto captura-real
afirma 'captura real mostra a miniatura' "!!$B" true
afirma 'sem o aviso repetido do GNOME' "Main.messageTray.getSources().flatMap(s=>s.notifications).filter(n=>n.gicon instanceof imports.gi.St.ImageContent).length" 0
js "$C.fechar(); $S.set_boolean('capture-thumbnail',false); 1" >/dev/null; tirar; afirma 'opcao desligada' "!!$B" false
js "$S.reset('capture-thumbnail'); Main.screenshotUI.emit('screenshot-taken',$ARQ); $EXT.disable(); 1" >/dev/null; sleep .8
afirma 'desativar durante a leitura nao deixa restos' "Main.uiGroup.get_children().filter(a=>a.style_class==='chromeos-captura').length" 0
js "$EXT.enable(); 1" >/dev/null; sleep .8; rm -r "${F:?}"
if grep -nE "$UUID|already disposed" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
