#!/usr/bin/env bash
# Reproduz, com serviços falsos e temporários, o portal chamado entre o logout e o login.
# "sem" = como o Ubuntu vem; "com" = com os ajustes que a instalação aplica.
RAIZ=$(cd "$(dirname "$0")/.." && pwd); R=$XDG_RUNTIME_DIR; U=$R/systemd/user; D=$R/dbus-1/services
mkdir -p "$U" "$D"
limpar(){ systemctl --user stop cros-{sem,com}-{portal,gnome}.service cros-{sem,com}.target 2>/dev/null
  rm -rf "$U"/cros-{sem,com}* "$D"/org.cros.{Sem,Com}.*; systemctl --user daemon-reload; systemctl --user reset-failed 'cros-*' 2>/dev/null; recarrega; }
recarrega(){ busctl --user call org.freedesktop.DBus /org/freedesktop/DBus org.freedesktop.DBus ReloadConfig; }
trap limpar EXIT
for v in sem com; do N=org.cros.${v^}
  printf '[Unit]\nDescription=teste\n' > "$U/cros-$v.target"
  printf "[Unit]\nAfter=dbus.service\nAfter=cros-$v.target\n[Service]\nType=dbus\nBusName=$N.Portal\nTimeoutStartSec=90\nExecStart=/usr/bin/gjs -m $RAIZ/tests/portal-falso.js $N.Portal $N.Gnome\n" > "$U/cros-$v-portal.service"
  printf "[Unit]\nAfter=cros-$v.target\nRequisite=cros-$v.target\n[Service]\nType=dbus\nBusName=$N.Gnome\nExecStart=/usr/bin/gjs -m $RAIZ/tests/portal-falso.js $N.Gnome\n" > "$U/cros-$v-gnome.service"
  for s in Portal Gnome; do printf "[D-BUS Service]\nName=$N.$s\nExec=/bin/false\nSystemdService=cros-$v-${s,,}.service\n" > "$D/$N.$s.service"; done
done
# os mesmos ajustes da instalação, com os nomes trocados
mkdir -p "$U/cros-com-portal.service.d" "$U/cros-com.target.d"
sed 's/graphical-session/cros-com/' "$RAIZ/sistema/portal.conf" > "$U/cros-com-portal.service.d/a.conf"
sed 's/xdg-desktop-portal/cros-com-portal/' "$RAIZ/sistema/sessao.conf" > "$U/cros-com.target.d/a.conf"
systemctl --user daemon-reload; recarrega; sleep .5
responde(){ busctl --user --timeout=1 call org.freedesktop.DBus /org/freedesktop/DBus org.freedesktop.DBus NameHasOwner s "$1" | grep -q true; }
medir(){ v=$1; N=org.cros.${v^}
  busctl --user --timeout=2 introspect $N.Portal / >/dev/null 2>&1   # pedido sem sessão gráfica
  sleep 1; systemctl --user start --no-block cros-$v.target          # login
  for i in $(seq 1 20); do responde $N.Portal && { echo "$v: portal pronto em ate ${i}s"; return 0; }; sleep 1; done
  echo "$v: portal travado apos 20s"; return 1; }
medir sem > "$R/cros-sem.txt" & A=$!; medir com > "$R/cros-com.txt" & B=$!
wait $A; RA=$?; wait $B; RB=$?; cat "$R"/cros-{sem,com}.txt; rm -f "$R"/cros-{sem,com}.txt
F=0
[ $RA = 1 ] && echo 'ok    a falha original foi reproduzida' || { echo 'FALHA a falha original nao se reproduziu'; F=1; }
[ $RB = 0 ] && echo 'ok    com o ajuste o portal inicia no login' || { echo 'FALHA com o ajuste ainda trava'; F=1; }
exit $F
