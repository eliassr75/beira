# Programas em segundo plano

[English](background-programs.md)

Alguns programas ficam rodando sem janela: um gerador de imagens, um servidor local, um banco de dados. A Beira dá a eles uma chave para ligar, desligar e ver quanta memória ocupam.

A Beira não conhece nenhum programa em especial. Ela conversa com o **systemd do usuário**, a parte do Ubuntu que cuida desses programas. Por isso, funciona com qualquer um que tenha um serviço criado por você.

## Preparar um programa

### 1. Crie o serviço

Salve em `~/.config/systemd/user/meu-programa.service`:

```ini
[Unit]
Description=Meu programa

[Service]
WorkingDirectory=%h/meu-programa
ExecStart=%h/meu-programa/iniciar.sh
```

`%h` é a sua pasta pessoal. Em `ExecStart`, use o caminho completo do comando que abre o programa. Depois, avise o systemd:

```bash
systemctl --user daemon-reload
```

### 2. Ligue o botão

Clique com o botão direito na barra, abra as configurações e procure **Programas em segundo plano**. Os seus serviços aparecem nesse grupo. Ligue a chave do programa.

Em **Mostrar em**, escolha o lugar:

- **Configurações rápidas:** um botão junto com os de Wi-Fi e volume.
- **Ícone próprio:** um ícone ao lado dos downloads, que abre a lista dos seus programas. Um ponto indica que algum está ligado; um sinal de alerta, que algum parou com erro.

### 3. Dê um nome, um ícone e um jeito de abrir (opcional)

Crie um atalho de app **com o mesmo nome do serviço**, em `~/.local/share/applications/meu-programa.desktop`:

```ini
[Desktop Entry]
Type=Application
Name=Meu programa
Icon=applications-graphics
Exec=sh -c "systemctl --user start meu-programa.service && xdg-open http://127.0.0.1:8080"
```

O endereço é só um exemplo, para um programa que abre no navegador. Se ele demorar para carregar, a página pode abrir antes da hora; recarregue-a.

Com o atalho, o botão usa o nome e o ícone dele e ganha a opção **Abrir**.

## O que o botão faz

| Situação | O que acontece |
|---|---|
| Desligado, sem atalho | O clique liga o serviço. |
| Desligado, com atalho | O clique abre o atalho. Por isso, o `Exec` dele precisa ligar o serviço. |
| Ligado | O clique para o serviço e libera a memória. |
| Ligado, com o menu aberto | Mostra a memória em uso, somando a que foi para o swap. |
| O programa caiu | Mostra **Parou com erro**. No ícone próprio, **Ver motivo** traz as últimas mensagens dele. |

## Quando o programa fica parado

A cada minuto, a Beira olha quanto o programa usou do processador. Se ele passar 30 minutos sem trabalhar e ocupar mais de 300 MB, ela avisa e oferece desligá-lo. Nas configurações, dá para mudar o tempo, desligar sozinho ou não fazer nada.

Só o uso do processador conta. Uma página aberta no navegador, sem nada sendo processado, é tempo parado.

## Se não funcionar

- **O programa não aparece nas configurações:** o arquivo precisa terminar em `.service` e estar em `~/.config/systemd/user/`. Os que têm `@` no nome são modelos e ficam de fora. Feche e abra as configurações depois de criar o arquivo.
- **O botão não aparece:** o arquivo precisa ser seu. Serviços do sistema não ganham botão, porque pará-los poderia derrubar a sessão.
- **Mostra "Parou com erro":** veja o motivo com `journalctl --user -u meu-programa.service`.
- **O programa liga sozinho ao entrar na sessão:** desative isso com `systemctl --user disable meu-programa.service`. O botão continua funcionando.
