(function () {
  'use strict';

  const WA_NUMBER = '352691625058';
  const state = {
    lang: localStorage.getItem('lang') || 'fr',
    model: null,
    tiers: 1,
    flavors: ['vanille'],
    flavorOther: '',
    placement: 'top',
    photo: false
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || I18N.fr[key] || key;
  }

  function applyLang() {
    document.documentElement.lang = state.lang;
    $$('[data-i18n]').forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    $$('[data-i18n-ph]').forEach((el) => {
      el.placeholder = t(el.dataset.i18nPh);
    });
    const toggle = $$('.lang-btn');
    toggle.forEach((btn) => btn.classList.toggle('lang-active', btn.dataset.lang === state.lang));
    $$('.model-caption').forEach((el) => {
      el.textContent = `${t('model.word')} ${el.dataset.idx}`;
    });
    renderOccasions();
    renderFlavorRows();
    renderSummary();
    updateWaLink();
    updateContactWa();
  }

  $$('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.lang === btn.dataset.lang) return;
      state.lang = btn.dataset.lang;
      localStorage.setItem('lang', state.lang);
      applyLang();
    });
  });

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          if (e.target.id === 'process-cake') e.target.classList.add('in');
          revealObserver.unobserve(e.target);
        }
      });
    },
    { threshold: 0.15 }
  );

  function initReveals() {
    $$('.reveal').forEach((el) => revealObserver.observe(el));
    const cake = $('#process-cake');
    if (cake) {
      new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              cake.classList.add('in');
              obs.disconnect();
            }
          });
        },
        { threshold: 0.4 }
      ).observe(cake);
    }
  }

  function initGallery() {
    const grid = $('#gallery-grid');
    grid.innerHTML = PHOTOS.map((thumb, i) => `
      <div class="gallery-item reveal" data-i="${i}" role="button" tabindex="0" aria-label="Photo ${i + 1}">
        <img src="${thumb}" alt="Gâteau ${i + 1}" loading="lazy" decoding="async">
      </div>
    `).join('');
    grid.addEventListener('click', (e) => {
      const item = e.target.closest('.gallery-item');
      if (item) openLightbox(Number(item.dataset.i));
    });
    grid.addEventListener('keydown', (e) => {
      const item = e.target.closest('.gallery-item');
      if (item && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        openLightbox(Number(item.dataset.i));
      }
    });
    $$('.gallery-item.reveal').forEach((el) => revealObserver.observe(el));
  }

  let lbIndex = 0;

  function openLightbox(i) {
    lbIndex = i;
    $('#lb-img').src = PHOTOS_FULL[i];
    $('#lightbox').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    $('#lightbox').hidden = true;
    document.body.style.overflow = '';
  }

  function lbMove(dir) {
    lbIndex = (lbIndex + dir + PHOTOS.length) % PHOTOS.length;
    const img = $('#lb-img');
    img.style.animation = 'none';
    img.src = PHOTOS_FULL[lbIndex];
    void img.offsetWidth;
    img.style.animation = '';
  }

  $('#lb-close').addEventListener('click', closeLightbox);
  $('#lb-prev').addEventListener('click', () => lbMove(-1));
  $('#lb-next').addEventListener('click', () => lbMove(1));
  $('#lightbox').addEventListener('click', (e) => {
    if (e.target === $('#lightbox')) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if ($('#lightbox').hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') lbMove(-1);
    if (e.key === 'ArrowRight') lbMove(1);
  });

  let touchX = null;
  $('#lightbox').addEventListener('touchstart', (e) => {
    touchX = e.touches[0].clientX;
  }, { passive: true });
  $('#lightbox').addEventListener('touchend', (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) lbMove(dx < 0 ? 1 : -1);
    touchX = null;
  }, { passive: true });

  function initModels() {
    const scroller = $('#model-scroller');
    const cards = MODELS.map((src, i) => `
      <button class="model-card" data-model="${i}" type="button">
        <img src="${src}" alt="${t('model.word')} ${String(i + 1).padStart(2, '0')}" loading="lazy" decoding="async">
        <span class="model-caption" data-idx="${String(i + 1).padStart(2, '0')}">${t('model.word')} ${String(i + 1).padStart(2, '0')}</span>
      </button>
    `).join('');
    scroller.innerHTML = cards + `
      <button class="model-card" data-model="custom" type="button">
        <span class="custom-card">✨<br>✏️</span>
        <span data-i18n="model.other">${t('model.other')}</span>
      </button>
    `;
    scroller.addEventListener('click', (e) => {
      const card = e.target.closest('.model-card');
      if (!card) return;
      $$('.model-card').forEach((c) => c.classList.remove('active'));
      card.classList.add('active');
      state.model = card.dataset.model === 'custom' ? 'custom' : Number(card.dataset.model);
      renderSummary();
      updateWaLink();
    });
  }

  function initTiers() {
    $('#tier-picker').addEventListener('click', (e) => {
      const btn = e.target.closest('.tier-btn');
      if (!btn) return;
      $$('.tier-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.tiers = Number(btn.dataset.tiers);
      state.flavors = state.flavors.slice(0, state.tiers);
      while (state.flavors.length < state.tiers) state.flavors.push('vanille');
      renderPreview();
      renderFlavorRows();
      renderSummary();
      updateWaLink();
    });
    renderPreview();
  }

  function renderPreview() {
    const preview = $('#cake-preview');
    const widths = { 1: [130], 2: [130, 105], 3: [130, 105, 82] };
    const visible = widths[state.tiers];
    const ordered = state.flavors.slice(0, state.tiers).slice().reverse();
    preview.innerHTML = ordered.map((f, i) => {
      const flavor = FLAVORS.find((x) => x.id === f) || FLAVORS[0];
      const [c1, c2] = flavor.colors;
      const w = visible[i];
      return `<div class="preview-layer" style="width:${w}px;background:linear-gradient(180deg,${c1},${c2})"></div>`;
    }).join('');
    $('#preview-hint').textContent = t('preview.hintPicked');
  }

  function renderFlavorRows() {
    const rows = $('#flavor-rows');
    const labels = { 1: 'tier.1', 2: 'tier.2', 3: 'tier.3' };
    rows.innerHTML = Array.from({ length: state.tiers }, (_, tier) => `
      <div class="flavor-row">
        <p class="flavor-row-label"><span class="flavor-dot"></span>${t(labels[state.tiers])}${state.tiers > 1 ? ` — ${t('tier.word')} ${tier + 1}` : ''}</p>
        <div class="flavor-chips">
          ${FLAVORS.map((f) => `
            <button type="button" class="flavor-chip ${state.flavors[tier] === f.id ? 'active' : ''}" data-tier="${tier}" data-flavor="${f.id}">
              <span class="f-dot" style="background:linear-gradient(180deg,${f.colors[0]},${f.colors[1]})"></span>${t('flavor.' + f.id)}
            </button>
          `).join('')}
        </div>
        ${state.flavors[tier] === 'autre' ? `<input type="text" class="flavor-other" data-tier="${tier}" placeholder="${t('flavor.otherPlaceholder')}" value="${state.flavorOther ? escapeHtml(state.flavorOther) : ''}">` : ''}
      </div>
    `).join('');
    rows.querySelectorAll('.flavor-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const tier = Number(chip.dataset.tier);
        state.flavors[tier] = chip.dataset.flavor;
        renderPreview();
        renderFlavorRows();
        renderSummary();
        updateWaLink();
      });
    });
    rows.querySelectorAll('.flavor-other').forEach((input) => {
      input.addEventListener('input', () => {
        state.flavorOther = input.value;
        renderSummary();
        updateWaLink();
      });
    });
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function renderOccasions() {
    const select = $('#f-occasion');
    const prev = select.value;
    select.innerHTML = OCCASIONS.map((o) => `<option value="${o}">${t('occ.' + o)}</option>`).join('');
    if (prev && OCCASIONS.includes(prev)) select.value = prev;
    if (!select.dataset.bound) {
      select.dataset.bound = '1';
      ['change', 'input'].forEach((evt) => {
        ['f-occasion', 'f-servings', 'f-message', 'f-date', 'f-name'].forEach((id) => {
          document.getElementById(id).addEventListener(evt, () => {
            renderSummary();
            updateWaLink();
          });
        });
      });
    }
  }

  function flavorLabel(id, tier) {
    if (id === 'autre') {
      return state.flavorOther ? `${t('flavor.autre')} (${state.flavorOther})` : t('flavor.autre');
    }
    return t('flavor.' + id);
  }

  function renderSummary() {
    const s = $('#summary');
    const modelLabel = state.model === null
      ? t('model.none')
      : state.model === 'custom'
        ? t('model.other')
        : `${t('model.word')} ${String(state.model + 1).padStart(2, '0')}`;
    const flavorsText = state.flavors
      .slice(0, state.tiers)
      .map((f, i) => state.tiers > 1 ? `${i + 1}: ${flavorLabel(f, i)}` : flavorLabel(f, i))
      .join(' · ');
    const rows = [
      ['model.label', modelLabel],
      ['tiers.label', t('tier.' + state.tiers)],
      ['flavors.label', flavorsText],
      ['occasion.label', t('occ.' + $('#f-occasion').value || 'autre')],
      ['servings.label', $('#f-servings').value ? $('#f-servings').value : '—'],
      ['message.label', $('#f-message').value ? `« ${$('#f-message').value} » (${t('place.' + state.placement)})` : '—'],
      ['date.label', $('#f-date').value ? $('#f-date').value : '—'],
      ['name.label', $('#f-name').value ? $('#f-name').value : '—'],
      ['photo.label', state.photo ? t('photo.yes') : t('photo.no')]
    ];
    s.innerHTML = rows.map(([k, v]) => `
      <div class="summary-row"><span class="summary-key">${t(k)}</span><span class="summary-val">${escapeHtml(String(v))}</span></div>
    `).join('');
  }

  function updateProgress() {
    let filled = 0;
    if (state.model !== null) filled++;
    filled++;
    filled++;
    if ($('#f-occasion').value || $('#f-message').value || $('#f-date').value) filled++;
    filled++;
    filled++;
    $('#config-progress').style.width = Math.min(100, (filled / 6) * 100) + '%';
  }

  function updateWaLink() {
    updateProgress();
    const modelLabel = state.model === null
      ? t('model.none')
      : state.model === 'custom'
        ? t('wa.custom')
        : `${t('model.word')} ${String(state.model + 1).padStart(2, '0')} (${t('wa.photoRef') || 'photo'} ${String(state.model + 1).padStart(2, '0')})`;
    const flavorsText = state.flavors
      .slice(0, state.tiers)
      .map((f, i) => state.tiers > 1 ? `${t('tier.word')} ${i + 1} : ${flavorLabel(f, i)}` : flavorLabel(f, i))
      .join(' · ');
    const lines = [
      t('wa.line1'),
      '',
      `🍰 ${t('wa.model')} : ${modelLabel}`,
      `🎓 ${t('wa.tiers')} : ${t('tier.' + state.tiers)}`,
      `🍓 ${t('wa.flavors')} : ${flavorsText}`
    ];
    const occasion = $('#f-occasion') ? $('#f-occasion').value : '';
    if (occasion) lines.push(`🎉 ${t('wa.occasion')} : ${t('occ.' + occasion)}`);
    if ($('#f-servings') && $('#f-servings').value) lines.push(`🍴 ${t('wa.servings')} : ${$('#f-servings').value}`);
    if ($('#f-message') && $('#f-message').value) lines.push(`✍️ ${t('wa.message')} : « ${$('#f-message').value} » (${t('place.' + state.placement)})`);
    if ($('#f-date') && $('#f-date').value) lines.push(`📅 ${t('wa.date')} : ${$('#f-date').value}`);
    if ($('#f-name') && $('#f-name').value) lines.push(`🙋 ${t('wa.name')} : ${$('#f-name').value}`);
    if (state.photo) lines.push('', t('wa.photo'));
    $('#wa-btn').href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  function initPlacement() {
    $('#placement-picker').addEventListener('click', (e) => {
      const btn = e.target.closest('.flavor-chip');
      if (!btn) return;
      $$('#placement-picker .flavor-chip').forEach((c) => c.classList.remove('active'));
      btn.classList.add('active');
      state.placement = btn.dataset.placement;
      renderSummary();
      updateWaLink();
    });
  }

  function initPhoto() {
    const input = $('#f-photo');
    const preview = $('#photo-preview');
    const placeholder = $('#photo-placeholder');
    const removeBtn = $('#photo-remove');
    const drop = $('#photo-drop');

    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        preview.src = reader.result;
        preview.hidden = false;
        placeholder.hidden = true;
        removeBtn.hidden = false;
        state.photo = true;
        renderSummary();
        updateWaLink();
      };
      reader.readAsDataURL(file);
    });

    removeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      input.value = '';
      preview.hidden = true;
      preview.removeAttribute('src');
      placeholder.hidden = false;
      removeBtn.hidden = true;
      state.photo = false;
      renderSummary();
      updateWaLink();
    });

    ['dragover', 'dragleave', 'drop'].forEach((evt) => {
      drop.addEventListener(evt, (e) => {
        e.preventDefault();
        drop.classList.toggle('dragover', evt === 'dragover');
        if (evt === 'drop' && e.dataTransfer.files.length) {
          input.files = e.dataTransfer.files;
          input.dispatchEvent(new Event('change'));
        }
      });
    });
  }

  function updateContactWa() {
    const name = $('#c-name') ? $('#c-name').value.trim() : '';
    const message = $('#c-message') ? $('#c-message').value.trim() : '';
    const lines = [t('wa.line1'), '', `❓ ${t('cform.wa')} :`];
    if (message) lines.push(message);
    if (name) lines.push('', `🙋 ${t('wa.name')} : ${name}`);
    $('#c-wa-btn').href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  function initContactForm() {
    ['c-name', 'c-message'].forEach((id) => {
      ['change', 'input'].forEach((evt) => {
        document.getElementById(id).addEventListener(evt, updateContactWa);
      });
    });
    updateContactWa();
  }

  $('#year').textContent = new Date().getFullYear();

  applyLang();
  initReveals();
  initGallery();
  initModels();
  initTiers();
  renderOccasions();
  renderSummary();
  updateWaLink();
  initPlacement();
  initPhoto();
  initContactForm();
})();
