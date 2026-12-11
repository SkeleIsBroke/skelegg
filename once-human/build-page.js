(() => {
  const content = document.getElementById('build-content');
  const params = new URLSearchParams(window.location.search);
  const buildId = params.get('id') || 'sn700-crit';

  let buildData = null;
  let activeVariant = 'lowHp';
  let secondaryItems = [];
  let secondaryIndex = 0;
  let swapTurns = 0;

  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));

  /* Text-only fields shown on every card, in this order (label -> key in builds.json) */
  const TEXT_FIELDS = [
    ['Suffix', 'suffix'],
    ['Calibration', 'calibration'],
    ['Why it is used', 'reason']
  ];

  /* Fields that can hold a picture: mod / hide.
     Each can be a plain string, one {name, image, note} object, or an array of them. */
  const VISUAL_FIELDS = [
    ['Mod', 'mod'],
    ['Hide', 'hide']
  ];

  const imageMarkup = (item, label) => item.image
    ? `<img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name || label)}" loading="lazy">`
    : `<span class="image-placeholder">ADD IMAGE</span>`;

  function normalizeVisual(value) {
    if (!value) return [];
    return (Array.isArray(value) ? value : [value]).map(entry =>
      typeof entry === 'string'
        ? { name: entry, hasSlot: false }
        : { ...entry, hasSlot: true }
    );
  }

  function chipMarkup(entry) {
    const thumb = entry.hasSlot
      ? `<span class="chip-thumb">${entry.image
          ? `<img src="${escapeHTML(entry.image)}" alt="${escapeHTML(entry.name)}" loading="lazy">`
          : '+'}</span>`
      : '';
    return `<span class="mod-chip">${thumb}
      <span class="chip-text">
        <span class="chip-name">${escapeHTML(entry.name)}</span>
        ${entry.note ? `<span class="chip-note">${escapeHTML(entry.note)}</span>` : ''}
      </span></span>`;
  }

  /* Cards are static: all information is always visible (no hover, no click). */
  function itemCard(item, slot = '') {
    const details = [];
    if (item.description) details.push(`<p class="item-description">${escapeHTML(item.description)}</p>`);

    VISUAL_FIELDS.forEach(([label, key]) => {
      const entries = normalizeVisual(item[key]);
      if (!entries.length) return;
      details.push(`<div class="detail-row"><span class="detail-label">${label}</span><div class="chip-list">${entries.map(chipMarkup).join('')}</div></div>`);
    });

    TEXT_FIELDS.forEach(([label, key]) => {
      if (item[key]) details.push(`<p><b>${label}:</b> ${escapeHTML(item[key])}</p>`);
    });

    return `
      <article class="inspection-card">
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

  function secondaryMarkup() {
    if (!secondaryItems.length) return '<p class="switch-note">No secondary weapon added.</p>';
    const label = secondaryItems.length > 1
      ? `SECONDARY WEAPON ${secondaryIndex + 1}/${secondaryItems.length}`
      : 'SECONDARY WEAPON';
    return itemCard(secondaryItems[secondaryIndex], label);
  }

  function updateSecondary() {
    const card = document.getElementById('secondary-card');
    if (card) card.innerHTML = secondaryMarkup();
    const icon = document.querySelector('#secondary-swap .swap-icon');
    if (icon) icon.style.transform = `rotate(${swapTurns * 180}deg)`;
  }

  const SWAP_ICON = `<svg class="swap-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 0-15-6.7L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15 6.7l3-2.7"/><path d="M16 16h5v5"/></svg>`;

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
    secondaryItems = weapons.secondary || [];
    secondaryIndex = 0;
    swapTurns = 0;

    /* Build notes come first */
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
          <div class="weapon-secondary-wrap">
            <div id="secondary-card" class="secondary-card" aria-live="polite"></div>
            ${secondaryItems.length > 1
              ? `<button type="button" id="secondary-swap" class="swap-btn" aria-label="Swap secondary weapon" title="Swap secondary weapon">${SWAP_ICON}<span>Swap</span></button>`
              : ''}
          </div>
          <div class="weapon-melee">${weapons.melee ? itemCard(weapons.melee, 'MELEE') : ''}</div>
        </div>
      </section>`;

    const armorSection = section(
      'Armor',
      'Six armor slots. The Key Gear is the build-defining piece.',
      (variant.armor || []).map(item => itemCard(item, item.slot)),
      'grid-3'
    );
    const foodSection = section(
      'Chef Food & Drink Buffs',
      'Choose two food buffs and two drink buffs.',
      (variant.foodBuffs || []).map(item => itemCard(item, item.type)),
      'grid-4'
    );
    const deviationSection = section(
      'Deviation',
      'Recommended companion and setup.',
      (variant.deviations || []).map(item => itemCard(item, 'DEVIATION')),
      'grid-3'
    );

    container.innerHTML = notesSection + weaponSection + armorSection + foodSection + deviationSection;
    updateSecondary();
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

  /* One set of delegated listeners — nothing needs re-wiring after a re-render. */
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

    if (event.target.closest('#secondary-swap') && secondaryItems.length > 1) {
      secondaryIndex = (secondaryIndex + 1) % secondaryItems.length;
      swapTurns += 1;
      updateSecondary();
    }
  });

  /* Broken images fall back to a placeholder (error events don't bubble, so use capture). */
  content.addEventListener('error', event => {
    const img = event.target;
    if (img.tagName !== 'IMG') return;
    const inChip = img.closest('.chip-thumb');
    const placeholder = document.createElement('span');
    if (inChip) {
      inChip.textContent = '+';
      return;
    }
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
