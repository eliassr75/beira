# Publicar no site de extensões do GNOME

O site é o [extensions.gnome.org](https://extensions.gnome.org). Cada versão é lida por uma pessoa antes de aparecer.

## Gerar o pacote

```bash
./empacotar.py
```

O arquivo fica em `dist/beira@eliassr75.github.io.shell-extension.zip`. O programa não publica nada e se recusa a criar o pacote se encontrar algo que contraria as regras que ele sabe conferir.

Para testar o pacote como ele será enviado, num GNOME isolado:

```bash
tests/rodar.sh tests/caso-loja.sh
```

Para rodar todos os casos sobre o pacote, use `LOJA=1 tests/tudo.sh`.

## Enviar

1. Entre na sua conta em extensions.gnome.org.
2. Abra [Upload Extension](https://extensions.gnome.org/upload/) e escolha o arquivo `.zip`.
3. Confira os termos e envie.
4. Na página da extensão, adicione uma imagem. `capturas/escuro.png` serve.
5. Acompanhe os comentários da revisão. Se pedirem mudanças, corrija, aumente `version-name` em `extension/metadata.json`, gere o pacote e envie de novo.

O nome, a descrição e o endereço vêm de `loja/metadata.json`.

## O que muda em relação à instalação pelo GitHub

| | GitHub | Site |
|---|---|---|
| Identificador | `chromeos-shelf@local` | `beira@eliassr75.github.io` |
| Atualização | pela própria Beira | pelo GNOME |
| Dock do Ubuntu | o instalador desliga | a pessoa desliga nas configurações |
| Copiar texto da tela | Super+Shift+T já vem ligado | atalho vem desligado |
| Leitor de texto e GSConnect | botão que instala | comando ou página para instalar |
| Fonte do ChromeOS e ícones redondos | sim | não |
| Visual da tela de bloqueio | opção nas configurações | não: o site é rígido com o que fica ativo na tela bloqueada |
| Relatório de problemas | versões, opções e erros | versões e opções |
| Correção do modo escuro no login | sim | não |
| Histórico de cópias ao bloquear a tela | continua | é apagado, menos os fixados |
| Janela flutuante ao bloquear a tela | continua por cima | deixa de ficar por cima |
| Números de não lidas ao bloquear a tela | continuam | somem até o app informar de novo |
| Tempo de programa parado ao bloquear a tela | continua contando | recomeça |

As duas usam as mesmas configurações. Se as duas forem ligadas, a segunda se recusa a funcionar.

## O que pode ser questionado na revisão

- **Super+V:** abre o histórico de cópias. As regras não aceitam atalho padrão para a área de transferência. Aqui, ele só vale depois que a pessoa liga o histórico, e a opção cita o atalho.
- **Desligar outra dock:** só acontece com um clique nas configurações, pelo mesmo serviço que o app Extensões usa.
- **Código em português:** nomes e comentários estão em português.
- **Tamanho:** são mais de 50 arquivos de código, e a leitura pode demorar.
- **Uso de IA:** as regras aceitam a ajuda de IA, mas quem envia precisa saber explicar o código.

## Texto para quem revisa

> Beira merges the dash and the top bar into a single bottom shelf. Code and comments are in Brazilian Portuguese; I am happy to explain any part.
>
> - Clipboard history is off by default. Super+V only opens it after the user turns the feature on in a switch that names the shortcut. The text-copy shortcut ships empty.
> - `leitor.js` is a GJS helper started only when the user copies text from the screen. It runs the system's `tesseract`, if installed, outside the Shell process.
> - Preferences can turn off Ubuntu Dock or Dash to Dock, only on a user click, through the `org.gnome.Shell.Extensions` D-Bus interface.
> - Nothing is downloaded or installed by the extension.
> - Emoji names come from Unicode data (see `LICENSE-UNICODE`).
