R="$EXT._resumo"; S="$EXT._settings"; D=Main.panel.statusArea.dateMenu; X="$D._weatherItem"; C="$X._weatherClient"
afirma 'sem compromissos e sem cidade, nada muda' "$D.menu.open(); [$R._secao.visible,$X.visible].join()" false,false; js "$D.menu.close(); 1" >/dev/null; sleep .4
js "const h=new Date(); const e=(s,d,H,n=1)=>({id:s,summary:s,date:new Date(h.getFullYear(),h.getMonth(),h.getDate()+d,H),end:new Date(h.getFullYear(),h.getMonth(),h.getDate()+d,H+n)}); global.evs=[e('Consulta',2,14),e('Aniversário da Ana',1,0,24),e('Longe',20,9)]; global.fonte={hasCalendars:true,getEvents:()=>global.evs}; $R._pegarFonte=()=>global.fonte; 1" >/dev/null
LIS="$R._secao.get_children()[0]?.get_children()[1]?.get_children().map(c=>c.get_children()[0].text).join('|')"
# o clima usa o do GNOME; no teste, sem ir para a internet
js "const c=$C; c._loadInfo=()=>c.emit('changed'); c.update=()=>{}; const G=imports.gi.GWeather, L=imports.gi.GLib; global.prev=[24,26,25,22,20].map((t,i)=>({get_value_update:()=>[true,Math.floor(Date.now()/1000)+3600*(i+1)],get_value_temp:()=>[true,t],get_symbolic_icon_name:()=>i<3?'weather-clear-symbolic':'weather-clear-night-symbolic'})); $X._getInfos=()=>global.prev; c._weatherInfo.is_valid=()=>true; const g=new imports.gi.Gio.Settings({schema_id:'org.gnome.shell.weather'}); const w=G.Location.get_world(); g.set_value('locations',new L.Variant('av',[w.find_nearest_city(-15.8,-47.9).serialize()])); 1" >/dev/null; sleep .5
js "$D.menu.open(); 1" >/dev/null; sleep 1.2; foto resumo
afirma 'mostra os proximos em ordem' "$LIS" 'Aniversário da Ana|Consulta'
afirma 'com cidade, o clima aparece sem o app Clima' "[$C._weatherApp===null,$X.visible,$X._forecastGrid.get_n_children()].join()" true,true,15
js "global.fonte._curRequestBegin=new Date(2030,0,1); global.fonte._curRequestEnd=new Date(2030,1,1); global.evs=[]; $R._mostrar(); 1" >/dev/null; afirma 'folheando outro mes, mantem' "$LIS" 'Aniversário da Ana|Consulta'
js "delete global.fonte._curRequestBegin; delete global.fonte._curRequestEnd; $R._mostrar(); 1" >/dev/null; afirma 'sem compromissos, some' "$R._secao.visible" false
js "$D.menu.close(); $S.set_boolean('calendar-summary',false); 1" >/dev/null; sleep .4
afirma 'desligado, volta ao do GNOME' "[$R._secao===null,$X.visible,Object.hasOwn($C,'available')].join()" true,false,false
js "$S.set_boolean('calendar-summary',true); 1" >/dev/null; sleep .3; afirma 'e liga de novo' "$X.visible" true
WAYLAND_DISPLAY=cros-test GSK_RENDERER=cairo gnome-extensions prefs "$UUID"
for _ in $(seq 40); do [ "$(val 'global.display.focus_window?.title')" = 'Barra ChromeOS' ] && break; sleep .5; done; afirma 'preferencias abrem' 'global.display.focus_window?.title' 'Barra ChromeOS'
js "let C2=imports.gi.Clutter; global.vk=C2.get_default_backend().get_default_seat().create_virtual_device(C2.InputDeviceType.KEYBOARD_DEVICE); 1" >/dev/null
aba(){ js "for(let i=0;i<$1;i++) for (const s of [1,0]) global.vk.notify_keyval(imports.gi.GLib.get_monotonic_time()+i*2,imports.gi.Clutter.KEY_Tab,s); 1" >/dev/null; sleep 1.2; }
sleep 1; aba 22; foto prefs1; aba 6; foto prefs2
if grep -nE "$UUID|this.bin is undefined|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
