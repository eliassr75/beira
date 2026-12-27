// Ícone de bandeja mínimo, como o que os apps publicam.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
const XML = `<node><interface name="org.kde.StatusNotifierItem">
${['Category', 'Id', 'Title', 'Status', 'IconName'].map(p => `<property name="${p}" type="s" access="read"/>`).join('')}
</interface></node>`;
const item = {Category: 'ApplicationStatus', Id: ARGV[0], Title: ARGV[0], Status: 'Active', IconName: 'starred-symbolic'};
const nome = `org.kde.StatusNotifierItem-${ARGV[0]}`;
Gio.DBusExportedObject.wrapJSObject(XML, item).export(Gio.DBus.session, '/StatusNotifierItem');
Gio.bus_own_name(Gio.BusType.SESSION, nome, Gio.BusNameOwnerFlags.NONE, null, () => {
    Gio.DBus.session.call('org.kde.StatusNotifierWatcher', '/StatusNotifierWatcher', 'org.kde.StatusNotifierWatcher',
        'RegisterStatusNotifierItem', new GLib.Variant('(s)', [nome]), null, 0, -1, null, null);
}, null);
new GLib.MainLoop(null, false).run();
