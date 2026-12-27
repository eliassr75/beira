V="$EXT._volumes"; S0="Main.panel.statusArea.quickSettings._volumeOutput.quickSettingsItems[0]"
afirma 'monta logo depois do login' "!!$V._secao" true
afirma 'sem som, nada aparece' "[$V._secao.actor.visible,$V._linhas.size].join()" false,0
js "const {GObject:O,Gio}=imports.gi; global.Som=O.registerClass({Properties:{volume:O.ParamSpec.double('volume','','',O.ParamFlags.READWRITE,0,1e6,0),'is-muted':O.ParamSpec.boolean('is-muted','','',O.ParamFlags.READWRITE,false)}},class S extends O.Object{ push_volume(){this.enviados=(this.enviados??0)+1} change_is_muted(m){this.is_muted=m} get_application_id(){return this.id??null} get_name(){return this.nome} get_icon_name(){return null} });
global.Controle=O.registerClass({Signals:{'stream-added':{},'stream-removed':{},'state-changed':{}}},class K extends O.Object{ get_sink_inputs(){return this.sons} get_vol_max_norm(){return 65536} });
global.som=(nome,id,volume,mais={})=>Object.assign(new global.Som({volume}),{nome,id},mais);
global.k=new global.Controle(); global.k.sons=[]; $V._ouvir(global.k); 1" >/dev/null
js "global.a=global.som('Musica',null,32768); global.b=global.som('Navegador',null,65536); global.c=global.som('Navegador',null,16384); global.k.sons=[global.a,global.b,global.c,global.som('aviso',null,1,{is_event_stream:true}),global.som('x','org.gnome.VolumeControl',1)]; global.k.emit('stream-added'); 1" >/dev/null; sleep .3
L="[...$V._linhas.values()]"
afirma 'um por app, sem os avisos do sistema' "$L.map(l=>l._nome+':'+l.controle.value).join()" Musica:0.5,Navegador:1
afirma 'a seta aparece mesmo com uma saida so' "$S0.menuEnabled" true
js "$S0.visible=true; Main.panel.statusArea.quickSettings.menu.open(); $S0.menu.open(); 1" >/dev/null; sleep 1; foto volumes
js "$L[1].controle.value=.25; 1" >/dev/null; afirma 'mudar vale para todos os sons do app, e so dele' "[global.a,global.b,global.c].map(s=>s.volume).join()" 32768,16384,16384
afirma 'e chega ao servico de som' "[global.b.enviados,global.c.enviados,global.a.enviados??0].join()" 1,1,0
js "$L[0].controle.value=0; 1" >/dev/null; afirma 'zero silencia' "global.a.is_muted" true
js "$L[0].icone.emit('clicked',1); 1" >/dev/null; afirma 'o icone devolve o som' "[global.a.is_muted,$L[0].controle.value].join()" false,0.25
js "$L[0].icone.emit('clicked',1); 1" >/dev/null; afirma 'e silencia sem perder o volume' "[global.a.is_muted,global.a.volume,$L[0].controle.value].join()" true,16384,0
js "global.b.volume=65536; 1" >/dev/null; afirma 'acompanha mudancas de fora' "$L[1].controle.value" 1
js "global.linha=$L[1]; global.k.sons=[global.b]; global.k.emit('stream-removed'); 1" >/dev/null; afirma 'a linha que fica nao e refeita' "[$V._linhas.size,$L[0]===global.linha].join()" 1,true
js "global.k.sons=[]; global.k.emit('stream-removed'); 1" >/dev/null; sleep .3; afirma 'sem som, some de novo' "[$V._secao.actor.visible,$S0.menuEnabled,$S0.menu.isOpen].join()" false,false,false
js "Main.panel.statusArea.quickSettings.menu.close(); global.q=$S0.menu.box.get_n_children(); $EXT.disable(); 1" >/dev/null; sleep .4; afirma 'desativar tira do menu' "global.q-$S0.menu.box.get_n_children()" 1
js "$EXT.enable(); 1" >/dev/null; sleep .8
if grep -nE "$UUID|this.bin is undefined|JS ERROR|Unhandled promise" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
