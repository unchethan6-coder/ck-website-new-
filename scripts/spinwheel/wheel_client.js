/* Live game. The server (/api/spinwheel) decides every result, enforces the
   spin limit per email and IP, and records prizes; this script only asks it
   and animates the wheel to the wedge it returns. */
(() => {
  'use strict';
  const { maxSpins, sectors, dates } = campaign;
  const API = '/api/spinwheel';
  const byId = id => document.getElementById(id);
  const $ = selector => document.querySelector(selector);
  const modal = byId('pop');
  const entry = byId('entry');
  const email = byId('email');
  const hub = byId('hub');
  const spinButton = byId('playBtn');
  const disk = byId('disk');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const state = { entered: false, email: '', left: maxSpins, win: null, busy: false, rotation: 0, blockedMessage: '' };
  const left = () => state.win ? 0 : Math.max(0, state.left);
  const remaining = () => left() + (left() === 1 ? ' spin left' : ' spins left');
  const node = (tag, name, content) => {
    const part = document.createElement(tag);
    if (name) part.className = name;
    if (content !== undefined) part.textContent = content;
    return part;
  };

  // The CSS wheel uses eight equal wedges, labelled from campaign above.
  sectors.forEach((sector, index) => {
    const slice = node('div', 'sector');
    slice.style.setProperty('--rot', index * 360 / sectors.length + 'deg');
    const label = node('b', '', sector.line1);
    label.append(node('span', '', sector.line2));
    slice.append(node('span', 'token ' + sector.icon), label);
    byId('sectors').append(slice);
  });
  for (let i = 0; i < 40; i++) {
    const lamp = node('i', 'lamp');
    const angle = i * Math.PI / 20;
    lamp.style.setProperty('--xx', 50 + Math.cos(angle) * 46.55 + '%');
    lamp.style.setProperty('--yy', 50 + Math.sin(angle) * 46.55 + '%');
    lamp.style.setProperty('--offset', (i % 5) * -.11 + 's');
    byId('lamps').append(lamp);
  }
  for (let i = 0; i < maxSpins; i++) {
    if (i === 0) $('.pips').replaceChildren();
    $('.pips').append(node('i'));
  }
  $('time').textContent = dates;
  if (campaign.headline.length) {
    const heading = $('h1');
    heading.classList.add('custom-title');
    heading.replaceChildren(...campaign.headline.map(line => node('span', '', line)));
  }
  $('#unlockBtn span').textContent = campaign.entryButton.replace('{count}', maxSpins);
  $('.limit span').textContent = 'Up to ' + maxSpins + ' spins per email and IP. Stop at the first win.';

  // Sound effects are silent until the visitor turns them on.
  let sound = false, audio;
  function note(frequency, delay = 0) {
    if (!sound || !audio) return;
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    const start = audio.currentTime + delay;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.045, start);
    gain.gain.exponentialRampToValueAtTime(.0001, start + .22);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + .23);
  }
  byId('audioBtn').onclick = function () {
    if (!window.AudioContext) { this.hidden = true; return; }
    audio ||= new AudioContext();
    audio.resume();
    sound = !sound;
    this.title = sound ? 'Turn sound off' : 'Turn sound on';
    this.setAttribute('aria-label', this.title);
    this.setAttribute('aria-pressed', String(sound));
    this.querySelector('use').setAttribute('href', sound ? '#i-sound' : '#i-mute');
    if (sound) note(660);
  };

  async function call(action) {
    let res, data = null;
    try {
      res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, email: state.email }) });
      data = await res.json();
    } catch {
      throw new Error('Connection problem. Check your connection and try again.');
    }
    if (!res.ok || !data || !data.ok) {
      const error = new Error((data && data.error) || 'Something went wrong. Please try again.');
      error.data = data;
      throw error;
    }
    return data;
  }
  function apply(data) {
    if (!data) return;
    if (typeof data.left === 'number') state.left = data.left;
    if (data.win) state.win = data.win;
    state.blockedMessage = data.message || '';
  }

  function show({ tag, title, icon, text, action = 'Close', next, extra, code }) {
    byId('preTitle').textContent = tag;
    byId('popTitle').textContent = title;
    byId('popArt').replaceChildren(node('span', 'token ' + icon));
    const parts = text.map(line => node('p', '', line));
    if (code) {
      const box = node('div', 'code');
      const value = node('code', '', code);
      const copy = node('button');
      copy.type = 'button';
      copy.setAttribute('aria-label', 'Copy code');
      copy.innerHTML = '<svg class="ic"><use href="#i-copy"/></svg>';
      copy.onclick = async () => {
        try { await navigator.clipboard.writeText(code); } catch { getSelection().selectAllChildren(value); }
        copy.setAttribute('aria-label', 'Copied');
        copy.innerHTML = '<svg class="ic"><use href="#i-check"/></svg>';
      };
      box.append(value, copy);
      parts.push(box);
    }
    byId('bodyCopy').replaceChildren(...parts);
    $('#modalAction span').textContent = action;
    byId('modalAction').onclick = () => { modal.close(); if (next) next(); };
    byId('altAction').hidden = !extra;
    byId('altAction').textContent = extra || '';
    byId('altAction').onclick = () => modal.close();
    if (!modal.open) modal.showModal();
    byId('popTitle').focus({ preventScroll: true });
  }
  byId('close').onclick = () => modal.close();
  modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });
  byId('helpBtn').onclick = () => show({
    tag: 'Christmas giveaway', title: 'How to play', icon: 'gift',
    text: ['Enter your email address to unlock the wheel, then select Spin and watch the gold pointer.',
      'A snowflake uses one spin. A gift, ticket or reset wins a prize and ends your round.',
      'You have up to ' + maxSpins + ' spins. Every result is decided at random on our server.'],
    action: 'Got it'
  });
  byId('rulesBtn').onclick = () => show({
    tag: dates, title: 'Giveaway rules', icon: 'ticket',
    text: ['Open ' + dates + '. Up to ' + maxSpins + ' spins per email address and per IP address. The first prize ends your entry, and each person can win one prize.',
      'Prizes: 3 free $5K simulated challenge accounts and 3 free resets on a $10K challenge account, released across the campaign, plus discount codes for a challenge. Once a prize is gone it can no longer be won. Prizes have no cash value and cannot be exchanged.',
      'Results are random. We use your email address only to run this giveaway and contact winners, as described in our privacy policy. CK Propfirm may cancel entries that use multiple identities.'],
    action: 'Back to the wheel'
  });

  function render() {
    const done = !left();
    entry.hidden = state.entered;
    byId('unlocked').hidden = !state.entered;
    byId('remaining').textContent = state.win ? 'Prize won' : remaining();
    byId('counter').setAttribute('aria-label', byId('remaining').textContent);
    document.querySelectorAll('.pips i').forEach((dot, i) => dot.classList.toggle('spent', i >= left()));
    const prompt = state.busy ? 'Spinning…' : done ? 'View result' : 'Spin the wheel';
    hub.disabled = spinButton.disabled = state.busy;
    hub.setAttribute('aria-label', state.entered ? prompt : 'Enter email to unlock your spins');
    byId('hubLabel').textContent = state.busy ? '•••' : state.win ? 'WON' : done ? 'END' : 'SPIN';
    $('#playBtn span').textContent = prompt;
    byId('statusLine').replaceChildren(
      node('strong', '', state.busy ? 'Good luck!' : state.win ? 'You won a prize!' : done ? 'Round complete' : 'Your wheel is ready'),
      node('small', '', state.win ? state.win.title : done ? 'No spins left' : remaining())
    );
  }
  function result() {
    const win = state.win;
    if (win) {
      show(win.code
        ? { tag: 'You won!', title: win.title, icon: win.icon, code: win.code,
            text: ['Use this code at checkout to claim your prize. We have also recorded it against ' + state.email + '.'],
            action: 'Claim at checkout', next: () => { location.href = win.checkoutUrl; }, extra: 'Close' }
        : { tag: 'You won!', title: win.title, icon: win.icon,
            text: ['Your prize is recorded against ' + state.email + '. The CK Propfirm team will contact you at this address to set it up.'],
            action: 'Back to the wheel' });
    } else if (!left()) {
      show({ tag: 'Round complete', title: 'No prize this time', icon: 'flake',
        text: [state.blockedMessage || ('You used all ' + maxSpins + ' spins. Thanks for playing!')] });
    } else {
      show({ tag: remaining(), title: 'Try again', icon: 'flake', text: ['You landed on a snowflake. Give the wheel another spin.'],
        action: 'Spin again', next: spin });
    }
  }
  async function spin() {
    if (state.busy) return;
    if (!state.entered) { email.focus(); return; }
    if (!left()) { result(); return; }
    state.busy = true;
    render();
    let data;
    try {
      data = await call('spin');
    } catch (error) {
      state.busy = false;
      apply(error.data);
      render();
      show({ tag: 'Christmas giveaway', title: 'Spin not counted', icon: 'flake', text: [error.message] });
      return;
    }
    const index = data.sector;
    const target = (360 - index * 360 / sectors.length) % 360;
    const start = state.rotation;
    const finish = start + 5 * 360 + (target - start % 360 + 360) % 360;
    $('.wheel').classList.add('running');
    note(390);
    try {
      if (!reducedMotion.matches && disk.animate) {
        const motion = disk.animate(
          [{ transform: 'rotate(' + start + 'deg)' }, { transform: 'rotate(' + finish + 'deg)' }],
          { duration: 3700, easing: 'cubic-bezier(.12,.65,.08,1)' }
        );
        await motion.finished.catch(() => {});
      }
    } finally {
      state.rotation = target;
      disk.style.transform = 'rotate(' + target + 'deg)';
      apply(data);
      state.busy = false;
      $('.wheel').classList.remove('running');
      render();
      if (state.win) [523, 659, 784, 1047].forEach((f, i) => note(f, i * .09));
      else note(330);
      result();
    }
  }
  entry.onsubmit = async event => {
    event.preventDefault();
    if (state.entered || state.busy) return;
    const value = email.value.trim().toLowerCase();
    if (!email.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      byId('formError').textContent = 'Enter a valid address, such as name@example.com.';
      byId('formError').hidden = false;
      email.setAttribute('aria-invalid', 'true');
      email.focus();
      return;
    }
    state.email = value;
    const button = byId('unlockBtn');
    button.disabled = true;
    try {
      const data = await call('enter');
      apply(data);
      state.entered = true;
      render();
      // A returning winner, or someone out of spins, sees where they stand straight away.
      if (state.win || !left()) result(); else spinButton.focus({ preventScroll: true });
    } catch (error) {
      byId('formError').textContent = error.message;
      byId('formError').hidden = false;
    } finally {
      button.disabled = false;
    }
  };
  email.oninput = () => {
    byId('formError').hidden = true;
    email.removeAttribute('aria-invalid');
  };
  hub.onclick = spin;
  spinButton.onclick = spin;
  render();

  // Snow is decorative. Keep it still if the visitor requests reduced motion.
  const snow = byId('snow'), ctx = snow.getContext('2d');
  const flakes = Array.from({length:100}, () => [Math.random(), Math.random(), .6 + Math.random()*1.5, Math.random()*12]);
  let frame;
  function paint(time) {
    const width=snow.width, height=snow.height;
    ctx.clearRect(0,0,width,height);
    for (const [x,y,r,phase] of flakes) {
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,246,255,' + (.2+r*.15) + ')';
      ctx.arc(x*width+Math.sin(phase+time*.00045)*14, (y*height+time*r*.012)%height, r, 0, Math.PI*2);
      ctx.fill();
    }
    if (!reducedMotion.matches && !document.hidden) frame=requestAnimationFrame(paint);
  }
  function resize() {
    cancelAnimationFrame(frame);
    snow.width=snow.clientWidth; snow.height=snow.clientHeight;
    paint(0);
  }
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',resize);
  reducedMotion.addEventListener('change',resize);
  resize();
})();
