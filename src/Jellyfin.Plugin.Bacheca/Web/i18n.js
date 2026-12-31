/* Bacheca – translations, shared by the bell (client.js) and the dashboard page (config.html).
   To add a language: copy the "en" block, change the code and translate the values (missing keys fall back to English).
   {0}, {1}… and {t}, {c}, {d}, {n} are placeholders. Keys ending in "_one" are used when there is a single title/day/user. */
(function () {
    'use strict';

    var L = {};

    L.en = {
        quotes: ['“', '”'],
        announcements: 'Announcements', unreadTitle: 'Announcements ({0} unread)', readAll: 'Mark all as read',
        empty: 'No announcements yet.', now: 'just now', notice: '📢 Notice', untitled: 'A new title', more: ' and {0} more',
        days: 'in {0} days', days_one: 'in 1 day', shortly: 'soon', today: 'today',
        'toast.many': '🔔 {0} new announcements: {1}', 'chat.title': 'Messages from {0}', 'chat.count': '{0} unread messages',
        'movie.title': '🎬 New movie available', 'movie.msg': '{t} has just been added to the library.',
        'tv.title': '📺 New show available', 'tv.msg': '{t} has just been added to the library.', seasons: ' Seasons: {0}.',
        'added.title': '🗑️ Leaving soon',
        'added.msg_one': '{t} has been added to the collection{c}.', 'added.msg': '{n} titles have been added to the collection{c}: {t}.',
        'added.when_one': ' It will be removed {d}.', 'added.when': ' They will be removed {d}.',
        'soon.title': '⏰ Last days to watch',
        'soon.msg_one': '{t} will be removed {d}. Watch it while you can!', 'soon.msg': 'These titles will be removed {d}: {t}.',
        'handled.title': '👋 Title removed',
        'handled.msg_one': '{t} has been removed from the library.', 'handled.msg': 'These titles have been removed from the library: {t}.',
        'kept.title': '✅ No longer leaving',
        'kept.msg_one': '{t} has been taken out of the collection{c} and stays in the library.', 'kept.msg': 'These titles stay in the library: {t}.',
        'expiry.today': '⏳ Your account expires today', 'expiry.tomorrow': '⏳ Your account expires tomorrow', 'expiry.title': '⏳ Your account expires in {0} days',
        'expiry.msg': 'Your Jellyfin account expires on {0}. To keep using it, ask the administrator to renew it.',

        'r.test': 'Test received successfully: no announcement created.', 'r.disabled': 'Event disabled in the settings.', 'r.ignored': 'Event ignored.',
        'r.notitle': 'No title found in the webhook.', 'r.needtext': 'At least "title" or "message" is required.', 'r.badjson': 'Invalid JSON',
        'r.duplicate': 'Duplicate, ignored.', 'r.created': 'Announcements created: {0}', 'r.updated': 'Announcements updated: {0}', 'r.never': 'Never run', 'r.error': 'Error: {0}',
        'r.jfaurl': 'Error: invalid jfa-go address', 'r.jfacred': 'Error: missing jfa-go username or password',
        'r.jfadenied': 'Error: jfa-go rejected the username/password', 'r.jfatoken': 'Error: jfa-go did not return a token',
        'r.jfaok': 'OK: {0} users, {1} with an expiry date, {2} new reminders, {3} removed',

        'd.intro': 'Announcements your users see in the bell in the top bar.',
        'd.new': 'New announcement', 'd.title': 'Title', 'd.titlePh': 'e.g. 🧩 What\'s new on the server', 'd.message': 'Message', 'd.messagePh': 'e.g. JellyClip plugin added: you can now make clips from movies!',
        'd.link': 'Link (optional)', 'd.linkHelp': 'Opened when the user clicks the announcement: https://… or #/details?id=…', 'd.image': 'Image (optional)',
        'd.pin': 'Pin to the top (never expires)', 'd.audience': 'Recipients', 'd.all': 'All users', 'd.some': 'Only the selected recipients',
        'd.admins': 'All administrators', 'd.users': 'Users:', 'd.loading': 'Loading…', 'd.publishAll': 'Publish to all users', 'd.publishSome': 'Publish to the selected recipients',
        'd.published': 'Published announcements',
        'd.connect': 'Connect Seerr and Maintainerr', 'd.connectHelp': 'Copy these addresses into the Notifications → Webhook settings of the two services (click to copy). If they run in the same Docker stack as Jellyfin, you can replace the first part with the internal address, e.g. http://jellyfin:8096',
        'd.evSeerr': '("Media Available" event)', 'd.evMaint': '("Media Added to Collection", "Media About to be Handled" events, etc.)', 'd.generic': 'Generic', 'd.evGeneric': '(for your own scripts)',
        'd.regen': 'Regenerate key', 'd.hooks': 'Latest webhooks received', 'd.noHooks': 'None yet.',
        'd.settings': 'Settings', 'd.sSeerr': '🎬 Movie/show added, when a request becomes available',
        'd.sAdded': '🗑️ Title added to the collection (e.g. "leaving soon")', 'd.sSoon': '⏰ "Will be removed in N days" reminder', 'd.sHandled': '👋 Title deleted', 'd.sKept': '✅ Title taken out of the collection (stays in the library)',
        'd.jfa': 'jfa-go – account expiry', 'd.jfaHelp': 'The plugin reads expiry dates from jfa-go and reminds each user, privately, a few days before their account expires. If the account is renewed, the reminder disappears by itself.',
        'd.jfaOn': '⏳ Remind users when their account is about to expire', 'd.jfaUrl': 'jfa-go address', 'd.jfaUrlHelp': 'The address Jellyfin uses to reach jfa-go (in the same Docker network: http://service-name:8056). Add the base path if you use one.',
        'd.jfaUser': 'jfa-go administrator username', 'd.password': 'Password', 'd.jfaPassHelp': 'The same credentials you use for the jfa-go admin page (if jfa-go uses the Jellyfin login, those of your Jellyfin administrator).',
        'd.jfaDays': 'Days before expiry to send a reminder (comma separated)', 'd.jfaLink': 'Link in the reminder (optional)', 'd.jfaLinkHelp': 'For example the jfa-go "My account" page, where users can see their expiry date.',
        'd.jfaEvery': 'Check every (minutes)', 'd.jfaLast': 'Last check:', 'd.jfaNow': 'Save and check now',
        'd.tv': 'TV', 'd.sTv': '📺 Show announcements on TV apps too', 'd.tvHelp': 'A short on-screen notice for apps without the bell, such as Android TV. Never during playback.',
        'd.cleanup': 'Cleanup', 'd.retention': 'Delete unpinned announcements after (days)', 'd.max': 'Maximum number of announcements kept', 'd.save': 'Save settings',
        'd.usersError': 'Cannot load the users.', 'd.adminsShort': 'administrators', 'd.unknownUser': 'unknown user', 'd.manual': 'Manual', 'd.none': 'No announcements published.',
        'd.readBy': 'read by {0} users', 'd.readBy_one': 'read by 1 user', 'd.unpinBtn': 'Unpin', 'd.pinBtn': 'Pin', 'd.delete': 'Delete', 'd.confirmDelete': 'Delete the announcement "{0}"?',
        'd.loadError': 'Loading error: {0}', 'd.copied': 'Address copied', 'd.needText': 'Write at least a title or a message.', 'd.needAudience': 'Choose at least one recipient.',
        'd.done': 'Announcement published!', 'd.error': 'Error: {0}', 'd.confirmRegen': 'Regenerate the key? You will have to update the addresses in Seerr and Maintainerr.'
    };

    L.it = {
        quotes: ['«', '»'],
        announcements: 'Annunci', unreadTitle: 'Annunci ({0} da leggere)', readAll: 'Segna tutti come letti',
        empty: 'Nessun annuncio per ora.', now: 'adesso', notice: '📢 Avviso', untitled: 'Un nuovo titolo', more: ' e altri {0}',
        days: 'tra {0} giorni', days_one: 'tra 1 giorno', shortly: 'a breve', today: 'oggi',
        'toast.many': '🔔 {0} nuovi annunci: {1}', 'chat.title': 'Messaggi da {0}', 'chat.count': '{0} messaggi non letti',
        'movie.title': '🎬 Nuovo film disponibile', 'movie.msg': '{t} è appena stato aggiunto al catalogo.',
        'tv.title': '📺 Nuova serie disponibile', 'tv.msg': '{t} è appena stata aggiunta al catalogo.', seasons: ' Stagioni: {0}.',
        'added.title': '🗑️ In eliminazione',
        'added.msg_one': '{t} è stato aggiunto alla collezione{c}.', 'added.msg': '{n} titoli sono stati aggiunti alla collezione{c}: {t}.',
        'added.when_one': ' Verrà rimosso {d}.', 'added.when': ' Verranno rimossi {d}.',
        'soon.title': '⏰ Ultimi giorni per guardarlo',
        'soon.msg_one': '{t} verrà rimosso {d}. Guardalo finché puoi!', 'soon.msg': 'Questi titoli verranno rimossi {d}: {t}.',
        'handled.title': '👋 Titolo rimosso',
        'handled.msg_one': '{t} è stato rimosso dal catalogo.', 'handled.msg': 'Questi titoli sono stati rimossi dal catalogo: {t}.',
        'kept.title': '✅ Non verrà più eliminato',
        'kept.msg_one': '{t} è stato tolto dalla collezione{c} e resta nel catalogo.', 'kept.msg': 'Questi titoli restano nel catalogo: {t}.',
        'expiry.today': '⏳ Il tuo account scade oggi', 'expiry.tomorrow': '⏳ Il tuo account scade domani', 'expiry.title': '⏳ Il tuo account scade tra {0} giorni',
        'expiry.msg': 'Scadenza del tuo account Jellyfin: {0}. Se vuoi continuare a usarlo, contatta l\'amministratore per rinnovarlo.',

        'r.test': 'Test ricevuto correttamente: nessun annuncio creato.', 'r.disabled': 'Evento disattivato nelle impostazioni.', 'r.ignored': 'Evento ignorato.',
        'r.notitle': 'Nessun titolo trovato nel webhook.', 'r.needtext': 'Servono almeno "title" o "message".', 'r.badjson': 'JSON non valido',
        'r.duplicate': 'Duplicato, ignorato.', 'r.created': 'Annunci creati: {0}', 'r.updated': 'Annunci aggiornati: {0}', 'r.never': 'Mai eseguito', 'r.error': 'Errore: {0}',
        'r.jfaurl': 'Errore: indirizzo di jfa-go non valido', 'r.jfacred': 'Errore: mancano utente o password di jfa-go',
        'r.jfadenied': 'Errore: jfa-go ha rifiutato utente/password', 'r.jfatoken': 'Errore: jfa-go non ha restituito il token',
        'r.jfaok': 'OK: {0} utenti, {1} con scadenza, {2} avvisi nuovi, {3} rimossi',

        'd.intro': 'Annunci che gli utenti vedono nella campanella in alto.',
        'd.new': 'Nuovo annuncio', 'd.title': 'Titolo', 'd.titlePh': 'es. 🧩 Novità sul server', 'd.message': 'Messaggio', 'd.messagePh': 'es. Aggiunto il plugin JellyClip: ora potete creare clip dai film!',
        'd.link': 'Link (facoltativo)', 'd.linkHelp': 'Si apre quando l\'utente clicca l\'annuncio: https://… oppure #/details?id=…', 'd.image': 'Immagine (facoltativa)',
        'd.pin': 'Fissa in cima (non scade mai)', 'd.audience': 'Destinatari', 'd.all': 'Tutti gli utenti', 'd.some': 'Solo i destinatari scelti',
        'd.admins': 'Tutti gli amministratori', 'd.users': 'Utenti:', 'd.loading': 'Caricamento…', 'd.publishAll': 'Pubblica a tutti gli utenti', 'd.publishSome': 'Pubblica ai destinatari scelti',
        'd.published': 'Annunci pubblicati',
        'd.connect': 'Collegamento con Seerr e Maintainerr', 'd.connectHelp': 'Copia questi indirizzi nelle impostazioni Notifiche → Webhook dei due servizi (clicca per copiare). Se girano nello stesso stack Docker di Jellyfin puoi sostituire la parte iniziale con l\'indirizzo interno, es. http://jellyfin:8096',
        'd.evSeerr': '(evento "Media Available")', 'd.evMaint': '(eventi "Media Added to Collection", "Media About to be Handled", ecc.)', 'd.generic': 'Generico', 'd.evGeneric': '(per i tuoi script)',
        'd.regen': 'Rigenera chiave', 'd.hooks': 'Ultimi webhook ricevuti', 'd.noHooks': 'Nessuno ancora.',
        'd.settings': 'Impostazioni', 'd.sSeerr': '🎬 Film/serie aggiunto, quando una richiesta diventa disponibile',
        'd.sAdded': '🗑️ Titolo aggiunto alla collezione (es. "in eliminazione")', 'd.sSoon': '⏰ Promemoria "verrà rimosso tra N giorni"', 'd.sHandled': '👋 Titolo eliminato', 'd.sKept': '✅ Titolo tolto dalla collezione (resta nel catalogo)',
        'd.jfa': 'jfa-go – scadenza degli account', 'd.jfaHelp': 'Il plugin legge le scadenze da jfa-go e avvisa ogni utente, solo lui, qualche giorno prima che il suo account scada. Se l\'account viene rinnovato l\'avviso sparisce da solo.',
        'd.jfaOn': '⏳ Avvisa gli utenti della scadenza del loro account', 'd.jfaUrl': 'Indirizzo di jfa-go', 'd.jfaUrlHelp': 'Quello con cui Jellyfin raggiunge jfa-go (nella stessa rete Docker: http://nome-servizio:8056). Aggiungi il percorso base se ne usi uno.',
        'd.jfaUser': 'Utente amministratore di jfa-go', 'd.password': 'Password', 'd.jfaPassHelp': 'Le stesse credenziali con cui entri nella pagina admin di jfa-go (se jfa-go usa il login di Jellyfin, quelle del tuo utente admin Jellyfin).',
        'd.jfaDays': 'Avvisa quanti giorni prima (separati da virgola)', 'd.jfaLink': 'Link nell\'avviso (facoltativo)', 'd.jfaLinkHelp': 'Ad esempio la pagina "Il mio account" di jfa-go, dove l\'utente vede la sua scadenza.',
        'd.jfaEvery': 'Controlla ogni (minuti)', 'd.jfaLast': 'Ultimo controllo:', 'd.jfaNow': 'Salva e controlla ora',
        'd.tv': 'TV', 'd.sTv': '📺 Mostra gli annunci anche sulle app TV', 'd.tvHelp': 'Un breve avviso a schermo per le app senza la campanella, come Android TV. Mai durante la riproduzione.',
        'd.cleanup': 'Pulizia', 'd.retention': 'Cancella gli annunci non fissati dopo (giorni)', 'd.max': 'Numero massimo di annunci conservati', 'd.save': 'Salva impostazioni',
        'd.usersError': 'Impossibile caricare gli utenti.', 'd.adminsShort': 'amministratori', 'd.unknownUser': 'utente sconosciuto', 'd.manual': 'Manuale', 'd.none': 'Nessun annuncio pubblicato.',
        'd.readBy': 'letto da {0} utenti', 'd.readBy_one': 'letto da 1 utente', 'd.unpinBtn': 'Sblocca', 'd.pinBtn': 'Fissa', 'd.delete': 'Elimina', 'd.confirmDelete': 'Eliminare l\'annuncio "{0}"?',
        'd.loadError': 'Errore nel caricamento: {0}', 'd.copied': 'Indirizzo copiato', 'd.needText': 'Scrivi almeno un titolo o un messaggio.', 'd.needAudience': 'Scegli almeno un destinatario.',
        'd.done': 'Annuncio pubblicato!', 'd.error': 'Errore: {0}', 'd.confirmRegen': 'Rigenerare la chiave? Dovrai aggiornare gli indirizzi in Seerr e Maintainerr.'
    };

    L.es = {
        quotes: ['«', '»'],
        announcements: 'Anuncios', unreadTitle: 'Anuncios ({0} sin leer)', readAll: 'Marcar todo como leído',
        empty: 'No hay anuncios por ahora.', now: 'ahora', notice: '📢 Aviso', untitled: 'Un título nuevo', more: ' y {0} más',
        days: 'en {0} días', days_one: 'en 1 día', shortly: 'pronto', today: 'hoy',
        'toast.many': '🔔 {0} anuncios nuevos: {1}', 'chat.title': 'Mensajes de {0}', 'chat.count': '{0} mensajes sin leer',
        'movie.title': '🎬 Nueva película disponible', 'movie.msg': '{t} se acaba de añadir al catálogo.',
        'tv.title': '📺 Nueva serie disponible', 'tv.msg': '{t} se acaba de añadir al catálogo.', seasons: ' Temporadas: {0}.',
        'added.title': '🗑️ Próxima eliminación',
        'added.msg_one': '{t} se ha añadido a la colección{c}.', 'added.msg': 'Se han añadido {n} títulos a la colección{c}: {t}.',
        'added.when_one': ' Se eliminará {d}.', 'added.when': ' Se eliminarán {d}.',
        'soon.title': '⏰ Últimos días para verlo',
        'soon.msg_one': '{t} se eliminará {d}. ¡Aprovecha para verlo!', 'soon.msg': 'Estos títulos se eliminarán {d}: {t}.',
        'handled.title': '👋 Título eliminado',
        'handled.msg_one': '{t} se ha eliminado del catálogo.', 'handled.msg': 'Estos títulos se han eliminado del catálogo: {t}.',
        'kept.title': '✅ Ya no se eliminará',
        'kept.msg_one': '{t} se ha quitado de la colección{c} y sigue en el catálogo.', 'kept.msg': 'Estos títulos siguen en el catálogo: {t}.',
        'expiry.today': '⏳ Tu cuenta caduca hoy', 'expiry.tomorrow': '⏳ Tu cuenta caduca mañana', 'expiry.title': '⏳ Tu cuenta caduca en {0} días',
        'expiry.msg': 'Caducidad de tu cuenta de Jellyfin: {0}. Si quieres seguir usándola, pide al administrador que la renueve.',

        'r.test': 'Prueba recibida correctamente: no se ha creado ningún anuncio.', 'r.disabled': 'Evento desactivado en los ajustes.', 'r.ignored': 'Evento ignorado.',
        'r.notitle': 'No se ha encontrado ningún título en el webhook.', 'r.needtext': 'Se necesita al menos "title" o "message".', 'r.badjson': 'JSON no válido',
        'r.duplicate': 'Duplicado, ignorado.', 'r.created': 'Anuncios creados: {0}', 'r.updated': 'Anuncios actualizados: {0}', 'r.never': 'Nunca ejecutado', 'r.error': 'Error: {0}',
        'r.jfaurl': 'Error: dirección de jfa-go no válida', 'r.jfacred': 'Error: falta el usuario o la contraseña de jfa-go',
        'r.jfadenied': 'Error: jfa-go ha rechazado el usuario o la contraseña', 'r.jfatoken': 'Error: jfa-go no ha devuelto el token',
        'r.jfaok': 'OK: {0} usuarios, {1} con caducidad, {2} avisos nuevos, {3} eliminados',

        'd.intro': 'Anuncios que los usuarios ven en la campana de la barra superior.',
        'd.new': 'Nuevo anuncio', 'd.title': 'Título', 'd.titlePh': 'p. ej. 🧩 Novedades en el servidor', 'd.message': 'Mensaje', 'd.messagePh': 'p. ej. Añadido el plugin JellyClip: ¡ya podéis crear clips de las películas!',
        'd.link': 'Enlace (opcional)', 'd.linkHelp': 'Se abre cuando el usuario hace clic en el anuncio: https://… o #/details?id=…', 'd.image': 'Imagen (opcional)',
        'd.pin': 'Fijar arriba (no caduca nunca)', 'd.audience': 'Destinatarios', 'd.all': 'Todos los usuarios', 'd.some': 'Solo los destinatarios elegidos',
        'd.admins': 'Todos los administradores', 'd.users': 'Usuarios:', 'd.loading': 'Cargando…', 'd.publishAll': 'Publicar para todos los usuarios', 'd.publishSome': 'Publicar para los destinatarios elegidos',
        'd.published': 'Anuncios publicados',
        'd.connect': 'Conexión con Seerr y Maintainerr', 'd.connectHelp': 'Copia estas direcciones en los ajustes Notificaciones → Webhook de los dos servicios (haz clic para copiar). Si están en el mismo stack de Docker que Jellyfin, puedes sustituir la primera parte por la dirección interna, p. ej. http://jellyfin:8096',
        'd.evSeerr': '(evento "Media Available")', 'd.evMaint': '(eventos "Media Added to Collection", "Media About to be Handled", etc.)', 'd.generic': 'Genérico', 'd.evGeneric': '(para tus propios scripts)',
        'd.regen': 'Regenerar clave', 'd.hooks': 'Últimos webhooks recibidos', 'd.noHooks': 'Ninguno todavía.',
        'd.settings': 'Ajustes', 'd.sSeerr': '🎬 Película/serie añadida, cuando una solicitud está disponible',
        'd.sAdded': '🗑️ Título añadido a la colección (p. ej. "próxima eliminación")', 'd.sSoon': '⏰ Recordatorio "se eliminará en N días"', 'd.sHandled': '👋 Título eliminado', 'd.sKept': '✅ Título quitado de la colección (sigue en el catálogo)',
        'd.jfa': 'jfa-go – caducidad de las cuentas', 'd.jfaHelp': 'El plugin lee las fechas de caducidad de jfa-go y avisa a cada usuario, en privado, unos días antes de que caduque su cuenta. Si la cuenta se renueva, el aviso desaparece solo.',
        'd.jfaOn': '⏳ Avisar a los usuarios de la caducidad de su cuenta', 'd.jfaUrl': 'Dirección de jfa-go', 'd.jfaUrlHelp': 'La que usa Jellyfin para llegar a jfa-go (en la misma red de Docker: http://nombre-del-servicio:8056). Añade la ruta base si usas una.',
        'd.jfaUser': 'Usuario administrador de jfa-go', 'd.password': 'Contraseña', 'd.jfaPassHelp': 'Las mismas credenciales con las que entras en la página de administración de jfa-go (si jfa-go usa el inicio de sesión de Jellyfin, las de tu administrador de Jellyfin).',
        'd.jfaDays': 'Cuántos días antes avisar (separados por comas)', 'd.jfaLink': 'Enlace en el aviso (opcional)', 'd.jfaLinkHelp': 'Por ejemplo, la página "Mi cuenta" de jfa-go, donde el usuario ve su caducidad.',
        'd.jfaEvery': 'Comprobar cada (minutos)', 'd.jfaLast': 'Última comprobación:', 'd.jfaNow': 'Guardar y comprobar ahora',
        'd.tv': 'TV', 'd.sTv': '📺 Mostrar los anuncios también en las apps de TV', 'd.tvHelp': 'Un breve aviso en pantalla para las apps sin la campana, como Android TV. Nunca durante la reproducción.',
        'd.cleanup': 'Limpieza', 'd.retention': 'Eliminar los anuncios no fijados después de (días)', 'd.max': 'Número máximo de anuncios guardados', 'd.save': 'Guardar ajustes',
        'd.usersError': 'No se pueden cargar los usuarios.', 'd.adminsShort': 'administradores', 'd.unknownUser': 'usuario desconocido', 'd.manual': 'Manual', 'd.none': 'No hay anuncios publicados.',
        'd.readBy': 'leído por {0} usuarios', 'd.readBy_one': 'leído por 1 usuario', 'd.unpinBtn': 'Desfijar', 'd.pinBtn': 'Fijar', 'd.delete': 'Eliminar', 'd.confirmDelete': '¿Eliminar el anuncio "{0}"?',
        'd.loadError': 'Error al cargar: {0}', 'd.copied': 'Dirección copiada', 'd.needText': 'Escribe al menos un título o un mensaje.', 'd.needAudience': 'Elige al menos un destinatario.',
        'd.done': '¡Anuncio publicado!', 'd.error': 'Error: {0}', 'd.confirmRegen': '¿Regenerar la clave? Tendrás que actualizar las direcciones en Seerr y Maintainerr.'
    };

    L.fr = {
        quotes: ['« ', ' »'],
        announcements: 'Annonces', unreadTitle: 'Annonces ({0} non lues)', readAll: 'Tout marquer comme lu',
        empty: 'Aucune annonce pour le moment.', now: 'à l\'instant', notice: '📢 Avis', untitled: 'Un nouveau titre', more: ' et {0} autres',
        days: 'dans {0} jours', days_one: 'dans 1 jour', shortly: 'bientôt', today: 'aujourd\'hui',
        'toast.many': '🔔 {0} nouvelles annonces : {1}', 'chat.title': 'Messages de {0}', 'chat.count': '{0} messages non lus',
        'movie.title': '🎬 Nouveau film disponible', 'movie.msg': '{t} vient d\'être ajouté au catalogue.',
        'tv.title': '📺 Nouvelle série disponible', 'tv.msg': '{t} vient d\'être ajoutée au catalogue.', seasons: ' Saisons : {0}.',
        'added.title': '🗑️ Bientôt supprimé',
        'added.msg_one': '{t} a été ajouté à la collection{c}.', 'added.msg': '{n} titres ont été ajoutés à la collection{c} : {t}.',
        'added.when_one': ' Il sera supprimé {d}.', 'added.when': ' Ils seront supprimés {d}.',
        'soon.title': '⏰ Derniers jours pour le regarder',
        'soon.msg_one': '{t} sera supprimé {d}. Regardez-le tant que c\'est possible !', 'soon.msg': 'Ces titres seront supprimés {d} : {t}.',
        'handled.title': '👋 Titre supprimé',
        'handled.msg_one': '{t} a été supprimé du catalogue.', 'handled.msg': 'Ces titres ont été supprimés du catalogue : {t}.',
        'kept.title': '✅ Ne sera plus supprimé',
        'kept.msg_one': '{t} a été retiré de la collection{c} et reste dans le catalogue.', 'kept.msg': 'Ces titres restent dans le catalogue : {t}.',
        'expiry.today': '⏳ Votre compte expire aujourd\'hui', 'expiry.tomorrow': '⏳ Votre compte expire demain', 'expiry.title': '⏳ Votre compte expire dans {0} jours',
        'expiry.msg': 'Expiration de votre compte Jellyfin : {0}. Pour continuer à l\'utiliser, demandez à l\'administrateur de le renouveler.',

        'r.test': 'Test bien reçu : aucune annonce créée.', 'r.disabled': 'Événement désactivé dans les paramètres.', 'r.ignored': 'Événement ignoré.',
        'r.notitle': 'Aucun titre trouvé dans le webhook.', 'r.needtext': 'Il faut au moins "title" ou "message".', 'r.badjson': 'JSON non valide',
        'r.duplicate': 'Doublon, ignoré.', 'r.created': 'Annonces créées : {0}', 'r.updated': 'Annonces mises à jour : {0}', 'r.never': 'Jamais exécutée', 'r.error': 'Erreur : {0}',
        'r.jfaurl': 'Erreur : adresse de jfa-go non valide', 'r.jfacred': 'Erreur : identifiant ou mot de passe jfa-go manquant',
        'r.jfadenied': 'Erreur : jfa-go a refusé l\'identifiant ou le mot de passe', 'r.jfatoken': 'Erreur : jfa-go n\'a pas renvoyé de jeton',
        'r.jfaok': 'OK : {0} utilisateurs, {1} avec une date d\'expiration, {2} nouveaux rappels, {3} supprimés',

        'd.intro': 'Annonces que les utilisateurs voient dans la cloche de la barre supérieure.',
        'd.new': 'Nouvelle annonce', 'd.title': 'Titre', 'd.titlePh': 'ex. 🧩 Nouveautés sur le serveur', 'd.message': 'Message', 'd.messagePh': 'ex. Plugin JellyClip ajouté : vous pouvez créer des extraits de films !',
        'd.link': 'Lien (facultatif)', 'd.linkHelp': 'S\'ouvre quand l\'utilisateur clique sur l\'annonce : https://… ou #/details?id=…', 'd.image': 'Image (facultative)',
        'd.pin': 'Épingler en haut (n\'expire jamais)', 'd.audience': 'Destinataires', 'd.all': 'Tous les utilisateurs', 'd.some': 'Seulement les destinataires choisis',
        'd.admins': 'Tous les administrateurs', 'd.users': 'Utilisateurs :', 'd.loading': 'Chargement…', 'd.publishAll': 'Publier pour tous les utilisateurs', 'd.publishSome': 'Publier pour les destinataires choisis',
        'd.published': 'Annonces publiées',
        'd.connect': 'Connexion avec Seerr et Maintainerr', 'd.connectHelp': 'Copiez ces adresses dans les paramètres Notifications → Webhook des deux services (cliquez pour copier). S\'ils tournent dans la même stack Docker que Jellyfin, vous pouvez remplacer le début par l\'adresse interne, ex. http://jellyfin:8096',
        'd.evSeerr': '(événement "Media Available")', 'd.evMaint': '(événements "Media Added to Collection", "Media About to be Handled", etc.)', 'd.generic': 'Générique', 'd.evGeneric': '(pour vos propres scripts)',
        'd.regen': 'Régénérer la clé', 'd.hooks': 'Derniers webhooks reçus', 'd.noHooks': 'Aucun pour le moment.',
        'd.settings': 'Paramètres', 'd.sSeerr': '🎬 Film/série ajouté, quand une demande devient disponible',
        'd.sAdded': '🗑️ Titre ajouté à la collection (ex. "bientôt supprimé")', 'd.sSoon': '⏰ Rappel "sera supprimé dans N jours"', 'd.sHandled': '👋 Titre supprimé', 'd.sKept': '✅ Titre retiré de la collection (reste dans le catalogue)',
        'd.jfa': 'jfa-go – expiration des comptes', 'd.jfaHelp': 'Le plugin lit les dates d\'expiration dans jfa-go et prévient chaque utilisateur, en privé, quelques jours avant l\'expiration de son compte. Si le compte est renouvelé, le rappel disparaît tout seul.',
        'd.jfaOn': '⏳ Prévenir les utilisateurs de l\'expiration de leur compte', 'd.jfaUrl': 'Adresse de jfa-go', 'd.jfaUrlHelp': 'Celle que Jellyfin utilise pour joindre jfa-go (dans le même réseau Docker : http://nom-du-service:8056). Ajoutez le chemin de base si vous en utilisez un.',
        'd.jfaUser': 'Identifiant administrateur de jfa-go', 'd.password': 'Mot de passe', 'd.jfaPassHelp': 'Les mêmes identifiants que pour la page d\'administration de jfa-go (si jfa-go utilise la connexion Jellyfin, ceux de votre administrateur Jellyfin).',
        'd.jfaDays': 'Nombre de jours avant l\'expiration (séparés par des virgules)', 'd.jfaLink': 'Lien dans le rappel (facultatif)', 'd.jfaLinkHelp': 'Par exemple la page "Mon compte" de jfa-go, où l\'utilisateur voit sa date d\'expiration.',
        'd.jfaEvery': 'Vérifier toutes les (minutes)', 'd.jfaLast': 'Dernière vérification :', 'd.jfaNow': 'Enregistrer et vérifier maintenant',
        'd.tv': 'TV', 'd.sTv': '📺 Afficher aussi les annonces sur les applis TV', 'd.tvHelp': 'Un court message à l\'écran pour les applis sans la cloche, comme Android TV. Jamais pendant la lecture.',
        'd.cleanup': 'Nettoyage', 'd.retention': 'Supprimer les annonces non épinglées après (jours)', 'd.max': 'Nombre maximal d\'annonces conservées', 'd.save': 'Enregistrer les paramètres',
        'd.usersError': 'Impossible de charger les utilisateurs.', 'd.adminsShort': 'administrateurs', 'd.unknownUser': 'utilisateur inconnu', 'd.manual': 'Manuelle', 'd.none': 'Aucune annonce publiée.',
        'd.readBy': 'lue par {0} utilisateurs', 'd.readBy_one': 'lue par 1 utilisateur', 'd.unpinBtn': 'Désépingler', 'd.pinBtn': 'Épingler', 'd.delete': 'Supprimer', 'd.confirmDelete': 'Supprimer l\'annonce "{0}" ?',
        'd.loadError': 'Erreur de chargement : {0}', 'd.copied': 'Adresse copiée', 'd.needText': 'Écrivez au moins un titre ou un message.', 'd.needAudience': 'Choisissez au moins un destinataire.',
        'd.done': 'Annonce publiée !', 'd.error': 'Erreur : {0}', 'd.confirmRegen': 'Régénérer la clé ? Vous devrez mettre à jour les adresses dans Seerr et Maintainerr.'
    };

    L.de = {
        quotes: ['„', '“'],
        announcements: 'Ankündigungen', unreadTitle: 'Ankündigungen ({0} ungelesen)', readAll: 'Alle als gelesen markieren',
        empty: 'Noch keine Ankündigungen.', now: 'gerade eben', notice: '📢 Hinweis', untitled: 'Ein neuer Titel', more: ' und {0} weitere',
        days: 'in {0} Tagen', days_one: 'in 1 Tag', shortly: 'in Kürze', today: 'heute',
        'toast.many': '🔔 {0} neue Ankündigungen: {1}', 'chat.title': 'Nachrichten von {0}', 'chat.count': '{0} ungelesene Nachrichten',
        'movie.title': '🎬 Neuer Film verfügbar', 'movie.msg': '{t} wurde gerade zur Bibliothek hinzugefügt.',
        'tv.title': '📺 Neue Serie verfügbar', 'tv.msg': '{t} wurde gerade zur Bibliothek hinzugefügt.', seasons: ' Staffeln: {0}.',
        'added.title': '🗑️ Wird bald entfernt',
        'added.msg_one': '{t} wurde zur Sammlung{c} hinzugefügt.', 'added.msg': '{n} Titel wurden zur Sammlung{c} hinzugefügt: {t}.',
        'added.when_one': ' Der Titel wird {d} entfernt.', 'added.when': ' Sie werden {d} entfernt.',
        'soon.title': '⏰ Letzte Tage zum Anschauen',
        'soon.msg_one': '{t} wird {d} entfernt. Jetzt noch anschauen!', 'soon.msg': 'Diese Titel werden {d} entfernt: {t}.',
        'handled.title': '👋 Titel entfernt',
        'handled.msg_one': '{t} wurde aus der Bibliothek entfernt.', 'handled.msg': 'Diese Titel wurden aus der Bibliothek entfernt: {t}.',
        'kept.title': '✅ Wird nicht mehr entfernt',
        'kept.msg_one': '{t} wurde aus der Sammlung{c} genommen und bleibt in der Bibliothek.', 'kept.msg': 'Diese Titel bleiben in der Bibliothek: {t}.',
        'expiry.today': '⏳ Dein Konto läuft heute ab', 'expiry.tomorrow': '⏳ Dein Konto läuft morgen ab', 'expiry.title': '⏳ Dein Konto läuft in {0} Tagen ab',
        'expiry.msg': 'Ablauf deines Jellyfin-Kontos: {0}. Wenn du es weiter nutzen möchtest, bitte den Administrator um eine Verlängerung.',

        'r.test': 'Test erfolgreich empfangen: keine Ankündigung erstellt.', 'r.disabled': 'Ereignis in den Einstellungen deaktiviert.', 'r.ignored': 'Ereignis ignoriert.',
        'r.notitle': 'Kein Titel im Webhook gefunden.', 'r.needtext': 'Mindestens "title" oder "message" ist erforderlich.', 'r.badjson': 'Ungültiges JSON',
        'r.duplicate': 'Duplikat, ignoriert.', 'r.created': 'Erstellte Ankündigungen: {0}', 'r.updated': 'Ankündigungen aktualisiert: {0}', 'r.never': 'Noch nie ausgeführt', 'r.error': 'Fehler: {0}',
        'r.jfaurl': 'Fehler: ungültige jfa-go-Adresse', 'r.jfacred': 'Fehler: Benutzername oder Passwort für jfa-go fehlt',
        'r.jfadenied': 'Fehler: jfa-go hat Benutzername/Passwort abgelehnt', 'r.jfatoken': 'Fehler: jfa-go hat kein Token zurückgegeben',
        'r.jfaok': 'OK: {0} Benutzer, {1} mit Ablaufdatum, {2} neue Erinnerungen, {3} entfernt',

        'd.intro': 'Ankündigungen, die Benutzer über die Glocke in der oberen Leiste sehen.',
        'd.new': 'Neue Ankündigung', 'd.title': 'Titel', 'd.titlePh': 'z. B. 🧩 Neues auf dem Server', 'd.message': 'Nachricht', 'd.messagePh': 'z. B. JellyClip-Plugin hinzugefügt: Ihr könnt jetzt Clips aus Filmen erstellen!',
        'd.link': 'Link (optional)', 'd.linkHelp': 'Wird beim Klick auf die Ankündigung geöffnet: https://… oder #/details?id=…', 'd.image': 'Bild (optional)',
        'd.pin': 'Oben anheften (läuft nie ab)', 'd.audience': 'Empfänger', 'd.all': 'Alle Benutzer', 'd.some': 'Nur ausgewählte Empfänger',
        'd.admins': 'Alle Administratoren', 'd.users': 'Benutzer:', 'd.loading': 'Wird geladen…', 'd.publishAll': 'Für alle Benutzer veröffentlichen', 'd.publishSome': 'Für ausgewählte Empfänger veröffentlichen',
        'd.published': 'Veröffentlichte Ankündigungen',
        'd.connect': 'Verbindung mit Seerr und Maintainerr', 'd.connectHelp': 'Kopiere diese Adressen in die Einstellungen Benachrichtigungen → Webhook der beiden Dienste (zum Kopieren anklicken). Laufen sie im selben Docker-Stack wie Jellyfin, kannst du den Anfang durch die interne Adresse ersetzen, z. B. http://jellyfin:8096',
        'd.evSeerr': '(Ereignis "Media Available")', 'd.evMaint': '(Ereignisse "Media Added to Collection", "Media About to be Handled" usw.)', 'd.generic': 'Allgemein', 'd.evGeneric': '(für eigene Skripte)',
        'd.regen': 'Schlüssel neu erzeugen', 'd.hooks': 'Zuletzt empfangene Webhooks', 'd.noHooks': 'Noch keine.',
        'd.settings': 'Einstellungen', 'd.sSeerr': '🎬 Film/Serie hinzugefügt, wenn eine Anfrage verfügbar wird',
        'd.sAdded': '🗑️ Titel zur Sammlung hinzugefügt (z. B. "wird bald entfernt")', 'd.sSoon': '⏰ Erinnerung "wird in N Tagen entfernt"', 'd.sHandled': '👋 Titel gelöscht', 'd.sKept': '✅ Titel aus der Sammlung genommen (bleibt in der Bibliothek)',
        'd.jfa': 'jfa-go – Ablauf der Konten', 'd.jfaHelp': 'Das Plugin liest die Ablaufdaten aus jfa-go und erinnert jeden Benutzer privat einige Tage vor Ablauf seines Kontos. Wird das Konto verlängert, verschwindet die Erinnerung von selbst.',
        'd.jfaOn': '⏳ Benutzer an den Ablauf ihres Kontos erinnern', 'd.jfaUrl': 'Adresse von jfa-go', 'd.jfaUrlHelp': 'Die Adresse, unter der Jellyfin jfa-go erreicht (im selben Docker-Netzwerk: http://dienstname:8056). Füge den Basispfad hinzu, falls du einen verwendest.',
        'd.jfaUser': 'Administrator-Benutzername von jfa-go', 'd.password': 'Passwort', 'd.jfaPassHelp': 'Dieselben Zugangsdaten wie für die jfa-go-Adminseite (falls jfa-go die Jellyfin-Anmeldung nutzt, die deines Jellyfin-Administrators).',
        'd.jfaDays': 'Wie viele Tage vorher erinnern (durch Kommas getrennt)', 'd.jfaLink': 'Link in der Erinnerung (optional)', 'd.jfaLinkHelp': 'Zum Beispiel die Seite "Mein Konto" von jfa-go, auf der Benutzer ihr Ablaufdatum sehen.',
        'd.jfaEvery': 'Prüfen alle (Minuten)', 'd.jfaLast': 'Letzte Prüfung:', 'd.jfaNow': 'Speichern und jetzt prüfen',
        'd.tv': 'TV', 'd.sTv': '📺 Ankündigungen auch in TV-Apps anzeigen', 'd.tvHelp': 'Ein kurzer Hinweis auf dem Bildschirm für Apps ohne Glocke, z. B. Android TV. Nie während der Wiedergabe.',
        'd.cleanup': 'Bereinigung', 'd.retention': 'Nicht angeheftete Ankündigungen löschen nach (Tagen)', 'd.max': 'Maximale Anzahl gespeicherter Ankündigungen', 'd.save': 'Einstellungen speichern',
        'd.usersError': 'Benutzer können nicht geladen werden.', 'd.adminsShort': 'Administratoren', 'd.unknownUser': 'unbekannter Benutzer', 'd.manual': 'Manuell', 'd.none': 'Keine Ankündigungen veröffentlicht.',
        'd.readBy': 'von {0} Benutzern gelesen', 'd.readBy_one': 'von 1 Benutzer gelesen', 'd.unpinBtn': 'Lösen', 'd.pinBtn': 'Anheften', 'd.delete': 'Löschen', 'd.confirmDelete': 'Ankündigung "{0}" löschen?',
        'd.loadError': 'Fehler beim Laden: {0}', 'd.copied': 'Adresse kopiert', 'd.needText': 'Gib mindestens einen Titel oder eine Nachricht ein.', 'd.needAudience': 'Wähle mindestens einen Empfänger.',
        'd.done': 'Ankündigung veröffentlicht!', 'd.error': 'Fehler: {0}', 'd.confirmRegen': 'Schlüssel neu erzeugen? Du musst dann die Adressen in Seerr und Maintainerr aktualisieren.'
    };

    L.pt = {
        quotes: ['“', '”'],
        announcements: 'Avisos', unreadTitle: 'Avisos ({0} não lidos)', readAll: 'Marcar tudo como lido',
        empty: 'Ainda não há avisos.', now: 'agora mesmo', notice: '📢 Aviso', untitled: 'Um novo título', more: ' e mais {0}',
        days: 'em {0} dias', days_one: 'em 1 dia', shortly: 'em breve', today: 'hoje',
        'toast.many': '🔔 {0} avisos novos: {1}', 'chat.title': 'Mensagens de {0}', 'chat.count': '{0} mensagens não lidas',
        'movie.title': '🎬 Novo filme disponível', 'movie.msg': '{t} acaba de ser adicionado ao catálogo.',
        'tv.title': '📺 Nova série disponível', 'tv.msg': '{t} acaba de ser adicionada ao catálogo.', seasons: ' Temporadas: {0}.',
        'added.title': '🗑️ Será removido em breve',
        'added.msg_one': '{t} foi adicionado à coleção{c}.', 'added.msg': '{n} títulos foram adicionados à coleção{c}: {t}.',
        'added.when_one': ' Será removido {d}.', 'added.when': ' Serão removidos {d}.',
        'soon.title': '⏰ Últimos dias para assistir',
        'soon.msg_one': '{t} será removido {d}. Aproveite para assistir!', 'soon.msg': 'Estes títulos serão removidos {d}: {t}.',
        'handled.title': '👋 Título removido',
        'handled.msg_one': '{t} foi removido do catálogo.', 'handled.msg': 'Estes títulos foram removidos do catálogo: {t}.',
        'kept.title': '✅ Não será mais removido',
        'kept.msg_one': '{t} foi retirado da coleção{c} e continua no catálogo.', 'kept.msg': 'Estes títulos continuam no catálogo: {t}.',
        'expiry.today': '⏳ Sua conta expira hoje', 'expiry.tomorrow': '⏳ Sua conta expira amanhã', 'expiry.title': '⏳ Sua conta expira em {0} dias',
        'expiry.msg': 'Validade da sua conta Jellyfin: {0}. Para continuar a usá-la, peça ao administrador para renová-la.',

        'r.test': 'Teste recebido com sucesso: nenhum aviso criado.', 'r.disabled': 'Evento desativado nas configurações.', 'r.ignored': 'Evento ignorado.',
        'r.notitle': 'Nenhum título encontrado no webhook.', 'r.needtext': 'É necessário pelo menos "title" ou "message".', 'r.badjson': 'JSON inválido',
        'r.duplicate': 'Duplicado, ignorado.', 'r.created': 'Avisos criados: {0}', 'r.updated': 'Anúncios atualizados: {0}', 'r.never': 'Nunca executado', 'r.error': 'Erro: {0}',
        'r.jfaurl': 'Erro: endereço do jfa-go inválido', 'r.jfacred': 'Erro: falta o usuário ou a senha do jfa-go',
        'r.jfadenied': 'Erro: o jfa-go recusou o usuário ou a senha', 'r.jfatoken': 'Erro: o jfa-go não devolveu o token',
        'r.jfaok': 'OK: {0} usuários, {1} com validade, {2} novos lembretes, {3} removidos',

        'd.intro': 'Avisos que os usuários veem no sino da barra superior.',
        'd.new': 'Novo aviso', 'd.title': 'Título', 'd.titlePh': 'ex.: 🧩 Novidades no servidor', 'd.message': 'Mensagem', 'd.messagePh': 'ex.: Plugin JellyClip adicionado: agora é possível criar clipes dos filmes!',
        'd.link': 'Link (opcional)', 'd.linkHelp': 'Abre quando o usuário clica no aviso: https://… ou #/details?id=…', 'd.image': 'Imagem (opcional)',
        'd.pin': 'Fixar no topo (nunca expira)', 'd.audience': 'Destinatários', 'd.all': 'Todos os usuários', 'd.some': 'Apenas os destinatários escolhidos',
        'd.admins': 'Todos os administradores', 'd.users': 'Usuários:', 'd.loading': 'Carregando…', 'd.publishAll': 'Publicar para todos os usuários', 'd.publishSome': 'Publicar para os destinatários escolhidos',
        'd.published': 'Avisos publicados',
        'd.connect': 'Conexão com Seerr e Maintainerr', 'd.connectHelp': 'Copie estes endereços para as configurações Notificações → Webhook dos dois serviços (clique para copiar). Se estiverem na mesma stack Docker do Jellyfin, você pode trocar a parte inicial pelo endereço interno, ex.: http://jellyfin:8096',
        'd.evSeerr': '(evento "Media Available")', 'd.evMaint': '(eventos "Media Added to Collection", "Media About to be Handled", etc.)', 'd.generic': 'Genérico', 'd.evGeneric': '(para os seus scripts)',
        'd.regen': 'Gerar nova chave', 'd.hooks': 'Últimos webhooks recebidos', 'd.noHooks': 'Nenhum ainda.',
        'd.settings': 'Configurações', 'd.sSeerr': '🎬 Filme/série adicionado, quando um pedido fica disponível',
        'd.sAdded': '🗑️ Título adicionado à coleção (ex.: "será removido em breve")', 'd.sSoon': '⏰ Lembrete "será removido em N dias"', 'd.sHandled': '👋 Título excluído', 'd.sKept': '✅ Título retirado da coleção (continua no catálogo)',
        'd.jfa': 'jfa-go – validade das contas', 'd.jfaHelp': 'O plugin lê as datas de validade do jfa-go e avisa cada usuário, em particular, alguns dias antes de a conta expirar. Se a conta for renovada, o aviso desaparece sozinho.',
        'd.jfaOn': '⏳ Avisar os usuários quando a conta estiver para expirar', 'd.jfaUrl': 'Endereço do jfa-go', 'd.jfaUrlHelp': 'O endereço que o Jellyfin usa para acessar o jfa-go (na mesma rede Docker: http://nome-do-servico:8056). Adicione o caminho base, se usar um.',
        'd.jfaUser': 'Usuário administrador do jfa-go', 'd.password': 'Senha', 'd.jfaPassHelp': 'As mesmas credenciais da página de administração do jfa-go (se o jfa-go usar o login do Jellyfin, as do seu administrador do Jellyfin).',
        'd.jfaDays': 'Quantos dias antes avisar (separados por vírgula)', 'd.jfaLink': 'Link no aviso (opcional)', 'd.jfaLinkHelp': 'Por exemplo, a página "Minha conta" do jfa-go, onde o usuário vê a validade.',
        'd.jfaEvery': 'Verificar a cada (minutos)', 'd.jfaLast': 'Última verificação:', 'd.jfaNow': 'Salvar e verificar agora',
        'd.tv': 'TV', 'd.sTv': '📺 Mostrar os avisos também nos apps de TV', 'd.tvHelp': 'Um breve aviso na tela para apps sem o sino, como o Android TV. Nunca durante a reprodução.',
        'd.cleanup': 'Limpeza', 'd.retention': 'Excluir os avisos não fixados após (dias)', 'd.max': 'Número máximo de avisos guardados', 'd.save': 'Salvar configurações',
        'd.usersError': 'Não foi possível carregar os usuários.', 'd.adminsShort': 'administradores', 'd.unknownUser': 'usuário desconhecido', 'd.manual': 'Manual', 'd.none': 'Nenhum aviso publicado.',
        'd.readBy': 'lido por {0} usuários', 'd.readBy_one': 'lido por 1 usuário', 'd.unpinBtn': 'Desafixar', 'd.pinBtn': 'Fixar', 'd.delete': 'Excluir', 'd.confirmDelete': 'Excluir o aviso "{0}"?',
        'd.loadError': 'Erro ao carregar: {0}', 'd.copied': 'Endereço copiado', 'd.needText': 'Escreva pelo menos um título ou uma mensagem.', 'd.needAudience': 'Escolha pelo menos um destinatário.',
        'd.done': 'Aviso publicado!', 'd.error': 'Erro: {0}', 'd.confirmRegen': 'Gerar uma nova chave? Será necessário atualizar os endereços no Seerr e no Maintainerr.'
    };

    // Lingua scelta dall'utente in Jellyfin: la web UI la scrive in <html lang="…">.
    function culture() {
        return String(document.documentElement.getAttribute('lang') || navigator.language || 'en').replace(/_/g, '-');
    }

    function lang() {
        var base = culture().split('-')[0].toLowerCase();
        return Object.prototype.hasOwnProperty.call(L, base) ? base : 'en';
    }

    // Per date e orari: variante regionale (es. en-GB) se la lingua è tradotta, altrimenti inglese come i testi.
    function locale() {
        var c = culture();
        if (c.split('-')[0].toLowerCase() !== lang()) return 'en';
        try { new Date().toLocaleDateString(c); return c; } catch (e) { return lang(); }
    }

    function raw(key) {
        var v = L[lang()][key];
        return v != null ? v : L.en[key];
    }

    function fill(text, values) {
        return String(text).replace(/\{(\w+)\}/g, function (m, k) {
            return values && values[k] != null ? String(values[k]) : m;
        });
    }

    // t('chiave', a, b) sostituisce {0} con a, {1} con b.
    function t(key) {
        var v = raw(key);
        return v == null ? key : fill(v, Array.prototype.slice.call(arguments, 1));
    }

    // Come t, ma con la forma singolare quando n è 1.
    function tn(key, n) {
        return n === 1 && raw(key + '_one') != null ? t(key + '_one', n) : t(key, n);
    }

    function parseDate(iso) {
        return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : iso + 'Z');
    }

    function quote(s) {
        var q = raw('quotes');
        return q[0] + s + q[1];
    }

    // Giorni di calendario da oggi alla data (negativi se è passata).
    function calendarDays(date) {
        var now = new Date();
        var a = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
        var b = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
        return Math.round((b - a) / 86400000);
    }

    // Quando verrà eliminato un titolo: i giorni di Maintainerr si contano dalla data dell'avviso.
    function deletionDay(a, createdAt) {
        if (!(a.days > 0)) return t('shortly');
        var date = new Date((createdAt ? parseDate(createdAt) : new Date()).getTime() + a.days * 86400000);
        var left = calendarDays(date);
        if (left <= 0) return t(left === 0 ? 'today' : 'shortly');
        return tn('days', left) + ' (' + date.toLocaleDateString(locale(), { day: 'numeric', month: 'long' }) + ')';
    }

    // Titolo e messaggio di un annuncio nella lingua dell'utente. Gli annunci manuali restano come sono stati scritti.
    function announcement(item) {
        var a = item.auto;
        if (!a || raw(a.key + '.title') == null) {
            return { title: item.title || t('notice'), message: item.message || '' };
        }

        if (a.key === 'expiry') {
            var date = new Date(a.expiry * 1000);
            var days = calendarDays(date);
            return {
                title: days <= 0 ? t('expiry.today') : days === 1 ? t('expiry.tomorrow') : t('expiry.title', days),
                message: t('expiry.msg', date.toLocaleString(locale(), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))
            };
        }

        var titles = a.titles || [];
        var names = titles.length ? titles.map(quote).join(', ') : t('untitled');
        if (titles.length && a.count > titles.length) names += t('more', a.count - titles.length);
        var one = a.count <= 1;
        function pick(key) {
            var v = one ? raw(key + '_one') : null;
            return fill(v != null ? v : raw(key), {
                t: names,
                n: a.count,
                c: a.collection ? ' ' + quote(a.collection) : '',
                d: deletionDay(a, item.createdAt)
            });
        }
        var message = pick(a.key + '.msg');
        if (a.key === 'added' && a.days > 0) message += pick('added.when');
        if (a.key === 'tv' && a.seasons) message += t('seasons', a.seasons);
        return { title: t(a.key + '.title'), message: message };
    }

    // Esito di webhook/jfa-go: tradotto se c'è il codice, altrimenti il testo salvato dalle versioni precedenti.
    function outcome(o) {
        if (!o || !o.resultKey || raw('r.' + o.resultKey) == null) return (o && o.result) || '–';
        return fill(raw('r.' + o.resultKey), o.resultArgs || []);
    }

    function timeAgo(iso) {
        var d = parseDate(iso);
        var s = Math.floor((Date.now() - d.getTime()) / 1000);
        if (s < 60) return t('now');
        if (window.Intl && Intl.RelativeTimeFormat && s < 7 * 86400) {
            var f = new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' });
            if (s < 3600) return f.format(-Math.floor(s / 60), 'minute');
            if (s < 86400) return f.format(-Math.floor(s / 3600), 'hour');
            return f.format(calendarDays(d), 'day');
        }
        return d.toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
    }

    window.BachecaI18n = {
        languages: L, lang: lang, locale: locale, culture: culture, t: t, tn: tn,
        parseDate: parseDate, announcement: announcement, outcome: outcome, timeAgo: timeAgo
    };
})();
