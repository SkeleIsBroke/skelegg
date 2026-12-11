(() => {
  const content = document.getElementById('build-content');
  const params = new URLSearchParams(window.location.search);
  const buildId = params.get('id') || 'sn700-crit';
  let buildData;
  let activeVariant = 'lowHp';
  let secondaryWeaponIndex = 0;

  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));

  const imageMarkup = (item, label) => item.image
    ? `<img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name || label)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'image-placeholder',textContent:'ADD IMAGE'}))">`
    : `<span class="image-placeholder">ADD IMAGE</span>`;

  function itemCard(item, slot = '') {
    const details = [];
    if (item.description) details.push(`<p>${escapeHTML(item.description)}</p>`);
    if (item.mod) details.push(`<p><b>Mod:</b> ${escapeHTML(item.mod)}</p>`);
    if (item.suffix) details.push(`<p><b>Suffix:</b> ${escapeHTML(item.suffix)}</p>`);
    if (item.hide) details.push(`<p><b>Hide:</b> ${escapeHTML(item.hide)}</p>`);
    if (item.calibration) details.push(`<p><b>Calibration:</b> ${escapeHTML(item.calibration)}</p>`);
    if (item.substat) details.push(`<p><b>Substat:</b> ${escapeHTML(item.substat)}</p>`);
    if (item.reason) details.push(`<p><b>Why it is used:</b> ${escapeHTML(item.reason)}</p>`);
    if (Array.isArray(item.notes)) item.notes.forEach(note => details.push(`<p>${escapeHTML(note)}</p>`));
    return `
      <button class="inspection-card" type="button" aria-expanded="false">
        <span class="inspection-image">${imageMarkup(item, slot)}</span>
        <span class="inspection-caption">
          <span class="inspection-slot">${escapeHTML(slot || item.slot || 'EQUIPMENT')}</span>
          <strong>${escapeHTML(item.name || 'Item name needed')}</strong>
          <span class="inspection-hint">${escapeHTML(item.short || 'Hover or tap to inspect')}</span>
        </span>
        <span class="inspection-panel">
          <strong>${escapeHTML(item.name || 'Item details')}</strong>
          ${details.join('') || '<p>Details will be added here.</p>'}
        </span>
      </button>`;
  }

  function section(title, subtitle, cards, extraClass = '') {
    return `<section class="detail-section build-block ${extraClass}">
      <div class="build-section-heading"><div><span class="eyebrow">LOADOUT</span><h2>${escapeHTML(title)}</h2></div>${subtitle ? `<p>${escapeHTML(subtitle)}</p>` : ''}</div>
      <div class="inspection-grid">${cards.join('')}</div>
    </section>`;
  }

  function renderVariant() {
    const variant = buildData.variants[activeVariant];
    if (!variant) {
      document.getElementById('variant-content').innerHTML = `
        <section class="detail-section coming-soon">
          <span class="eyebrow">IN DEVELOPMENT</span>
          <h2>High-HP Critical Build</h2>
          <p>The High-HP setup will be added when its equipment and mod choices are finalised.</p>
        </section>`;
      return;
    }

    const weapons = variant.weapons || {};
    const primary = weapons.primary ? [itemCard(weapons.primary, 'PRIMARY WEAPON')] : [];
    const secondary = (weapons.secondary || []).map(item => itemCard(item, 'SECONDARY WEAPON'));
    const melee = weapons.melee ? [itemCard(weapons.melee, 'MELEE')] : [];
    secondaryWeaponIndex = 0;

    const armourCards = (variant.armour || []).map(item => itemCard(item, item.slot));
    const foodCards = (variant.foodBuffs || []).map(item => itemCard(item, item.type));
    const deviationCards = (variant.deviations || []).map(item => itemCard(item, 'DEVIATION'));

    const weaponSection = `<section class="detail-section build-block">
      <div class="build-section-heading"><div><span class="eyebrow">WEAPON SETUP</span><h2>Weapons</h2></div><p>Inspect each item for its role and recommended setup.</p></div>
      <div class="weapon-layout">
        <div class="weapon-primary">${primary.join('')}</div>
        <div class="weapon-secondary-wrap">
          <div class="weapon-switch-head"><div><span class="inspection-slot">SECONDARY WEAPON</span><h3 id="secondary-name">${escapeHTML((weapons.secondary || [])[0]?.name || 'Not set')}</h3></div>
            <div class="weapon-switch-buttons"><button type="button" id="secondary-prev" aria-label="Previous secondary weapon">‹</button><button type="button" id="secondary-next" aria-label="Next secondary weapon">›</button></div>
          </div>
          <div id="secondary-card" class="secondary-card">${secondary[0] || '<p>No secondary weapon added.</p>'}</div>
          <p class="switch-note">Use the arrows to switch between secondary weapon options.</p>
        </div>
        <div class="weapon-melee">${melee.join('')}</div>
      </div>
    </section>`;

    const armourSection = section(
      'Armour',
      'Six armour slots. The Key Gear is the build-defining piece.',
      armourCards,
      'armour-section'
    );
    const foodSection = section('Chef Food & Drink Buffs', 'Choose two food buffs and two drink buffs.', foodCards);
    const deviationSection = section('Deviation', 'Recommended companion and setup.', deviationCards);

    const notes = variant.notes || [];
    const notesSection = `<section class="detail-section build-block">
      <div class="build-section-heading"><div><span class="eyebrow">HOW TO PLAY</span><h2>Build Notes</h2></div></div>
      <div class="build-notes-grid">${notes.map(note => `<article class="build-note"><h3>${escapeHTML(note.title)}</h3><p>${escapeHTML(note.text)}</p></article>`).join('')}</div>
    </section>`;

    document.getElementById('variant-content').innerHTML = weaponSection + armourSection + foodSection + deviationSection + notesSection;
    wireInspectionCards();
    wireSecondarySwitch(weapons.secondary || []);
  }

  function wireInspectionCards() {
    document.querySelectorAll('.inspection-card').forEach(card => {
      card.addEventListener('click', () => {
        const open = card.classList.toggle('is-open');
        card.setAttribute('aria-expanded', String(open));
      });
    });
  }

  function wireSecondarySwitch(items) {
    const prev = document.getElementById('secondary-prev');
    const next = document.getElementById('secondary-next');
    if (!prev || !next || items.length < 2) {
      if (prev) prev.disabled = true;
      if (next) next.disabled = true;
      return;
    }
    const show = () => {
      document.getElementById('secondary-name').textContent = items[secondaryWeaponIndex].name;
      document.getElementById('secondary-card').innerHTML = itemCard(items[secondaryWeaponIndex], 'SECONDARY WEAPON');
      wireInspectionCards();
    };
    prev.addEventListener('click', () => { secondaryWeaponIndex = (secondaryWeaponIndex - 1 + items.length) % items.length; show(); });
    next.addEventListener('click', () => { secondaryWeaponIndex = (secondaryWeaponIndex + 1) % items.length; show(); });
  }

  function renderPage() {
    document.title = `${buildData.title} — SkeleGG`;
    content.innerHTML = `
      <section class="build-hero build-hero-new">
        <span class="eyebrow">ONCE HUMAN / ${escapeHTML(buildData.category || 'BUILD GUIDE')}</span>
        <h1>${escapeHTML(buildData.title)}</h1>
        <p>${escapeHTML(buildData.description)}</p>
        <div class="build-meta"><span>${escapeHTML(buildData.playstyle || 'Critical-focused')}</span><span>${escapeHTML(buildData.difficulty || 'Intermediate')}</span><span>SN700 FINALE</span></div>
      </section>
      <section class="variant-area">
        <div class="variant-heading"><div><span class="eyebrow">CHOOSE YOUR SETUP</span><h2>Build Variants</h2></div><p>Same weapon core, different armour and survivability approach.</p></div>
        <div class="variant-tabs" role="tablist" aria-label="Build variants">
          <button type="button" class="variant-tab is-active" data-variant="lowHp" role="tab" aria-selected="true">Low-HP Critical <small>End game</small></button>
          <button type="button" class="variant-tab" data-variant="highHp" role="tab" aria-selected="false">High-HP Critical <small>Coming soon</small></button>
        </div>
      </section>
      <div id="variant-content"></div>`;

    document.querySelectorAll('.variant-tab').forEach(tab => tab.addEventListener('click', () => {
      activeVariant = tab.dataset.variant;
      document.querySelectorAll('.variant-tab').forEach(button => {
        const selected = button === tab;
        button.classList.toggle('is-active', selected);
        button.setAttribute('aria-selected', String(selected));
      });
      renderVariant();
    }));
    renderVariant();
  }

  fetch('builds.json')
    .then(response => { if (!response.ok) throw new Error(`Could not load builds.json (${response.status})`); return response.json(); })
    .then(data => {
      buildData = (data.builds || []).find(item => item.id === buildId);
      if (!buildData) throw new Error(`Build "${buildId}" was not found in builds.json`);
      renderPage();
    })
    .catch(error => {
      console.error(error);
      content.innerHTML = `<section class="detail-section"><h2>Build could not be loaded</h2><p>${escapeHTML(error.message)}</p><p>Check that build.html, build-page.js and builds.json are in the same folder.</p></section>`;
    });
})();
