T="$EXT._tote"; S="$EXT._settings"; P='Main.panel'; N="$T._botao"
F=$(mktemp -d); mkdir "$F/baixados" "$F/capturas" "$F/baixados/pasta"
for i in 1 2 3 4 5 6 7; do echo "conteudo $i" >"$F/baixados/arquivo $i.txt"; sleep .05; done
touch "$F/baixados/.oculto" "$F/baixados/video.mp4.crdownload" "$F/baixados/outro.part"
for i in 1 2 3 4; do python3 -c "
import struct,zlib,sys
w,h=320,180; c=bytes([60*$i%256,120,200]); r=b''.join(b'\0'+c*w for _ in range(h))
k=lambda t,d: struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
open(sys.argv[1],'wb').write(b'\x89PNG\r\n\x1a\n'+k(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+k(b'IDAT',zlib.compress(r))+k(b'IEND',b''))" "$F/capturas/Captura $i.png"; sleep .05; done
echo nota >"$F/capturas/nota.txt"
js "$T._pastas=()=>({downloads:'$F/baixados',capturas:['$F/capturas']}); 1" >/dev/null
afirma 'botao fica logo antes da data' "let c=$P._rightBox.get_children(); c.indexOf($P.statusArea.dateMenu.container)-c.indexOf($N.container)" 1
js "$N.menu.open()" >/dev/null; sleep 1.2; foto tote
afirma 'menu acima da barra' "let a=$N.menu.actor; let [x,y]=a.get_transformed_position(); [$N.menu.isOpen,y+a.height<=1034,x+a.width<=1920].join()" true,true,true
afirma 'downloads recentes, do mais novo' "$T._downloads.map(i=>i.nome).join('|')" 'arquivo 7.txt|arquivo 6.txt|arquivo 5.txt|arquivo 4.txt|arquivo 3.txt'
afirma 'so imagens nas capturas' "$T._capturas.map(i=>i.nome).join('|')" 'Captura 4.png|Captura 3.png|Captura 2.png'
afirma 'miniatura na proporcao da tela' "let i=$T._capturas[0].imagem; [!!i.content,Math.abs(i.width/i.height-16/9)<.05,i.width<=104].join()" true,true,true
afirma 'botoes de capturar no alto do menu' "$T._novas.map(b=>b.accessible_name).join('|')" 'Capturar tela|Gravar tela'
afirma 'botoes da linha separados' "const f=$T._downloads[0].ator.get_children().map(c=>[c.get_transformed_position()[0],c.width]); f.slice(1).every(([x],i)=>x-f[i][0]-f[i][1]>=4)" true
js "$T._downloads[0].copiar.emit('clicked',1)" >/dev/null; sleep .4
js "global.r=null; imports.gi.St.Clipboard.get_default().get_content(imports.gi.St.ClipboardType.CLIPBOARD,'text/uri-list',(c,b)=>{global.r=new TextDecoder().decode(b.toArray()).trim()}); 1" >/dev/null; sleep .4
afirma 'copiar download serve para colar como arquivo' "global.r" "file://$F/baixados/arquivo%207.txt"
js "$T._capturas[0].copiar.emit('clicked',1)" >/dev/null; sleep .6
js "global.r=null; imports.gi.St.Clipboard.get_default().get_content(imports.gi.St.ClipboardType.CLIPBOARD,'image/png',(c,b)=>{global.r=b.get_size()}); 1" >/dev/null; sleep .4
afirma 'copiar captura serve para colar como imagem' "global.r" "$(stat -c %s "$F/capturas/Captura 4.png")"
js "global.ab=null; $T._abrir=f=>{global.ab=f.get_basename()}; $T._downloads[1].abrir.emit('clicked',1)" >/dev/null; sleep .6
afirma 'clicar abre o arquivo e fecha o menu' "[global.ab,$N.menu.isOpen].join()" 'arquivo 6.txt,false'
js "$N.menu.open()" >/dev/null; sleep .6; js "$T._novas[0].emit('clicked',1)" >/dev/null; sleep 1.5
afirma 'capturar abre a tela do GNOME, sem o menu' "[Main.screenshotUI.visible,Main.screenshotUI._castButton.checked,$N.menu.isOpen].join()" true,false,false
js "Main.screenshotUI.close(true)" >/dev/null; sleep .6; afirma 'gravacao so aparece se o GNOME puder gravar' "$N.menu.open(); $T._novas[1].visible===Main.screenshotUI._screencastSupported" true
js "global.sup=Main.screenshotUI._screencastSupported; Main.screenshotUI._screencastSupported=true; $T._novas[1].emit('clicked',1)" >/dev/null; sleep 1.5
afirma 'gravar abre no modo de video' "[Main.screenshotUI.visible,Main.screenshotUI._castButton.checked].join()" true,true
js "Main.screenshotUI.close(true); Main.screenshotUI._screencastSupported=global.sup; 1" >/dev/null; sleep .5
printf '\x1a\x45\xdf\xa3' >"$F/capturas/Gravacao.webm"; js "$N.menu.open()" >/dev/null; sleep .8; foto tote-video
afirma 'gravacao aparece com as capturas' "$T._capturas[0].nome" Gravacao.webm
js "$T._capturas[0].copiar.emit('clicked',1)" >/dev/null; sleep .4
js "global.r=null; imports.gi.St.Clipboard.get_default().get_content(imports.gi.St.ClipboardType.CLIPBOARD,'text/uri-list',(c,b)=>{global.r=new TextDecoder().decode(b.toArray()).trim()}); $N.menu.close(); 1" >/dev/null; sleep .5
afirma 'copiar gravacao serve para colar como arquivo' "global.r" "file://$F/capturas/Gravacao.webm"
echo novo >"$F/baixados/recem.pdf"; js "$N.menu.open()" >/dev/null; sleep .8
afirma 'arquivo novo aparece ao reabrir' "$T._downloads[0].nome" recem.pdf
js "$N.menu.close(); $T._pastas=()=>({downloads:'/nao-existe',capturas:[]}); 1" >/dev/null; sleep .5; js "$N.menu.open()" >/dev/null; sleep .8; foto tote-vazio
afirma 'sem arquivos, avisa' "[$T._downloads.length,$T._capturas.length,$T._vazio.visible].join()" 0,0,true
js "$N.menu.close(); $P._updatePanel()" >/dev/null; sleep .5
afirma 'mantem o lugar apos mudar sessao' "let c=$P._rightBox.get_children(); c.indexOf($P.statusArea.dateMenu.container)-c.indexOf($N.container)" 1
js "$S.set_boolean('tote',false)" >/dev/null; sleep .4; afirma 'opcao desligada tira o botao' "[$N===null,!!$P.statusArea['chromeos-tote']].join()" true,false
js "$S.set_boolean('tote',true)" >/dev/null; sleep .4; afirma 'religar devolve' "!!$P.statusArea['chromeos-tote']" true
js "$T._pastas=()=>({downloads:'$F/baixados',capturas:['$F/capturas']}); $N.menu.open(); Main.extensionManager.disableExtension('$UUID')" >/dev/null; sleep 1
afirma 'desativar durante a leitura limpa tudo' "[!!$P.statusArea['chromeos-tote'],Main.modalCount].join()" false,0
rm -r "${F:?}"
if grep -nE "$UUID|this.bin is undefined" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
