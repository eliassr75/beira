. "$RAIZ/tests/bloqueio-comum.sh"
# Nada do que a pessoa copiou, buscou ou recebeu pode aparecer com a tela bloqueada.
VE="(s=>{let r=[]; const v=a=>{if(!a.visible)return; for (const t of [a.text,a.clutter_text?.text]) if(typeof t==='string'&&t.includes(s))r.push(t); a.get_children().forEach(v)}; v(global.stage); return r.length})"
js "$S.set_string('shelf-layout','macos'); $S.set_boolean('side-groups',true); $S.set_string('desktop-widgets','[{\"tipo\":\"clock\",\"x\":0,\"y\":0,\"tamanho\":1}]'); Main.notify('Assunto','Segredo42'); 1" >/dev/null; sleep 1
afirma 'antes, o aviso aparece' "$VE('Segredo42')>0" true
js "$EXT._barras._topo.buscar(); 1" >/dev/null; sleep .4; js "$EXT._barras.principal.launcher._painel._busca.set_text('Busca42'); 1" >/dev/null; sleep .4
bloquear; js "Main.notify('Assunto','Segredo43'); 1" >/dev/null; sleep 1; foto privado
afirma 'texto dos avisos nao aparece' "[$VE('Segredo42'),$VE('Segredo43')].join()" 0,0
afirma 'busca nao aparece' "$VE('Busca42')" 0
afirma 'widgets e grupos saem' "[!!$EXT._widgets,!!$EXT._palco,global.stage.get_children().length>0].join()" false,false,true
senha; abre 'desbloqueia'; sleep 1.2
afirma 'widgets e grupos voltam' "[$EXT._widgets._cartoes.length,$EXT._palco._ligado].join()" 1,true
semerros
