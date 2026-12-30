// Um tocador de música de mentira, para testar o módulo de mídia.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
const XML = `<node><interface name="org.mpris.MediaPlayer2"><property name="CanRaise" type="b" access="read"/><property name="Identity" type="s" access="read"/><property name="DesktopEntry" type="s" access="read"/></interface></node>`;
const PLAYER = `<node><interface name="org.mpris.MediaPlayer2.Player"><method name="PlayPause"/><method name="Next"/><method name="Previous"/><property name="PlaybackStatus" type="s" access="read"/><property name="Metadata" type="a{sv}" access="read"/><property name="CanPlay" type="b" access="read"/><property name="CanGoNext" type="b" access="read"/><property name="CanGoPrevious" type="b" access="read"/></interface></node>`;
let faixa = 1, tocando = true, obj;
const mudar = () => {
    obj.emit_property_changed('PlaybackStatus', new GLib.Variant('s', tocador.PlaybackStatus));
    obj.emit_property_changed('Metadata', new GLib.Variant('a{sv}', tocador.Metadata));
};
const tocador = {
    get PlaybackStatus() { return tocando ? 'Playing' : 'Paused'; },
    get Metadata() { return {'xesam:title': new GLib.Variant('s', `Faixa ${faixa}`), 'xesam:artist': new GLib.Variant('as', ['Banda de Teste'])}; },
    CanPlay: true, CanGoNext: true, CanGoPrevious: false,
    PlayPause() { tocando = !tocando; mudar(); }, Next() { faixa++; mudar(); }, Previous() {},
};
Gio.bus_own_name(Gio.BusType.SESSION, 'org.mpris.MediaPlayer2.teste', 0, con => {
    Gio.DBusExportedObject.wrapJSObject(XML, {CanRaise: false, Identity: 'Tocador', DesktopEntry: ''}).export(con, '/org/mpris/MediaPlayer2');
    obj = Gio.DBusExportedObject.wrapJSObject(PLAYER, tocador); obj.export(con, '/org/mpris/MediaPlayer2');
}, null, null);
new GLib.MainLoop(null, false).run();
