(() => {
  const content = document.getElementById('build-content');
  const params = new URLSearchParams(window.location.search);
  const buildId = params.get('id') || 'sn700-crit';

  let buildData = null;
  let activeVariant = 'lowHp';

  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));

  const SWAP_ICON = `<svg class="swap-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 0-15-6.7L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15 6.7l3-2.7"/><path d="M16 16h5v5"/></svg>`;

  /* ---------- Swap system ----------
     Any element with [data-swap] that contains a direct child ".swap-options"
     can be swapped: all options are rendered, only one is visible, and its
     ".swap-btn" cycles through them. Works for cards and for mod rows. */
  const swapButton = (total, label) =>
    `<button type="button" class="swap-btn" aria-label="${escapeHTML(label)}" title="${escapeHTML(label)}">${SWAP_ICON}<span>Swap</span><span class="swap-count">1/${total}</span></button>`;

  function swapCard(options, slot) {
    if (options.length < 2) return options[0] ? itemCard(options[0], slot) : '';
    return `<div class="swap-card" data-swap>
      <div class="swap-options">${options.map((item, i) => itemCard(item, slot, i > 0)).join('')}</div>
      ${swapButton(options.length, `Swap ${slot.toLowerCase()}`)}
    </div>`;
  }

  /* ---------- Cards ---------- */
  const TEXT_FIELDS = [
    ['Suffix', 'suffix'],
    ['Calibration', 'calibration'],
    ['Why it is used', 'reason']
  ];

  const VISUAL_FIELDS = [
    ['Mod', 'mod'],
    ['Hide', 'hide']
  ];

  const imageMarkup = (item, label) => item.image
    ? `<img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name || label)}" loading="lazy">`
    : `<span class="image-placeholder">ADD IMAGE</span>`;

  /* mod / hide can be a string, one {name, image, note} object, or an array of them */
  function normalizeVisual(value) {
    if (!value) return [];
    return (Array.isArray(value) ? value : [value]).map(entry =>
      typeof entry === 'string'
        ? { name: entry, hasSlot: false }
        : { ...entry, hasSlot: true }
    );
  }

  function chipMarkup(entry, hidden = false) {
    const thumb = entry.hasSlot
      ? `<span class="chip-thumb">${entry.image
          ? `<img src="${escapeHTML(entry.image)}" alt="${escapeHTML(entry.name)}" loading="lazy">`
          : '+'}</span>`
      : '';
    const notes = (entry.notes || []).map(note => `<span class="chip-note">${escapeHTML(note)}</span>`).join('');
    return `<span class="mod-chip"${hidden ? ' hidden' : ''}>${thumb}
      <span class="chip-text"><span class="chip-name">${escapeHTML(entry.name)}</span>${notes}</span>
    </span>`;
  }

  function visualRow(label, entries) {
    if (entries.length > 1) {
      return `<div class="detail-row" data-swap>
        <div class="detail-head"><span class="detail-label">${label}</span>${swapButton(entries.length, `Swap ${label.toLowerCase()}`)}</div>
        <div class="chip-list swap-options">${entries.map((entry, i) => chipMarkup(entry, i > 0)).join('')}</div>
      </div>`;
    }
    return `<div class="detail-row">
      <div class="detail-head"><span class="detail-label">${label}</span></div>
      <div class="chip-list">${entries.map(entry => chipMarkup(entry)).join('')}</div>
    </div>`;
  }

  /* Static cards: all information is always visible (no hover, no click). */
  function itemCard(item, slot = '', hidden = false) {
    const details = [];
    if (item.description) details.push(`<p class="item-description">${escapeHTML(item.description)}</p>`);

    const hasMod = normalizeVisual(item.mod).length > 0;

    VISUAL_FIELDS.forEach(([label, key]) => {
      let entries = normalizeVisual(item[key]);
      if (!entries.length) return;
      /* The suffix sits under the mod name, like on the weapons */
      entries = entries.map(entry => ({
        ...entry,
        notes: [entry.note, key === 'mod' && item.suffix ? `${item.suffix} suffix` : null].filter(Boolean)
      }));
      details.push(visualRow(label, entries));
    });

    TEXT_FIELDS.forEach(([label, key]) => {
      if (key === 'suffix' && hasMod) return; /* already shown under the mod */
      if (item[key]) details.push(`<p><b>${label}:</b> ${escapeHTML(item[key])}</p>`);
    });

    return `
      <article class="inspection-card"${hidden ? ' hidden' : ''}>
        <div class="inspection-image">${imageMarkup(item, slot)}</div>
        <div class="inspection-caption">
          <span class="inspection-slot">${escapeHTML(slot || item.slot || 'EQUIPMENT')}</span>
          <h3>${escapeHTML(item.name || 'Item name needed')}</h3>
        </div>
        <div class="inspection-panel">
          ${details.join('') || '<p>Details will be added here.</p>'}
        </div>
      </article>`;
  }

  function section(title, subtitle, cards, gridClass = '') {
    return `<section class="detail-section build-block">
      <div class="build-section-heading">
        <div><span class="eyebrow">LOADOUT</span><h2>${escapeHTML(title)}</h2></div>
        ${subtitle ? `<p>${escapeHTML(subtitle)}</p>` : ''}
      </div>
      <div class="inspection-grid ${gridClass}">${cards.join('')}</div>
    </section>`;
  }

  /* ---------- Variant + page ---------- */
  function renderVariant() {
    const container = document.getElementById('variant-content');
    const variant = buildData.variants?.[activeVariant];

    if (!variant) {
      const label = activeVariant === 'highHp' ? 'High-HP Critical Build' : 'This build';
      container.innerHTML = `
        <section class="detail-section build-block coming-soon">
          <span class="eyebrow">IN DEVELOPMENT</span>
          <h2>${escapeHTML(label)}</h2>
          <p>This setup will be added when its equipment and mod choices are finalized.</p>
        </section>`;
      return;
    }

    const weapons = variant.weapons || {};

    const notes = variant.notes || [];
    const notesSection = notes.length ? `
      <section class="detail-section build-block">
        <div class="build-section-heading"><div><span class="eyebrow">HOW TO PLAY</span><h2>Build Notes</h2></div></div>
        <div class="build-notes-grid">
          ${notes.map(note => `<article class="build-note"><h3>${escapeHTML(note.title)}</h3><p>${escapeHTML(note.text)}</p></article>`).join('')}
        </div>
      </section>` : '';

    const weaponSection = `
      <section class="detail-section build-block">
        <div class="build-section-heading">
          <div><span class="eyebrow">WEAPON SETUP</span><h2>Weapons</h2></div>
          <p>Primary, secondary and melee options with their mods and calibration.</p>
        </div>
        <div class="weapon-layout">
          <div class="weapon-primary">${weapons.primary ? itemCard(weapons.primary, 'PRIMARY WEAPON') : ''}</div>
          <div class="weapon-secondary-wrap">${swapCard(weapons.secondary || [], 'SECONDARY WEAPON')}</div>
          <div class="weapon-melee">${weapons.melee ? itemCard(weapons.melee, 'MELEE') : ''}</div>
        </div>
      </section>`;

    const armorSection = section(
      'Armor',
      'Six armor slots. The Key Gear is the build-defining piece.',
      (variant.armor || []).map(item => itemCard(item, item.slot)),
      'grid-3'
    );

    /* A food/drink entry with "options" becomes a swappable card */
    const foodSection = section(
      'Chef Food & Drink Buffs',
      'Choose two food buffs and two drink buffs.',
      (variant.foodBuffs || []).map(item =>
        item.options ? swapCard(item.options, item.type) : itemCard(item, item.type)
      ),
      'grid-4'
    );

    const deviationSection = section(
      'Deviation',
      'Recommended companion and setup.',
      (variant.deviations || []).map(item => itemCard(item, 'DEVIATION')),
      'grid-3'
    );

    container.innerHTML = notesSection + weaponSection + armorSection + foodSection + deviationSection;
  }

  function renderPage() {
    document.title = `${buildData.title} — SkeleGG`;
    const variants = buildData.variants || {};
    const tab = (key, label, note, active) => `
      <button type="button" class="variant-tab${active ? ' is-active' : ''}" data-variant="${key}" role="tab" aria-selected="${active}">
        ${escapeHTML(label)} <small>${escapeHTML(note)}</small>
      </button>`;

    content.innerHTML = `
      <section class="build-hero build-hero-new">
        <span class="eyebrow">ONCE HUMAN / ${escapeHTML(buildData.category || 'BUILD GUIDE')}</span>
        <h1>${escapeHTML(buildData.title)}</h1>
        <p>${escapeHTML(buildData.description)}</p>
        <div class="build-meta">
          <span>${escapeHTML(buildData.playstyle || 'Critical-focused')}</span>
          <span>${escapeHTML(buildData.difficulty || 'Intermediate')}</span>
          <span>SN700 FINALE</span>
        </div>
      </section>
      <section class="variant-area">
        <div class="variant-heading">
          <div><span class="eyebrow">CHOOSE YOUR SETUP</span><h2>Build Variants</h2></div>
          <p>Same weapon core, different armor and survivability approach.</p>
        </div>
        <div class="variant-tabs" role="tablist" aria-label="Build variants">
          ${tab('lowHp', 'Low-HP Critical', 'End game', true)}
          ${tab('highHp', 'High-HP Critical', variants.highHp ? 'Available' : 'Coming soon', false)}
        </div>
      </section>
      <div id="variant-content"></div>`;

    renderVariant();
  }

  /* ---------- Events (delegated, nothing to re-wire after renders) ---------- */
  content.addEventListener('click', event => {
    const tab = event.target.closest('.variant-tab');
    if (tab) {
      activeVariant = tab.dataset.variant;
      content.querySelectorAll('.variant-tab').forEach(button => {
        const selected = button === tab;
        button.classList.toggle('is-active', selected);
        button.setAttribute('aria-selected', String(selected));
      });
      renderVariant();
      return;
    }

    const button = event.target.closest('.swap-btn');
    if (!button) return;
    const group = button.closest('[data-swap]');
    const box = group?.querySelector(':scope > .swap-options');
    if (!box || box.children.length < 2) return;

    const options = [...box.children];
    const current = options.findIndex(option => !option.hidden);
    const next = (current + 1) % options.length;
    options.forEach((option, i) => { option.hidden = i !== next; });

    const turns = (Number(button.dataset.turns) || 0) + 1;
    button.dataset.turns = turns;
    button.querySelector('.swap-icon').style.transform = `rotate(${turns * 180}deg)`;
    button.querySelector('.swap-count').textContent = `${next + 1}/${options.length}`;
  });

  /* Broken images fall back to a placeholder (error events don't bubble, so use capture). */
  content.addEventListener('error', event => {
    const img = event.target;
    if (img.tagName !== 'IMG') return;
    const thumb = img.closest('.chip-thumb');
    if (thumb) { thumb.textContent = '+'; return; }
    const placeholder = document.createElement('span');
    placeholder.className = 'image-placeholder';
    placeholder.textContent = 'ADD IMAGE';
    img.replaceWith(placeholder);
  }, true);

  fetch('builds.json')
    .then(response => {
      if (!response.ok) throw new Error(`Could not load builds.json (${response.status})`);
      return response.json();
    })
    .then(data => {
      buildData = (data.builds || []).find(item => item.id === buildId);
      if (!buildData) throw new Error(`Build "${buildId}" was not found in builds.json`);
      renderPage();
    })
    .catch(error => {
      console.error(error);
      content.innerHTML = `<section class="detail-section build-block">
        <h2>Build could not be loaded</h2>
        <p>${escapeHTML(error.message)}</p>
        <p>Check that build.html, build-page.js and builds.json are in the same folder.</p>
      </section>`;
    });
})();
