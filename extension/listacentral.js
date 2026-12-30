import {tr} from './textos.js';

// Usado na barra e nas configurações, já na ordem de fábrica.
export const MODULOS = [
    {id: 'network', nome: tr('Rede'), icone: 'network-wireless-symbolic'},
    {id: 'bluetooth', nome: tr('Bluetooth'), icone: 'bluetooth-active-symbolic'},
    {id: 'doNotDisturb', nome: tr('Não perturbe'), icone: 'notifications-disabled-symbolic'},
    {id: 'focus', nome: tr('Modo foco'), icone: 'preferences-system-time-symbolic'},
    {id: 'brightness', nome: tr('Brilho'), icone: 'display-brightness-symbolic'},
    {id: 'volumeOutput', nome: tr('Som'), icone: 'audio-volume-high-symbolic'},
    {id: 'volumeInput', nome: tr('Microfone'), icone: 'audio-input-microphone-symbolic'},
    {id: 'media', nome: tr('Tocando agora'), icone: 'audio-x-generic-symbolic'},
    {id: 'powerProfiles', nome: tr('Modo de energia'), icone: 'power-profile-balanced-symbolic'},
    {id: 'nightLight', nome: tr('Luz noturna'), icone: 'night-light-symbolic'},
    {id: 'darkMode', nome: tr('Estilo escuro'), icone: 'dark-mode-symbolic'},
    {id: 'awake', nome: tr('Não dormir'), icone: 'preferences-desktop-screensaver-symbolic'},
    {id: 'profiles', nome: tr('Perfis'), icone: 'applications-office-symbolic'},
];
