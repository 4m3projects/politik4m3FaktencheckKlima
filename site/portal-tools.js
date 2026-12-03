/* Gemeinsame 4M3-Seitenfunktionen. Keine Verbindung zu Drittanbietern. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const html = document.documentElement;
  const themeKey = '4m3.theme.v1';
  const themes = new Set(['system','light','dark']);
  const loadedScript = new URL(document.currentScript.src);
  const helpUrl = new URL("./help-topics.json", loadedScript);
  helpUrl.search = loadedScript.search;
  const helpBase = '#/hilfe';
  const sectionIds = ['navigation','aussagen','verteilung','ampel','player'];
  let theme = 'system', helpPromise, modalRevision = 0;
  try { theme = localStorage.getItem(themeKey) || 'system'; } catch {}
  function setTheme(value, persist = false) {
    theme = themes.has(value) ? value : 'system';
    if (theme === 'system') delete html.dataset.theme;
    else html.dataset.theme = theme;
    for (const radio of document.querySelectorAll('input[name="portal-theme"]')) radio.checked = radio.value === theme;
    if (persist) { try { localStorage.setItem(themeKey, theme); } catch {} }
  }
  setTheme(theme);
  window.addEventListener('storage', e => {
    if (e.key === themeKey || e.key === null) {
      let value;
      try { value = localStorage.getItem(themeKey); } catch {}
      setTheme(value);
    }
  });
  $('portal-settings')?.addEventListener('change', e => {
    if (e.target.name === 'portal-theme') setTheme(e.target.value, true);
  });
  function bindDialog(launcher, id, callback) {
    const button = $(launcher), dialog = $(id);
    if (!button || !dialog) return;
    button.addEventListener('click', () => {
      if (!dialog.open) dialog.showModal();
      dialog.querySelector('.portal-dialog-body').scrollTop = 0;
      callback?.(dialog);
    });
    dialog.querySelector('.portal-dialog-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => { if (button.isConnected) button.focus({preventScroll:true}); });
  }

  bindDialog('portal-settings-open','portal-settings');
  const shareUrl = $('portal-share-url'), shareStatus = $('portal-share-status'), native = $('portal-share-native');
  bindDialog('portal-share-open','portal-share', () => {
    shareUrl.value = location.href;
    shareStatus.textContent = '';
    native.hidden = typeof navigator.share !== 'function';
  });
  $('portal-share-copy')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(shareUrl.value);
      shareStatus.textContent = 'Link kopiert.';
    } catch {
      shareUrl.focus(); shareUrl.select();
      shareStatus.textContent = 'Link markiert. Du kannst ihn jetzt kopieren.';
    }
  });
  native?.addEventListener('click', async () => {
    try { await navigator.share({ title: document.title, url: shareUrl.value }); }
    catch (error) {
      if (error?.name !== 'AbortError') shareStatus.textContent = 'Das Teilen-Menü ist nicht verfügbar. Du kannst den Link kopieren.';
    }
  });

  const fullscreen = $('portal-fullscreen-toggle'), fullscreenExit = $('portal-fullscreen-exit');
  let nativeFullscreen = false;
  function setFullscreen(active) {
    html.classList.toggle('portal-zen', active);
    fullscreen?.setAttribute('aria-pressed', String(active));
    if (fullscreenExit) fullscreenExit.hidden = !active;
  }
  async function enterFullscreen() {
    setFullscreen(true);
    fullscreenExit?.focus({preventScroll:true});
    try {
      if (html.requestFullscreen) { await html.requestFullscreen(); nativeFullscreen = true; }
    } catch { /* Auf iOS oder bei gesperrtem Vollbild bleibt die vergrößerte Ansicht innerhalb des Fensters. */ }
  }
  async function exitFullscreen() {
    setFullscreen(false); nativeFullscreen = false;
    try { if (document.fullscreenElement === html) await document.exitFullscreen(); } catch {}
    fullscreen?.focus({preventScroll:true});
  }
  fullscreen?.addEventListener('click', enterFullscreen);
  fullscreenExit?.addEventListener('click', exitFullscreen);
  document.addEventListener('fullscreenchange', () => {
    if (nativeFullscreen && !document.fullscreenElement) exitFullscreen();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && html.classList.contains('portal-zen') && !document.querySelector('dialog[open], .vc.is-expanded')) exitFullscreen();
  });

  function contextualSection(hash) {
    if (hash.startsWith(helpBase + '#')) return parseSection(hash);
    if (/^#\/video\/[^/]+\/(?:aussage|bericht|pruefaufgaben)(?:\/|$)/.test(hash)) return 'aussagen';
    if (/^#\/video\/[^/]+\/video(?:\/|$)/.test(hash)) return 'player';
    if (/^#\/video\//.test(hash)) return 'verteilung';
    if (hash.startsWith('#/methodik') || hash.startsWith('#/rangliste')) return 'ampel';
    return 'navigation';
  }
  function parseSection(hash) {
    const id = hash.slice(helpBase.length + 1);
    return sectionIds.includes(id) ? id : 'navigation';
  }
  function getHelp() {
    helpPromise ||= fetch(helpUrl).then(response => {
      if (!response.ok) throw Error('Hilfe nicht verfügbar');
      return response.json();
    }).then(data => {
      if (!Array.isArray(data) || sectionIds.some(id => !data.some(item => item.id === id && typeof item.title === 'string' &&
        Array.isArray(item.paragraphs) && item.paragraphs.every(p => typeof p === 'string')))) throw Error('Hilfe unvollständig');
      return sectionIds.map(id => data.find(item => item.id === id));
    }).catch(error => { helpPromise = null; throw error; });
    return helpPromise;
  }
  function element(tag, text, attrs) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (attrs) for (const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
    return node;
  }
  function helpToc(topics) {
    const toc = element('nav', '', {'aria-label':'Hilfethemen','class':'portal-help-toc'});
    for (const t of topics) toc.append(element('a', t.title, {href:helpBase+'#'+t.id}));
    return toc;
  }
  function helpArticle(topic, headingLevel) {
    const section = element('section','',{'class':'portal-help-topic',id:'portal-help-topic-'+topic.id});
    section.append(element(headingLevel, topic.title));
    for (const p of topic.paragraphs) section.append(element('p',p));
    return section;
  }
  function loadDialogHelp(dialog, section, moveFocus = false) {
    const revision = ++modalRevision, status = $('portal-help-status'), body = $('portal-help-content');
    $('portal-help-full').href = helpBase + '#' + section;
    body.replaceChildren();
    status.textContent = 'Hilfe wird geladen …';
    getHelp().then(topics => {
      if (!dialog.open || revision !== modalRevision) return;
      status.textContent = '';
      const q = topics.find(t => t.id === section) || topics[0];
      const topicNav = element('nav','',{'aria-label':'Weitere Hilfethemen','class':'portal-help-toc'});
      for (const t of topics) {
        const button = element('button',t.title,{type:'button','aria-pressed':String(t.id===q.id)});
        button.addEventListener('click', () => {
          loadDialogHelp(dialog,t.id,true);
          dialog.querySelector('.portal-dialog-body').scrollTop=0;
        });
        topicNav.append(button);
      }
      body.replaceChildren(helpArticle(q,'h3'),topicNav);
      if (moveFocus) {
        const heading = body.querySelector('h3');
        heading.tabIndex = -1;
        heading.focus({preventScroll:true});
      }
    }).catch(() => {
      if (dialog.open && revision === modalRevision) status.textContent = 'Die Hilfe konnte nicht geladen werden. Öffne sie erneut, um es noch einmal zu versuchen.';
    });
  }
  bindDialog('portal-help-open','portal-help', dialog => loadDialogHelp(dialog,contextualSection(location.hash)));
  $('portal-help-full')?.addEventListener('click', () => $('portal-help').close());
  async function renderHelp(main, hash) {
    const wrap = element('div','',{'class':'wrap portal-help-page'});
    const title = element('h1','Hilfe zum Faktencheck Klima & Energie');
    const intro = element('p','So findest du Prüfungen, liest Quellen und kannst den Prüfstand einschätzen.');
    const content = element('div');
    wrap.append(title,intro,content);
    main.replaceChildren(wrap);
    document.querySelectorAll('.mainnav [aria-current="page"]').forEach(el => el.removeAttribute('aria-current'));
    document.title = 'Hilfe · Faktencheck Klima & Energie';
    content.append(element('p','Hilfe wird geladen …',{role:'status'}));
    try {
      const topics = await getHelp();
      if (hash !== location.hash || !content.isConnected) return true;
      content.replaceChildren(helpToc(topics), ...topics.map(t=>helpArticle(t,'h2')));
      content.append(element('a','Ausführliche Methodik lesen',{href:'#/methodik'}));
      if (hash.startsWith(helpBase+'#')) {
        const target = $('portal-help-topic-'+parseSection(hash));
        target.tabIndex = -1;
        target.focus({preventScroll:true});
        target.scrollIntoView({block:'start'});
      } else {
        window.scrollTo(0,0);
        title.tabIndex = -1;
        title.focus({preventScroll:true});
      }
    } catch {
      if (hash === location.hash && content.isConnected) content.replaceChildren(element('p','Die Hilfe konnte nicht geladen werden. Lade die Seite bitte neu.',{role:'status'}));
    }
    return true;
  }
  window.PortalTools = Object.freeze({renderHelp});
})();
