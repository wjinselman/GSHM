/* GA4 and Microsoft Clarity for the public museum domain. Preview and automated visits stay excluded. */
(() => {
  'use strict';
  const id = 'G-6W8BS0Z6Q8';
  const key = 'gshm-analytics-consent-v2';
  const previousKey = 'gshm-analytics-consent-v1';
  let clarityLoaded = false;
  function startClarity() {
    if (blocked || (choice !== 'accepted' && !limited()) || clarityLoaded || location.search || location.hash ||
        /[?#]/.test(document.referrer) || !document.querySelector('[data-clarity-notice]')) return;
    try { if (choice === 'accepted' && localStorage.getItem(key) !== 'accepted') return; } catch (_) { return; }
    clarityLoaded = true;
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    window.clarity('consentv2', {ad_Storage:'denied', analytics_Storage:choice === 'accepted' ? 'granted' : 'denied'});
    // Cookieless page loads cannot be counted as distinct people.
    // Label the initial mode without persisting or linking visitor identifiers.
    window.clarity('set', 'measurement_at_load', choice === 'accepted' ? 'opted_in' : 'cookieless');
    const tag = document.createElement('script');
    tag.async = true;
    tag.referrerPolicy = 'no-referrer';
    tag.src = 'https://www.clarity.ms/tag/zryrsqrds0';
    document.head.appendChild(tag);
  }
  const production = ['gshm.org', 'www.gshm.org'].includes(location.hostname);
  const blocked = !production || navigator.webdriver === true || navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1';
  let choice = null;
  try { choice = localStorage.getItem(key);
    if (!choice && localStorage.getItem(previousKey) === 'declined') choice = 'declined'; } catch (_) {}
  // Old cached pages still describe opt-in only. Never start limited mode on them.
  let storageAvailable = false;
  try {
    const check = key + '-check';
    localStorage.setItem(check, '1');
    storageAvailable = localStorage.getItem(check) === '1';
    localStorage.removeItem(check);
  } catch (_) {}
  const limited = () => !blocked && choice === null && storageAvailable &&
    !!document.querySelector('[data-limited-notice]') && !location.search && !location.hash &&
    !/[?#]/.test(document.referrer) && !!document.querySelector('link[rel="canonical"]');
  let started = false;
  const panel = document.getElementById('analytics-privacy');
  const status = document.getElementById('analytics-status');
  const controls = document.createElement('div');
  controls.className = 'analytics-consent';
  panel.before(controls);
  const label = document.createElement('span');
  label.className = 'analytics-label';
  label.textContent = limited() ? 'Cookieless analytics on' : 'Analytics & session replay';
  controls.append(label);
  const buttons = [...panel.querySelectorAll('[data-analytics-choice]')];
  buttons.forEach(button => {
    button.setAttribute('aria-label', button.textContent);
    button.textContent = button.dataset.analyticsChoice === 'accepted' ? 'Allow cookies' : 'Decline';
    button.setAttribute('aria-label', button.dataset.analyticsChoice === 'accepted' ? 'Allow cookies for analytics and session replay' : 'Decline analytics');
    controls.append(button);
  });
  controls.append(panel);
  function compact() {
    const settled = ['accepted', 'declined'].includes(choice);
    controls.classList.toggle('analytics-settled', settled && !panel.open);
    panel.querySelector('summary').textContent = settled && !panel.open ? 'Privacy preferences' : 'Privacy details';
  }
  panel.addEventListener('toggle', compact);
  const consent = value => ({analytics_storage:value, ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
  function start() {
    if (blocked || (choice !== 'accepted' && !limited())) return;
    if (started) {
      if (choice === 'accepted') {
        window.gtag('consent', 'update', consent('granted'));
        if (clarityLoaded) window.clarity('consentv2', {ad_Storage:'denied', analytics_Storage:'granted'});
        else startClarity();
      }
      return;
    }
    startClarity();
    started = true;
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', consent('denied'));
    if (choice === 'accepted') window.gtag('consent', 'update', consent('granted'));
    window.gtag('set', {
      page_location: location.origin + location.pathname,
      page_referrer: choice === 'accepted' ? document.referrer.split('?')[0].split('#')[0] : '',
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    window.gtag('js', new Date());
    window.gtag('config', id, {
      measurement_at_load: choice === 'accepted' ? 'opted_in' : 'cookieless',
      page_location: location.origin + location.pathname,
      page_referrer: choice === 'accepted' ? document.referrer.split('?')[0].split('#')[0] : '',
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.appendChild(script);
  }
  function clearCookies() {
    for (const part of document.cookie.split(';')) {
      const name = part.split('=')[0].trim();
      if (!/^(_ga($|_)|_clck$|_clsk$)/.test(name)) continue;
      for (const domain of ['', location.hostname, 'gshm.org']) {
        document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax' + (domain ? '; Domain=' + domain : '');
      }
    }
  }
  function render() {
    label.textContent = limited() ? 'Cookieless analytics on' : 'Analytics & session replay';
    status.textContent = !production ? 'Analytics is off on this preview.' : blocked ? 'Analytics is off because of your browser privacy or automation settings.' : choice === 'accepted' ? 'Analytics is allowed. You can change your choice here.' : choice === 'declined' ? 'Analytics is off.' : limited() ? 'Limited analytics is on without cookies. Decline turns off analytics on this site.' : 'Optional analytics is off on this page.';
  }
  buttons.forEach(button => {
    button.addEventListener('click', () => {
      choice = button.dataset.analyticsChoice;
      let saved = false;
      try { localStorage.setItem(key, choice); saved = localStorage.getItem(key) === choice; } catch (_) {}
      if (choice === 'accepted') {
        if (!blocked) window['ga-disable-' + id] = false;
        start();
      }
      else {
        window['ga-disable-' + id] = true;
        if (clarityLoaded) window.clarity('consentv2', {ad_Storage:'denied', analytics_Storage:'denied'});
        clearCookies();
        // Unload the Google tag after revocation; do not send further pings.
        if (started && saved) { location.reload(); return; }
      }
      render();
      if (!saved) status.textContent += ' Your browser could not save this choice; it applies to this page only.';
      panel.open = !saved;
      compact();
      if (saved) panel.querySelector('summary').focus();
    });
  });
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === previousKey || e.key === null) location.reload();
  });
  if (blocked || choice !== 'accepted') clearCookies();
  panel.open = false;
  compact();
  render();
  start();
  document.addEventListener('click', event => {
    if (!started || choice !== 'accepted' || blocked) return;
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const target = new URL(link.href, location.href);
    let name;
    if (target.protocol === 'tel:') name = 'click_call';
    else if (target.protocol === 'mailto:') name = 'click_email';
    else if (target.hostname === 'www.google.com' && target.pathname.startsWith('/maps')) name = 'click_directions';
    if (name) window.gtag('event', name, {page_path:location.pathname});
  });
  window.GSHMAnalytics = Object.freeze({status: () => ({production, blocked, choice, started, measurementId:id})});
})();
