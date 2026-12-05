(function () {
    'use strict';

    const LINKS = [
        { label: 'All games',     note: 'Back to the home page',      url: 'index.html' },
        { label: 'Categories',    note: 'Browse games by type',       url: 'categories.html' },
        { label: 'GitHub',        note: 'Source code for this site',  url: 'https://github.com/LEBRONGOAT2323/THE-PIZZA-EDITION-2', external: true },
        { label: 'Pizza Edition 2',     note: 'Same site, different link',   url: 'https://pizza-edition-2.onrender.com', external: true },
        { label: 'UNBLEEKED',     note: 'Partner site',               url: 'https://unbleeked2.netlify.app/g.html', external: true },
        { label: 'Game credits',  note: 'Who made each game',         url: 'https://github.com/LEBRONGOAT2323/THE-PIZZA-EDITION-2/blob/main/CREDITS.md', external: true }
    ];

    const CLASSROOM_LOGO = 'data:image/svg+xml,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">' +
        '<rect x="4" y="7" width="40" height="34" rx="4" fill="#0F9D58"/>' +
        '<rect x="4" y="33" width="40" height="8" rx="3" fill="#F4B400"/>' +
        '<circle cx="24" cy="19" r="6" fill="#fff"/>' +
        '<path d="M12 33c0-6 6-9 12-9s12 3 12 9z" fill="#fff"/></svg>');

    const ELANCO_ICON = 'assets/ELANCO.png';

    const PRESETS = [
        { name: 'Google Drive',     title: 'Google Drive',                  icon: 'https://drive.google.com/favicon.ico' },
        { name: 'Google Classroom', title: 'Google Classroom',              icon: 'https://ssl.gstatic.com/classroom/favicon.png', fallback: CLASSROOM_LOGO },
        { name: 'Desmos',           title: 'Desmos | Graphing Calculator',  icon: 'https://www.google.com/s2/favicons?domain=desmos.com&sz=64' },
        { name: 'ELANCO Gateway',   title: 'ELANCO Gateway',                icon: ELANCO_ICON, fallback: 'https://www.google.com/s2/favicons?domain=elanco.org&sz=64' }
    ];

    const DEFAULTS = { cloakTitle: '', cloakIcon: '', cloakFallback: '', panicOn: true, panicKey: '`', panicUrl: 'https://classroom.google.com' };
    const STORE_KEY = 'pz_settings';

    // ---------- Storage ----------
    function load() {
        try { return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(STORE_KEY) || '{}')); }
        catch (e) { return Object.assign({}, DEFAULTS); }
    }
    function save() {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable */ }
    }
    const S = load();

        const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const $ = id => document.getElementById(id);

    function cleanUrl(u) {
        u = String(u || '').trim();
        if (!u) return '';
        if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
        try { return new URL(u).href; } catch (e) { return ''; }
    }

    // Icons may be full links, data: URIs, or files on this site like assets/ELANCO.png
    function cleanIcon(u) {
        u = String(u || '').trim();
        if (!u) return '';
        if (/^data:image\//i.test(u)) return u;
        const looksLocal = !/^https?:\/\//i.test(u) && (u.startsWith('/') || !/^[^/]*\./.test(u));
        if (looksLocal) { try { return new URL(u, location.href).href; } catch (e) { return ''; } }
        return cleanUrl(u);
    }

    // ---------- Tab cloak ----------
    // app.js rewrites document.title on game/category pages, so a watcher re-applies the cloak.
    let titleWatcher = null;

    function applyCloak() {
        if (titleWatcher) { titleWatcher.disconnect(); titleWatcher = null; }
        if (!S.cloakTitle && !S.cloakIcon) return;

        const setTitle = () => { if (S.cloakTitle && document.title !== S.cloakTitle) document.title = S.cloakTitle; };
        setTitle();

        if (S.cloakIcon) {
            // Check the icon actually loads; if not, use the fallback so the tab never ends up blank.
            const setIcon = href => {
                document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]').forEach(l => l.remove());
                const link = document.createElement('link');
                link.rel = 'icon';
                link.href = href;
                document.head.appendChild(link);
            };
            const probe = new Image();
            probe.onload = () => setIcon(S.cloakIcon);
            probe.onerror = () => setIcon(S.cloakFallback || S.cloakIcon);
            probe.src = S.cloakIcon;
        }

        if (S.cloakTitle) {
            titleWatcher = new MutationObserver(setTitle);
            titleWatcher.observe(document.head, { childList: true, subtree: true, characterData: true });
        }
    }

    function resetCloak() {
        S.cloakTitle = '';
        S.cloakIcon = '';
        S.cloakFallback = '';
        save();
        location.reload();   // easiest way to restore the real title and icon
    }

    function openAboutBlank() {
        const w = window.open('about:blank', '_blank');
        if (!w) { setStatus('cloakStatus', 'Popup blocked. Allow popups for this site and try again.', true); return; }
        const d = w.document;
        d.title = S.cloakTitle || document.title;
        if (S.cloakIcon) {
            const l = d.createElement('link');
            l.rel = 'icon';
            l.href = S.cloakIcon;
            d.head.appendChild(l);
        }
        d.body.style.cssText = 'margin:0;height:100vh;background:#161616';
        const f = d.createElement('iframe');
        f.src = location.href;
        f.style.cssText = 'border:0;width:100%;height:100%';
        d.body.appendChild(f);
        setStatus('cloakStatus', 'Opened in a new about:blank tab.');
    }

    // ---------- Panic key ----------
    let capturing = false;

    function keyLabel(k) {
        if (k === ' ') return 'Space';
        return k.length === 1 ? k.toUpperCase() : k;
    }

    function onPanicKey(e) {
        if (capturing || !S.panicOn || !S.panicKey) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key.toLowerCase() !== S.panicKey.toLowerCase()) return;
        const url = cleanUrl(S.panicUrl);
        if (!url) return;
        e.preventDefault();
        location.replace(url);
    }

    // Games run in an iframe and swallow key presses, so also listen inside same-origin frames.
    function hookFrames(doc) {
        doc = doc || document;
        doc.querySelectorAll('iframe').forEach(f => {
            let inner = null;
            try { inner = f.contentWindow.document; } catch (e) { return; }   // cross-origin: can't listen
            if (!inner) return;
            if (!inner.__pzPanic) {
                inner.__pzPanic = true;
                inner.addEventListener('keydown', onPanicKey, true);
            }
            if (!f.dataset.pzPanic) {
                f.dataset.pzPanic = '1';
                f.addEventListener('load', () => hookFrames(doc));   // frame navigated: hook the new document
            }
            hookFrames(inner);   // games often nest another iframe inside their page
        });
    }

    function startCapture() {
        const btn = $('stKeyBtn');
        capturing = true;
        btn.textContent = 'Press a key...';
        btn.classList.add('st-listening');

        const done = () => {
            capturing = false;
            btn.classList.remove('st-listening');
            btn.textContent = S.panicKey ? keyLabel(S.panicKey) : 'None';
            window.removeEventListener('keydown', handler, true);
        };
        const handler = e => {
            if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
            e.preventDefault();
            e.stopPropagation();
            if (e.key !== 'Escape') {
                S.panicKey = e.key;
                save();
                setStatus('panicStatus', `Panic key set to ${keyLabel(e.key)}.`);
            }
            done();
        };
        window.addEventListener('keydown', handler, true);
    }

    // ---------- UI ----------
    function setStatus(id, msg, isError) {
        const el = $(id);
        if (!el) return;
        el.textContent = msg;
        el.classList.toggle('st-error', !!isError);
    }

    const CSS = `
    #stScrim{position:fixed;inset:0;z-index:100;background:rgba(0,0,0,.6);backdrop-filter:blur(4px);opacity:0;pointer-events:none;transition:opacity .25s}
    #stScrim.open{opacity:1;pointer-events:auto}
    #stDrawer{position:fixed;top:0;right:0;bottom:0;z-index:101;width:min(26rem,100%);background:#1f1f1f;border-left:1px solid rgba(255,255,255,.1);box-shadow:0 0 60px rgba(0,0,0,.6);transform:translateX(100%);transition:transform .3s cubic-bezier(.2,.8,.25,1);overflow-y:auto;font-family:'Rubik',sans-serif;color:#fff}
    #stDrawer.open{transform:none}
    #stDrawer *{box-sizing:border-box}
    .st-head{display:flex;align-items:center;justify-content:space-between;padding:20px 24px;border-bottom:1px solid rgba(255,255,255,.08);position:sticky;top:0;background:#1f1f1f;z-index:1}
    .st-head h2{font-family:'Bebas Neue',sans-serif;font-size:32px;letter-spacing:.02em;line-height:1;margin:0}
    .st-x{width:36px;height:36px;border-radius:999px;border:0;background:rgba(255,255,255,.06);color:#a7a7a7;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:background .2s,color .2s}
    .st-x:hover{background:#f0d210;color:#161616}
    .st-sec{padding:24px;border-bottom:1px solid rgba(255,255,255,.08)}
    .st-sec:last-child{border-bottom:0}
    .st-sec h3{font-family:'Bebas Neue',sans-serif;font-size:24px;letter-spacing:.02em;margin:0 0 4px;display:flex;align-items:center;gap:10px}
    .st-sec h3::before{content:"";width:4px;height:18px;border-radius:2px;background:linear-gradient(#f0d210,#fc5849)}
    .st-sec>p{font-size:13px;line-height:1.55;color:#a7a7a7;margin:0 0 14px}
    .st-chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
    .st-chip{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 14px 0 8px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:#262626;color:#fff;font:500 13px 'Rubik',sans-serif;cursor:pointer;transition:border-color .2s,background .2s}
    .st-chip:not(:has(img)){padding-left:14px}
    .st-chip img{width:18px;height:18px;border-radius:4px}
    .st-chip:hover{border-color:rgba(255,255,255,.35)}
    .st-chip.on{border-color:#f0d210;background:rgba(240,210,16,.1)}
    .st-field{display:block;margin-bottom:12px}
    .st-field>span{display:block;font-size:12px;font-weight:500;color:#a7a7a7;margin-bottom:6px}
    .st-input{width:100%;height:42px;padding:0 14px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(0,0,0,.35);color:#fff;font:500 14px 'Rubik',sans-serif;outline:none;transition:border-color .2s}
    .st-input:focus{border-color:rgba(255,255,255,.4)}
    .st-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
    .st-btn{height:40px;padding:0 18px;border-radius:999px;font:700 14px 'Rubik',sans-serif;cursor:pointer;border:2px solid rgba(255,255,255,.15);background:transparent;color:#fff;transition:background .2s,color .2s,border-color .2s,transform .15s}
    .st-btn:hover{border-color:rgba(255,255,255,.4)}
    .st-btn:active{transform:scale(.97)}
    .st-btn.primary{background:#f0d210;border-color:#f0d210;color:#161616}
    .st-btn.primary:hover{background:#fff;border-color:#fff}
    .st-btn.st-listening{border-color:#fc5849;color:#fc5849}
    .st-status{min-height:18px;margin:10px 0 0;font-size:12px;color:#f0d210}
    .st-status.st-error{color:#fc5849}
    .st-toggle{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;font-size:14px;font-weight:500}
    .st-toggle input{appearance:none;width:44px;height:26px;border-radius:999px;background:#3a3a3a;position:relative;cursor:pointer;transition:background .2s;flex-shrink:0}
    .st-toggle input::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:999px;background:#fff;transition:transform .2s}
    .st-toggle input:checked{background:#f0d210}
    .st-toggle input:checked::after{transform:translateX(18px);background:#161616}
    .st-links{list-style:none;margin:0;padding:0;display:grid;gap:8px}
    .st-links a{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:12px;background:#262626;border:1px solid rgba(255,255,255,.06);color:#fff;text-decoration:none;transition:border-color .2s}
    .st-links a:hover{border-color:#f0d210}
    .st-links b{display:block;font-size:14px}
    .st-links small{display:block;font-size:12px;color:#a7a7a7;margin-top:2px}
    .st-links svg{width:14px;height:14px;color:#a7a7a7;flex-shrink:0}
    #stDrawer button:focus-visible,#stDrawer a:focus-visible,#stDrawer input:focus-visible,#settingsNavBtn:focus-visible{outline:3px solid #fc5849;outline-offset:2px}
    @media (prefers-reduced-motion:reduce){#stScrim,#stDrawer{transition:none}}`;

    const GEAR = '<svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 010 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 010-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.28z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>';
    const EXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M9 7h8v8"/></svg>';
    const CLOSE = '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>';

    function toggleDrawer(open) {
        const drawer = $('stDrawer');
        const on = open === undefined ? !drawer.classList.contains('open') : open;
        drawer.classList.toggle('open', on);
        $('stScrim').classList.toggle('open', on);
        drawer.setAttribute('aria-hidden', String(!on));
        if (on) $('stClose').focus({ preventScroll: true });
    }

    function markActivePreset() {
        document.querySelectorAll('.st-chip[data-title]').forEach(c => {
            c.classList.toggle('on', c.dataset.title === S.cloakTitle && S.cloakTitle !== '');
        });
    }

    function build() {
        // Remove the old account button and drawer
        ['accountScrim', 'accountSidebar'].forEach(id => { const el = $(id); if (el) el.remove(); });

        const style = document.createElement('style');
        style.textContent = CSS;
        document.head.appendChild(style);

        // Gear button takes the place of the profile button
        const btn = document.createElement('button');
        btn.id = 'settingsNavBtn';
        btn.type = 'button';
        btn.title = 'Settings';
        btn.setAttribute('aria-label', 'Open settings');
        btn.className = 'w-10 h-10 flex items-center justify-center text-white hover:text-pz-accent transition-all active:scale-95 relative';
        btn.innerHTML = GEAR;
        btn.style.cssText = 'background:none;border:0;cursor:pointer';
        btn.addEventListener('click', () => toggleDrawer());

        const old = $('profileNavBtn');
        if (old) old.replaceWith(btn);
        else (document.querySelector('nav > div') || document.body).appendChild(btn);

        const scrim = document.createElement('div');
        scrim.id = 'stScrim';
        scrim.addEventListener('click', () => toggleDrawer(false));

        const drawer = document.createElement('aside');
        drawer.id = 'stDrawer';
        drawer.setAttribute('role', 'dialog');
        drawer.setAttribute('aria-label', 'Settings');
        drawer.setAttribute('aria-hidden', 'true');
        drawer.innerHTML = `
            <div class="st-head">
                <h2>Settings</h2>
                <button id="stClose" class="st-x" type="button" aria-label="Close settings">${CLOSE}</button>
            </div>

            <section class="st-sec">
                <h3>Tab cloak</h3>
                <p>Change the tab title and icon so this page looks like something else.</p>
                <div class="st-chips">
                    ${PRESETS.map((p, i) => `
                        <button type="button" class="st-chip" data-i="${i}" data-title="${esc(p.title)}">
                            <img src="${esc(p.icon)}" alt="" onerror="${p.fallback ? `this.onerror=null;this.src='${esc(p.fallback)}'` : `this.style.display='none'`}">${esc(p.name)}
                        </button>`).join('')}
                    <button type="button" class="st-chip" id="stResetChip">Reset to Default</button>
                </div>
                <label class="st-field"><span>Custom tab title</span>
                    <input id="stTitle" class="st-input" type="text" placeholder="e.g. Homework - Google Docs" value="${esc(S.cloakTitle)}"></label>
                <label class="st-field"><span>Custom icon URL</span>
                    <input id="stIcon" class="st-input" type="text" placeholder="https://example.com/favicon.ico" value="${esc(S.cloakIcon)}"></label>
                <div class="st-row">
                    <button id="stApply" class="st-btn primary" type="button">Apply cloak</button>
                    <button id="stReset" class="st-btn" type="button">Reset</button>
                    <button id="stBlank" class="st-btn" type="button">Open in about:blank</button>
                </div>
                <p id="cloakStatus" class="st-status" role="status"></p>
            </section>

            <section class="st-sec">
                <h3>Panic key</h3>
                <p>Press this key on any page to jump straight to another site. Pick a key you won't type by accident.</p>
                <label class="st-toggle">Enable panic key
                    <input id="stPanicOn" type="checkbox" ${S.panicOn ? 'checked' : ''}></label>
                <div class="st-field"><span>Key</span>
                    <button id="stKeyBtn" class="st-btn" type="button">${S.panicKey ? esc(keyLabel(S.panicKey)) : 'None'}</button></div>
                <label class="st-field"><span>Go to</span>
                    <input id="stPanicUrl" class="st-input" type="text" placeholder="https://classroom.google.com" value="${esc(S.panicUrl)}"></label>
                <div class="st-row">
                    <button id="stPanicSave" class="st-btn primary" type="button">Save</button>
                    <button id="stPanicTest" class="st-btn" type="button">Test</button>
                </div>
                <p id="panicStatus" class="st-status" role="status"></p>
            </section>

            <section class="st-sec">
                <h3>Links</h3>
                <ul class="st-links">
                    ${LINKS.map(l => `
                        <li><a href="${esc(l.url)}" ${l.external ? 'target="_blank" rel="noopener noreferrer"' : ''}>
                            <span><b>${esc(l.label)}</b><small>${esc(l.note || '')}</small></span>${l.external ? EXT : ''}
                        </a></li>`).join('')}
                </ul>
            </section>`;

        document.body.append(scrim, drawer);

        // Wire up
        $('stClose').addEventListener('click', () => toggleDrawer(false));
        window.addEventListener('keydown', e => {
            if (e.key === 'Escape' && !capturing && $('stDrawer').classList.contains('open')) toggleDrawer(false);
        });

        drawer.querySelectorAll('.st-chip[data-i]').forEach(chip => chip.addEventListener('click', () => {
            const p = PRESETS[Number(chip.dataset.i)];
            $('stTitle').value = p.title;
            $('stIcon').value = p.icon;
            pendingFallback = p.fallback || '';
            applyFromInputs();
        }));

        let pendingFallback = '';
        $('stIcon').addEventListener('input', () => { pendingFallback = ''; });

        function applyFromInputs() {
            S.cloakTitle = $('stTitle').value.trim();
            const icon = $('stIcon').value.trim();
            S.cloakIcon = icon ? cleanIcon(icon) : '';
            if (icon && !S.cloakIcon) { setStatus('cloakStatus', "That icon URL isn't valid.", true); return; }
            S.cloakFallback = pendingFallback;
            save();
            applyCloak();
            markActivePreset();
            setStatus('cloakStatus', S.cloakTitle || S.cloakIcon ? 'Cloak applied.' : 'Enter a title or icon first.', !(S.cloakTitle || S.cloakIcon));
        }

        $('stApply').addEventListener('click', applyFromInputs);
        $('stReset').addEventListener('click', resetCloak);
        $('stResetChip').addEventListener('click', resetCloak);
        $('stBlank').addEventListener('click', openAboutBlank);
        $('stKeyBtn').addEventListener('click', startCapture);

        $('stPanicOn').addEventListener('change', e => { S.panicOn = e.target.checked; save(); });
        $('stPanicSave').addEventListener('click', () => {
            const url = cleanUrl($('stPanicUrl').value);
            if (!url) { setStatus('panicStatus', "That link isn't valid. Try something like https://classroom.google.com", true); return; }
            S.panicUrl = url;
            $('stPanicUrl').value = url;
            save();
            setStatus('panicStatus', 'Panic settings saved.');
        });
        $('stPanicTest').addEventListener('click', () => {
            const url = cleanUrl($('stPanicUrl').value);
            if (!url) { setStatus('panicStatus', "That link isn't valid.", true); return; }
            window.open(url, '_blank', 'noopener');
        });

        markActivePreset();
    }

    // ---------- Init ----------
    applyCloak();
    window.addEventListener('keydown', onPanicKey, true);
    setInterval(() => hookFrames(), 1000);

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
    else build();
})();