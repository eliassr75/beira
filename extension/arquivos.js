import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

import {arquivosQueInteressam} from './logica.js';

const ESPERA = 200;
const NOVA_TENTATIVA = 500;
const MAXIMO = 5;
const APP = 'org.gnome.Nautilus.desktop';

// Busca arquivos pelo serviço do app Arquivos, que usa o índice do sistema.
export class BuscaDeArquivos {
    constructor(settings) {
        this._settings = settings;
        this._sistema = new Gio.Settings({schema_id: 'org.gnome.desktop.search-providers'});
    }

    get ligada() {
        return this._settings.get_boolean('launcher-files') &&
            !this._sistema.get_boolean('disable-external') &&
            !this._sistema.get_strv('disabled').includes(APP);
    }

    // Chama `pronto` com [{uri, nome, pasta, icone}] se nada for buscado antes.
    buscar(texto, pronto) {
        this.cancelar();
        if ([...texto].length < 2 || !this.ligada)
            return;
        const cancelavel = this._cancelavel = new Gio.Cancellable();
        this._depoisDe(ESPERA, () => {
            this._consultar(texto.split(/\s+/), cancelavel, pronto).catch(e => {
                // Sem o app Arquivos, ou se ele falhar, a busca segue sem eles.
                if (!cancelavel.is_cancelled())
                    console.debug(`Busca de arquivos: ${e.message}`);
            });
        });
    }

    cancelar() {
        if (this._espera)
            GLib.source_remove(this._espera);
        this._espera = 0;
        this._cancelavel?.cancel();
        this._cancelavel = null;
    }

    async _consultar(termos, cancelavel, pronto, repetir = true) {
        const [uris] = await this._chamar('GetInitialResultSet', termos, '(as)', cancelavel);
        if (cancelavel.is_cancelled())
            return;
        if (!uris.length) {
            // Recém-aberto, o serviço responde vazio antes de ficar pronto.
            if (repetir) {
                this._depoisDe(NOVA_TENTATIVA, () => {
                    this._consultar(termos, cancelavel, pronto, false).catch(() => {});
                });
            }
            return;
        }
        const escolhidos = arquivosQueInteressam(uris, MAXIMO);
        if (!escolhidos.length)
            return;
        const [dados] = await this._chamar('GetResultMetas', escolhidos, '(aa{sv})', cancelavel);
        if (cancelavel.is_cancelled())
            return;
        const casa = GLib.get_home_dir();
        pronto(dados.map(d => {
            const pasta = d.description?.deepUnpack() ?? '';
            return {
                uri: d.id.deepUnpack(),
                nome: d.name.deepUnpack(),
                pasta: pasta === casa || pasta.startsWith(`${casa}/`) ? `~${pasta.slice(casa.length)}` : pasta,
                icone: d.icon ? Gio.Icon.deserialize(d.icon) : null,
            };
        }));
    }

    _depoisDe(ms, acao) {
        this._espera = GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
            this._espera = 0;
            acao();
            return GLib.SOURCE_REMOVE;
        });
    }

    _chamar(metodo, lista, resposta, cancelavel) {
        return new Promise((resolve, reject) => {
            Gio.DBus.session.call('org.gnome.Nautilus', '/org/gnome/Nautilus/SearchProvider',
                'org.gnome.Shell.SearchProvider2', metodo, new GLib.Variant('(as)', [lista]),
                new GLib.VariantType(resposta), Gio.DBusCallFlags.NONE, 5000, cancelavel, (con, res) => {
                    try {
                        resolve(con.call_finish(res).deepUnpack());
                    } catch (e) {
                        reject(e);
                    }
                });
        });
    }
}
