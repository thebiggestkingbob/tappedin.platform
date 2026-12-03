(() => {
  const prefix = 'tappedin.product-tour.v1:';
  const seenHere = new Set();
  let timer, active, highlight;
  const member = () => account.signedIn && account.profile?.id ? account.profile : null;
  const seen = id => {
    try { return seenHere.has(id) || localStorage.getItem(prefix + id) === 'seen'; }
    catch { return seenHere.has(id); }
  };
  function markSeen(id) {
    seenHere.add(id);
    try { localStorage.setItem(prefix + id, 'seen'); } catch {}
  }
  const dialogOpen = () => !!document.querySelector('dialog[open]');
  const find = selector => document.querySelector('#main ' + selector);
  function stops(profile) {
    const isFan = profile.kind === 'fan';
    return [
      { name:'Feed', enter:() => nav('feed'), here:() => view === 'feed', target:() => {
        const credits = find('button[onclick^="openWork("]');
        return credits ? [credits, 'Open credits', 'See who made this project. Close the credits to keep going.', true]
          : [find(`button[onclick^="feedTab='following'"]`), 'Try Following', 'Switch between work from people you follow and the For you feed.', true];
      }},
      { name:'Discover', enter:() => nav('discover'), here:() => view === 'discover', target:() =>
        [find('#discover-search'), 'Try the search', 'Search for a person, a role or a place.'] },
      { name:'Inbox', enter:() => nav('inbox'), here:() => view === 'inbox' || (view === 'office' && officeDesk === 'inbox'), target:() =>
        [find('button[onclick="newMessage()"]'), 'Open New message', 'This is where conversations and requests land. Try opening the message picker; nothing will be sent.', true] },
      ...(!isFan ? [{ name:'Office', enter:() => setOfficeDesk('projects'), here:() => view === 'office' && officeDesk !== 'inbox', target:() =>
        [find('.office-desk-tabs button[onclick="setOfficeDesk(\'projects\')"]'), 'Find Projects', 'Projects live here, alongside Teams, Bookings and the rest of your workspace.'] }] : []),
      { name:'My profile', enter:() => openProfile('me'), here:() => view === 'profile' && activeProfile === 'me', target:() =>
        isFan ? [find('.profile-head'), 'Find your profile', 'This is your public profile.']
          : [find('button[onclick="startComposer(\'work\')"]') || find('.profile-tabs'), 'Find your work history', 'Your credits build your work history. Use Add work to start a project.'] }
    ];
  }
  function clearHighlight() {
    highlight?.classList.remove('product-tour-highlight');
    highlight = null;
  }
  function paint({focus = false} = {}) {
    if (!active) return;
    const {panel, index, list} = active, step = list[index];
    const here = step.here(), [node, action, copy, click] = here ? step.target() : [];
    clearHighlight();
    const title = panel.querySelector('h2');
    title.textContent = step.name;
    panel.querySelector('[data-tour-progress]').textContent = 'PLATFORM TOUR · ' + (index + 1) + ' / ' + list.length;
    panel.querySelector('p').textContent = here ? copy : 'Keep exploring, or return to this stop when you’re ready.';
    const show = panel.querySelector('[data-tour-show]');
    show.hidden = here && !node;
    show.textContent = here ? action : 'Return to ' + step.name;
    show.onclick = () => {
      if (!step.here()) return go(index);
      const [target] = step.target();
      if (!target) return;
      target.scrollIntoView({block:'center', inline:'nearest'});
      if (!target.matches('button,input,select,a,[tabindex]')) target.tabIndex = -1;
      target.focus({preventScroll:true});
      if (click) target.click();
    };
    if (node) {
      highlight = node;
      highlight.classList.add('product-tour-highlight');
    }
    panel.querySelector('[data-tour-back]').disabled = index === 0;
    panel.querySelector('[data-tour-next]').textContent = list[index + 1] ? 'Next: ' + list[index + 1].name : 'Finish tour';
    if (focus) title.focus({preventScroll:true});
  }
  function go(index) {
    active.index = index;
    active.list[index].enter();
    paint({focus:true});
  }
  function close(remember) {
    if (!active) return;
    const {id, panel} = active;
    const restoreFocus = panel.contains(document.activeElement);
    active = null;
    clearHighlight();
    panel.remove();
    document.body.classList.remove('product-tour-active');
    if (remember) markSeen(id);
    if (restoreFocus) {
      const main = document.querySelector('#main');
      if (main) {
        main.tabIndex = -1;
        main.focus({preventScroll:true});
      }
    }
  }
  function openTour(auto = false) {
    const p = member();
    if (!p || route !== 'app' || dialogOpen()) return;
    if (auto && (active || view !== 'feed' || seen(p.id))) return;
    if (active) close(false);
    const panel = document.createElement('section');
    panel.className = 'product-tour';
    panel.setAttribute('aria-label','Platform tour');
    panel.innerHTML = '<div class="product-tour-head"><span class="product-tour-kicker" data-tour-progress></span><button type="button" class="text-btn" data-tour-skip>Skip tour</button></div><h2 tabindex="-1"></h2><p></p><div class="product-tour-actions"><button type="button" class="text-btn" data-tour-show></button><div><button type="button" class="btn" data-tour-back>Back</button><button type="button" class="btn primary" data-tour-next></button></div></div>';
    const list = stops(p);
    active = {id:p.id, index:0, panel, list};
    panel.querySelector('[data-tour-next]').onclick = () => active.index + 1 < list.length ? go(active.index + 1) : close(true);
    panel.querySelector('[data-tour-back]').onclick = () => { if (active.index > 0) go(active.index - 1); };
    panel.querySelector('[data-tour-skip]').onclick = () => close(true);
    panel.addEventListener('keydown', event => { if (event.key === 'Escape') close(true); });
    document.body.append(panel);
    document.body.classList.add('product-tour-active');
    if (auto) paint(); else go(0);
  }
  const previousSettings = renderSettings;
  renderSettings = function () {
    const html = previousSettings.apply(this, arguments);
    return member() ? html + '<section class="settings-block"><h3>Platform tour</h3><p>Take a guided walk through the real platform.</p><button type="button" class="btn" data-product-tour-replay>Replay platform tour</button></section>' : html;
  };
  const previousRender = render;
  render = function () {
    const result = previousRender.apply(this, arguments), p = member();
    if (active && (active.id !== p?.id || route !== 'app')) close(false);
    if (active) paint();
    document.querySelector('[data-product-tour-replay]')?.addEventListener('click', () => openTour());
    const eligible = p && route === 'app' && view === 'feed' && !active && !seen(p.id)
      && !/\/(?:invite|stakeholder|claim|project-invite)(?:\/|$)/.test(location.pathname)
      && !new URLSearchParams(location.search).has('work');
    if (eligible) {
      clearTimeout(timer);
      timer = setTimeout(() => openTour(true), 0);
    }
    return result;
  };
})();
