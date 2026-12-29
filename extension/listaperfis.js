import {tr} from './textos.js';

// Usado na barra e nas configurações.
export const PERFIS = [
    {id: 'work', nome: tr('Trabalho'), icone: 'applications-office-symbolic'},
    {id: 'battery', nome: tr('Bateria'), icone: 'battery-low-symbolic'},
    {id: 'present', nome: tr('Apresentação'), icone: 'x-office-presentation-symbolic'},
];

export const ACOES = [
    ['silence', tr('Silenciar as notificações')],
    ['hide-badges', tr('Esconder o contador de não lidas')],
    ['awake', tr('Não deixar a tela apagar')],
    ['hide-shelf', tr('Ocultar a barra')],
    ['power-saver', tr('Economizar energia')],
    ['no-animations', tr('Desligar as animações')],
];
