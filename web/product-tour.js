(() => {
  const prefix = 'tappedin.product-tour.v1:';
  const seenHere = new Set();
  let timer, active;
  const member = () => account.signedIn && account.profile?.id ? account.profile : null;
  const seen = id => {
    try { return seenHere.has(id) || localStorage.getItem(prefix + id) === 'seen'; }
    catch { return seenHere.has(id); }
  };
  function markSeen(id) {
    seenHere.add(id);
    try { localStorage.setItem(prefix + id, 'seen'); } catch {}
  }
  function otherDialogOpen() {
    return !!document.querySelector('dialog[open]:not(.product-tour)');
  }
  function steps(p) {
    const isFan = p.kind === 'fan';
    return [
      ['Feed', isFan ? 'Follow the people and work you care about. Find new posts and save what you want to revisit.' : 'See what your network is making. Use Create to share work and give the people behind it their credit.', () => nav('feed')],
      ['Discover', 'Find people, projects and events. Use the filters to narrow down what you’re looking for.', () => nav('discover')],
      ['Inbox', 'Keep conversations and notifications together. Open Inbox to see what needs your attention.', () => nav('inbox')],
      ...(!isFan ? [['Office', 'Bring project tasks, collaborators, bookings and files into one workspace. Office is also where you can manage delegated work.', () => nav('office')]] : []),
      ['My profile', isFan ? 'Open your profile from the avatar to see how you appear to others. Open Settings to replay this tour at any time.' : 'Open your profile from the avatar to review your work history, credits and rate card. Open Settings to replay this tour at any time.', () => openProfile('me')]
    ];
  }
  function openTour(auto = false) {
    const p = member();
    if (!p || route !== 'app' || active || otherDialogOpen()) return;
    if (auto && (view !== 'feed' || seen(p.id))) return;
    const list = steps(p), originFocus = document.activeElement;
    const dialog = document.createElement('dialog');
    if (typeof dialog.showModal !== 'function') return;
    dialog.className = 'product-tour';
    dialog.setAttribute('aria-labelledby','product-tour-title');
    dialog.setAttribute('aria-describedby','product-tour-copy');
    dialog.innerHTML = '<div class="product-tour-inner"><div class="product-tour-kicker" data-tour-progress></div><h2 id="product-tour-title" tabindex="-1"></h2><p id="product-tour-copy"></p><button type="button" class="text-btn" data-tour-open></button><div class="product-tour-actions"><button type="button" class="text-btn" data-tour-skip>Skip tour</button><div><button type="button" class="btn" data-tour-back>Back</button><button type="button" class="btn primary" data-tour-next></button></div></div></div>';
    const title = dialog.querySelector('h2'), next = dialog.querySelector('[data-tour-next]');
    const back = dialog.querySelector('[data-tour-back]'), link = dialog.querySelector('[data-tour-open]');
    let index = 0;
    function paint() {
      const [name, copy] = list[index];
      dialog.querySelector('[data-tour-progress]').textContent = 'PLATFORM TOUR · ' + (index + 1) + ' / ' + list.length;
      title.textContent = name;
      dialog.querySelector('p').textContent = copy;
      link.textContent = 'Open ' + name;
      back.disabled = index === 0;
      next.textContent = index === list.length - 1 ? 'Finish tour' : 'Next';
      title.focus();
    }
    function dismiss(destination) {
      markSeen(p.id);
      dialog.close();
      if (destination) {
        destination();
        document.querySelector('#main')?.setAttribute('tabindex','-1');
        document.querySelector('#main')?.focus();
      } else if (originFocus?.isConnected && originFocus !== document.body) originFocus.focus();
      else document.querySelector('header .brand')?.focus();
    }
    next.onclick = () => { if (index === list.length - 1) dismiss(); else { index++; paint(); } };
    back.onclick = () => { if (index > 0) { index--; paint(); } };
    dialog.querySelector('[data-tour-skip]').onclick = () => dismiss();
    link.onclick = () => dismiss(list[index][2]);
    dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
    dialog.addEventListener('close', () => { if (active?.dialog === dialog) active = null; dialog.remove(); });
    document.body.append(dialog);
    try {
      dialog.showModal();
      active = {id:p.id, dialog};
      paint();
    } catch {
      dialog.remove();
      active = null;
    }
  }
  const previousSettings = renderSettings;
  renderSettings = function () {
    const html = previousSettings.apply(this, arguments);
    return member() ? html + '<section class="settings-block"><h3>Platform tour</h3><p>Get a quick refresher on where to find the main tools.</p><button type="button" class="btn" data-product-tour-replay>Replay platform tour</button></section>' : html;
  };
  const previousRender = render;
  render = function () {
    const result = previousRender.apply(this, arguments);
    const p = member();
    if (active && (active.id !== p?.id || route !== 'app')) active.dialog.close();
    document.querySelector('[data-product-tour-replay]')?.addEventListener('click', () => openTour());
    // Deep links and existing UI dialogs get priority over the first-run guide.
    if (p && route === 'app' && view === 'feed' && !active && !seen(p.id) && !/\/(?:invite|stakeholder|claim|project-invite)(?:\/|$)/.test(location.pathname) && !new URLSearchParams(location.search).has('work')) {
      clearTimeout(timer);
      timer = setTimeout(() => openTour(true), 0);
    }
    return result;
  };
})();
