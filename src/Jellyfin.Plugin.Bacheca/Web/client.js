/* Bacheca – campanella annunci per Jellyfin Web */
(function () {
    'use strict';
    if (window.__bachecaLoaded) return;
    window.__bachecaLoaded = true;

    var I18N = window.BachecaI18n; // Web/i18n.js, servito insieme a questo script
    var t = I18N.t;
    var shownLang = I18N.culture();

    var POLL_MS = 120000;
    var state = { items: [], unread: 0, userId: null, open: false, lastFetch: 0, loading: false };
    var els = {};

    // Emoji al posto dei font di icone: nella web UI 12.x non è detto che "Material Icons" sia caricato.
    var KIND = {
        info: { color: '#00a4dc', icon: '📢' },
        aggiunto: { color: '#2ecc71', icon: '🎬' },
        eliminazione: { color: '#e74c3c', icon: '🗑️' },
        promemoria: { color: '#f39c12', icon: '⏰' },
        rimosso: { color: '#95a5a6', icon: '👋' },
        salvato: { color: '#3498db', icon: '✅' },
        scadenza: { color: '#e67e22', icon: '⏳' }
    };

    var ICON_BELL = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>';
    var ICON_BELL_ACTIVE = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M7.58 4.08 6.15 2.65C3.75 4.48 2.17 7.3 2.03 10.5h2a8.445 8.445 0 0 1 3.55-6.42zm12.39 6.42h2c-.15-3.2-1.73-6.02-4.12-7.85l-1.42 1.43a8.495 8.495 0 0 1 3.54 6.42zM18 11c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2v-5zm-6 11c.14 0 .27-.01.4-.04.65-.14 1.18-.58 1.44-1.18.1-.24.15-.5.15-.78h-4c.01 1.1.9 2 2.01 2z"/></svg>';

    // Pulsanti dell'header: Jellyfin 12.x ha header diversi tra home (React) e pagine delle librerie,
    // quindi proviamo più modi di riconoscerli e teniamo solo quelli visibili nella barra in alto.
    // Solo pulsanti e link (mai campi di testo come il "Cerca" della pagina Plugin) dentro la barra dell'header.
    var HEADER_SELECTOR = 'header, .MuiAppBar-root, .skinHeader';
    var SEARCH_SELECTOR = [
        'a[href^="#/search"]', 'a.headerSearchButton', 'button.headerSearchButton', 'button[data-action="search"]',
        'a[aria-label="Search"]', 'button[aria-label="Search"]', 'a[aria-label="Cerca"]', 'button[aria-label="Cerca"]'
    ].join(',');
    var USER_SELECTOR = [
        'button[aria-controls="app-user-menu"]', '.headerUserButton', 'a[href^="#/mypreferencesmenu"]',
        'button .MuiAvatar-root', 'a .MuiAvatar-root'
    ].join(',');
    var TOP_BAR = 100; // px dall'alto entro cui cercare i pulsanti dell'header

    // ------------------------------------------------------------ util

    function camel(obj) {
        if (Array.isArray(obj)) return obj.map(camel);
        if (obj && typeof obj === 'object') {
            var out = {};
            Object.keys(obj).forEach(function (k) {
                out[k.charAt(0).toLowerCase() + k.slice(1)] = camel(obj[k]);
            });
            return out;
        }
        return obj;
    }

    function api() { return window.ApiClient; }

    // Chiave dell'utente collegato: l'id se disponibile, altrimenti il token (basta per capire chi è collegato,
    // l'utente vero lo ricava il server dal token).
    function currentUserId() {
        var c = api();
        if (!c) return null;
        try {
            var id = c.getCurrentUserId ? c.getCurrentUserId() : null;
            if (id) return id;
            return c.accessToken ? c.accessToken() || null : null;
        } catch (e) { return null; }
    }

    function isVisible(e) {
        return !!e && e.isConnected && e.getClientRects().length > 0;
    }

    function inTopBar(e) {
        if (!isVisible(e) || (els.btn && (e === els.btn || els.btn.contains(e)))) return false;
        if (!e.closest || !e.closest(HEADER_SELECTOR)) return false;
        var r = e.getBoundingClientRect();
        return r.top < TOP_BAR && r.bottom > 0 && r.width > 0;
    }

    // Il pulsante (a/button) che contiene l'elemento trovato.
    function clickable(e) {
        return (e.closest && e.closest('a,button,[role="button"]')) || e;
    }

    function findInTopBar(selector) {
        var list = document.querySelectorAll(selector);
        for (var i = 0; i < list.length; i++) {
            var c = clickable(list[i]);
            if (inTopBar(c)) return c;
        }
        return null;
    }

    // Ultima spiaggia: il pulsante più a destra della barra in alto (di solito l'avatar).
    function rightmostTopButton() {
        var best = null, bestRight = -1;
        var list = document.querySelectorAll('a,button');
        for (var i = 0; i < list.length; i++) {
            var e = list[i];
            if (!inTopBar(e)) continue;
            var r = e.getBoundingClientRect();
            if (r.right < window.innerWidth * 0.6 || r.width > 120) continue;
            if (r.right > bestRight) { best = e; bestRight = r.right; }
        }
        return best;
    }

    // Dove mettere la campanella: subito prima di questo elemento.
    function anchor() {
        return findInTopBar(SEARCH_SELECTOR) || findInTopBar(USER_SELECTOR) || rightmostTopButton();
    }

    function request(method, path) {
        var c = api();
        var url = c.getUrl(path);
        var token = c.accessToken ? c.accessToken() : null;
        return fetch(url, {
            method: method,
            headers: {
                'Accept': 'application/json',
                'Authorization': 'MediaBrowser Token="' + token + '"'
            }
        }).then(function (r) {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.status === 204 ? null : r.json();
        });
    }

    function imageUrl(src) {
        if (!src) return null;
        if (/^https?:\/\//i.test(src)) return src;
        return api().getUrl(src);
    }

    function isLightTheme() {
        try {
            var bg = getComputedStyle(document.body).backgroundColor.match(/\d+/g);
            if (!bg) return false;
            return (0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2]) > 150;
        } catch (e) { return false; }
    }

    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }

    // ------------------------------------------------------------ stile

    function injectStyle() {
        if (document.getElementById('bacheca-style')) return;
        var css = '' +
            '.bacheca-btn{position:relative;display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;padding:0;margin:0;border:0;background:none;color:inherit;border-radius:50%;cursor:pointer;flex:0 0 auto}' +
            '.bacheca-btn:hover{background:rgba(255,255,255,.1)}' +
            '.bacheca-btn svg{width:24px;height:24px;display:block}' +
            '.bacheca-badge{position:absolute;top:.2em;right:.15em;min-width:1.15em;height:1.15em;padding:0 .3em;border-radius:1em;background:#e74c3c;color:#fff;font-size:.62em;font-weight:700;line-height:1.15em;text-align:center;pointer-events:none;box-sizing:border-box}' +
            '.bacheca-badge[hidden]{display:none}' +
            '.bacheca-btn.bacheca-ring svg{animation:bachecaRing 1s ease 2}' +
            '@keyframes bachecaRing{0%,100%{transform:rotate(0)}20%{transform:rotate(14deg)}40%{transform:rotate(-12deg)}60%{transform:rotate(8deg)}80%{transform:rotate(-4deg)}}' +
            '.bacheca-panel{position:fixed;z-index:10000;width:380px;max-width:calc(100vw - 16px);max-height:72vh;display:flex;flex-direction:column;border-radius:12px;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,.45);font-size:14px;background:rgba(28,28,30,.98);color:#eee;border:1px solid rgba(255,255,255,.08)}' +
            '.bacheca-panel.bacheca-light{background:rgba(255,255,255,.99);color:#222;border-color:rgba(0,0,0,.1)}' +
            '.bacheca-head{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid rgba(127,127,127,.2)}' +
            '.bacheca-head h3{margin:0;font-size:16px;font-weight:600}' +
            '.bacheca-readall{background:none;border:0;color:#00a4dc;cursor:pointer;font-size:13px;padding:4px 6px;border-radius:6px}' +
            '.bacheca-readall:hover{background:rgba(0,164,220,.12)}' +
            '.bacheca-list{overflow-y:auto;flex:1}' +
            '.bacheca-item{display:flex;gap:10px;padding:11px 14px;cursor:pointer;border-bottom:1px solid rgba(127,127,127,.12);position:relative}' +
            '.bacheca-item:focus{outline:2px solid #00a4dc;outline-offset:-2px}' +
            '.bacheca-item:hover{background:rgba(127,127,127,.1)}' +
            '.bacheca-item.unread{background:rgba(0,164,220,.08)}' +
            '.bacheca-item.unread:before{content:"";position:absolute;left:5px;top:50%;width:6px;height:6px;margin-top:-3px;border-radius:50%;background:#00a4dc}' +
            '.bacheca-icon{flex:0 0 40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:20px;line-height:1}' +
            '.bacheca-thumb{flex:0 0 44px;height:64px;border-radius:5px;background-size:cover;background-position:center;background-color:rgba(127,127,127,.2)}' +
            '.bacheca-body{flex:1;min-width:0}' +
            '.bacheca-title{font-weight:600;margin-bottom:2px;display:flex;gap:6px;align-items:center}' +
            '.bacheca-pin{font-size:13px;opacity:.8}' +
            '.bacheca-msg{opacity:.85;line-height:1.35;white-space:pre-line;word-wrap:break-word}' +
            '.bacheca-time{opacity:.55;font-size:12px;margin-top:4px}' +
            '.bacheca-empty{padding:36px 16px;text-align:center;opacity:.6}';
        var s = document.createElement('style');
        s.id = 'bacheca-style';
        s.textContent = css;
        document.head.appendChild(s);
    }

    // ------------------------------------------------------------ chat (plugin jellyfin-helpdesk, se installato)

    // La chat pubblica i messaggi non letti in window.JellyfinHelpdesk e avvisa con l'evento 'helpdesk:change'.
    function chats() {
        var h = window.JellyfinHelpdesk;
        return (h && h.unread) || [];
    }

    function chatCount() {
        return chats().reduce(function (n, c) { return n + c.count; }, 0);
    }

    function isTv() { return document.documentElement.classList.contains('layout-tv'); }

    // ------------------------------------------------------------ bottone

    // Durante la riproduzione video la campanella non deve comparire (nemmeno quando l'OSD mostra la barra in alto).
    function inPlayer() {
        if (/^#\/video/i.test(location.hash)) return true;
        if (isVisible(document.querySelector('.videoPlayerContainer'))) return true;
        var videos = document.querySelectorAll('video');
        for (var i = 0; i < videos.length; i++) {
            var r = videos[i].getBoundingClientRect();
            if (isVisible(videos[i]) && r.width > window.innerWidth / 2) return true;
        }
        return false;
    }

    function hideButton() {
        if (els.btn) els.btn.style.display = 'none';
        if (state.open) closePanel();
    }

    function ensureButton() {
        if (!currentUserId() || inPlayer()) {
            hideButton();
            return;
        }

        if (!els.btn) {
            var btn = el('button', 'bacheca-btn');
            btn.type = 'button';
            var icon = el('span', 'bacheca-bell');
            icon.innerHTML = ICON_BELL;
            btn.appendChild(icon);
            var badge = el('span', 'bacheca-badge');
            badge.hidden = true;
            btn.appendChild(badge);
            btn.addEventListener('click', function (ev) {
                ev.stopPropagation();
                togglePanel();
            });
            els.btn = btn;
            els.icon = icon;
            els.badge = badge;
            renderBadge();
        }

        if (placeButton()) {
            els.btn.style.display = '';
        } else {
            hideButton();
        }
    }

    // Mette la campanella subito prima della ricerca (come le forbici di JellyClip), altrimenti prima dell'avatar
    // o dell'ultimo pulsante in alto a destra. Se la pagina non ha un header (es. player) non la mostriamo:
    // niente pulsante flottante sopra i contenuti. Ritorna true se la campanella è nell'header.
    function placeButton() {
        var btn = els.btn;
        var target = anchor();
        if (!target || !target.parentNode) return false;
        if (btn.parentNode !== target.parentNode || btn.nextSibling !== target) {
            target.parentNode.insertBefore(btn, target);
        }
        return true;
    }

    function renderBadge() {
        if (!els.badge) return;
        var n = state.unread + chatCount();
        els.badge.hidden = n <= 0;
        els.badge.textContent = n > 99 ? '99+' : String(n);
        els.btn.title = n > 0 ? t('unreadTitle', n) : t('announcements');
        els.btn.setAttribute('aria-label', els.btn.title);
        var svg = n > 0 ? ICON_BELL_ACTIVE : ICON_BELL;
        if (els.icon.innerHTML !== svg) els.icon.innerHTML = svg;
    }

    function ring() {
        if (!els.btn) return;
        els.btn.classList.remove('bacheca-ring');
        void els.btn.offsetWidth;
        els.btn.classList.add('bacheca-ring');
    }

    // ------------------------------------------------------------ dati

    function refresh(force) {
        var uid = currentUserId();
        if (!uid || state.loading) return Promise.resolve();
        if (!force && Date.now() - state.lastFetch < 15000 && uid === state.userId) return Promise.resolve();
        state.loading = true;
        return request('GET', isTv() ? 'Bacheca?tv=true' : 'Bacheca').then(function (data) {
            data = camel(data || {});
            var before = state.unread;
            var userChanged = uid !== state.userId;
            state.userId = uid;
            state.items = data.items || [];
            state.unread = data.unread || 0;
            state.lastFetch = Date.now();
            renderBadge();
            if (!userChanged && state.unread > before) ring();
            if (state.open) renderPanel();
        }).catch(function (e) {
            console.debug('[Bacheca]', e);
        }).then(function () { state.loading = false; });
    }

    function markRead(item) {
        if (item.read) return;
        item.read = true;
        state.unread = Math.max(0, state.unread - 1);
        renderBadge();
        request('POST', 'Bacheca/' + item.id + '/Letto').catch(function () {});
    }

    function markAllRead() {
        state.items.forEach(function (i) { i.read = true; });
        state.unread = 0;
        renderBadge();
        renderPanel();
        request('POST', 'Bacheca/LeggiTutti').catch(function () {});
    }

    // ------------------------------------------------------------ pannello

    function togglePanel() {
        if (state.open) closePanel(); else openPanel();
    }

    function openPanel() {
        state.open = true;
        if (!els.panel) {
            els.panel = el('div', 'bacheca-panel');
            els.panel.addEventListener('click', function (e) { e.stopPropagation(); });
            els.panel.addEventListener('keydown', onPanelKey);
            document.body.appendChild(els.panel);
        }
        els.panel.classList.toggle('bacheca-light', isLightTheme());
        positionPanel();
        els.panel.style.display = 'flex';
        renderPanel();
        refresh(true);
    }

    function panelButtons() {
        return Array.prototype.slice.call(els.panel.querySelectorAll('button, .bacheca-item'));
    }

    // Telecomando: su e giù restano dentro il pannello finché è aperto.
    function onPanelKey(e) {
        var step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        if (!step || !isTv()) return;
        e.preventDefault();
        e.stopPropagation();
        var all = panelButtons();
        var next = all[all.indexOf(document.activeElement) + step];
        if (next) next.focus(); else if (step < 0) closePanel();
    }

    function closePanel() {
        var focused = els.panel && els.panel.contains(document.activeElement);
        state.open = false;
        if (els.panel) els.panel.style.display = 'none';
        if (focused && isTv() && isVisible(els.btn)) els.btn.focus();
    }

    function positionPanel() {
        var r = els.btn.getBoundingClientRect();
        var width = Math.min(380, window.innerWidth - 16);
        var left = Math.min(Math.max(8, r.right - width), window.innerWidth - width - 8);
        els.panel.style.left = Math.round(left) + 'px';
        if (r.top > window.innerHeight / 2) {
            // Campanella in basso (flottante): il pannello si apre verso l'alto.
            els.panel.style.top = 'auto';
            els.panel.style.bottom = Math.round(window.innerHeight - r.top + 6) + 'px';
        } else {
            els.panel.style.bottom = 'auto';
            els.panel.style.top = Math.round(r.bottom + 6) + 'px';
        }
    }

    function renderPanel() {
        var p = els.panel;
        if (!p) return;
        var rows = p.querySelectorAll('.bacheca-item');
        var focused = Math.max(0, Array.prototype.indexOf.call(rows, document.activeElement));
        p.textContent = '';

        var head = el('div', 'bacheca-head');
        head.appendChild(el('h3', null, t('announcements')));
        if (state.unread > 0) {
            var all = el('button', 'bacheca-readall', t('readAll'));
            all.type = 'button';
            all.addEventListener('click', markAllRead);
            head.appendChild(all);
        }
        p.appendChild(head);

        var list = el('div', 'bacheca-list');
        chats().forEach(function (chat) { list.appendChild(renderChat(chat)); });
        if (!state.items.length && !chats().length) {
            list.appendChild(el('div', 'bacheca-empty', t('empty')));
        }
        state.items.forEach(function (item) {
            list.appendChild(renderItem(item));
        });
        p.appendChild(list);

        // Il pannello viene riscritto a ogni aggiornamento: col telecomando la selezione non deve perdersi.
        if (isTv() && state.open) {
            rows = list.querySelectorAll('.bacheca-item');
            if (rows.length) rows[Math.min(focused, rows.length - 1)].focus();
        }
    }

    // 'focusable' e Invio: così si raggiunge anche col telecomando.
    function itemRow(unread) {
        var row = el('div', 'bacheca-item focusable' + (unread ? ' unread' : ''));
        row.tabIndex = 0;
        row.setAttribute('role', 'button');
        row.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); row.click(); }
        });
        return row;
    }

    // Messaggi della chat: sul computer si apre la chat, in modalità TV (dove è nascosta) si leggono qui.
    function renderChat(chat) {
        var row = itemRow(true);
        var ic = el('div', 'bacheca-icon', '💬');
        ic.style.background = KIND.info.color;
        row.appendChild(ic);
        var body = el('div', 'bacheca-body');
        body.appendChild(el('div', 'bacheca-title', t('chat.title', chat.name)));
        body.appendChild(el('div', 'bacheca-msg', chat.texts.join('\n')));
        var time = I18N.timeAgo(new Date(chat.sentAt).toISOString());
        body.appendChild(el('div', 'bacheca-time', chat.count > chat.texts.length ? t('chat.count', chat.count) + ' · ' + time : time));
        row.appendChild(body);
        row.addEventListener('click', function () {
            if (isTv()) {
                window.JellyfinHelpdesk.read(chat.id);
            } else {
                closePanel();
                window.JellyfinHelpdesk.open(chat.id);
            }
        });
        return row;
    }

    function renderItem(item) {
        var row = itemRow(!item.read);
        var kind = KIND[item.kind] || KIND.info;
        var img = imageUrl(item.imageUrl);
        var text = I18N.announcement(item);

        if (img) {
            var thumb = el('div', 'bacheca-thumb');
            thumb.style.backgroundImage = 'url("' + img.replace(/"/g, '%22') + '")';
            row.appendChild(thumb);
        } else {
            var ic = el('div', 'bacheca-icon');
            ic.style.background = kind.color;
            ic.textContent = kind.icon;
            row.appendChild(ic);
        }

        var body = el('div', 'bacheca-body');
        var title = el('div', 'bacheca-title');
        if (item.pinned) {
            var pin = el('span', 'bacheca-pin', '📌');
            title.appendChild(pin);
        }
        title.appendChild(el('span', null, text.title));
        body.appendChild(title);
        if (text.message) body.appendChild(el('div', 'bacheca-msg', text.message));
        body.appendChild(el('div', 'bacheca-time', I18N.timeAgo(item.createdAt)));
        row.appendChild(body);

        row.addEventListener('click', function () {
            markRead(item);
            row.classList.remove('unread');
            var link = item.link;
            if (link && link.indexOf('#/') === 0) {
                closePanel();
                window.location.hash = link.substring(1);
            } else if (link && /^https?:\/\//i.test(link)) {
                window.open(link, '_blank', 'noopener');
            }
        });
        return row;
    }

    // ------------------------------------------------------------ avvio

    function tick() {
        if (!api()) return;
        injectStyle();
        ensureButton();
        // L'utente ha cambiato lingua (o Jellyfin l'ha impostata dopo il login): riscriviamo i testi.
        if (I18N.culture() !== shownLang) {
            shownLang = I18N.culture();
            renderBadge();
            if (state.open) renderPanel();
        }
        var uid = currentUserId();
        if (!uid) {
            closePanel();
            state.userId = null;
            state.items = [];
            state.unread = 0;
            return;
        }
        if (uid !== state.userId || Date.now() - state.lastFetch > POLL_MS) refresh(true);
    }

    var lastChats = 0;
    document.addEventListener('helpdesk:change', function () {
        var n = chatCount();
        if (n === lastChats) return;
        if (n > lastChats) ring();
        lastChats = n;
        renderBadge();
        if (state.open) renderPanel();
    });
    document.addEventListener('click', function () { if (state.open) closePanel(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePanel(); });
    window.addEventListener('resize', function () { if (state.open) positionPanel(); });
    window.addEventListener('hashchange', function () { if (state.open) closePanel(); });
    document.addEventListener('visibilitychange', function () {
        if (!document.hidden) refresh(false);
    });

    setInterval(tick, 1500);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick();
})();
