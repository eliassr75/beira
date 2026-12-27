. "$RAIZ/tests/encaixes-comum.sh"
# sem o assistente do Ubuntu
js "$S.set_boolean('snap-suggestions',false); Main.extensionManager.disableExtension('tiling-assistant@ubuntu.com'); 1" >/dev/null; sleep 1; gsettings set org.gnome.mutter edge-tiling true
afirma 'assistente do Ubuntu desligado' "Main.extensionManager.lookup('tiling-assistant@ubuntu.com').state!==1" true
rodada sozinha
sem_erros
