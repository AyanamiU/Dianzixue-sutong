(function () {
  const slides = Array.from(document.querySelectorAll('.slide'));
  if (!slides.length) return;

  const deckId = document.body.dataset.deckId || location.pathname;
  const deckTitle = document.body.dataset.deckTitle || document.title;
  const prevDeckUrl = document.body.dataset.prevDeck || '';
  const prevDeckLabel = document.body.dataset.prevLabel || '上一章';
  const nextDeckUrl = document.body.dataset.nextDeck || '';
  const nextDeckLabel = document.body.dataset.nextLabel || '下一章';

  let current = 0;
  let notesOpen = window.innerWidth >= 1080 ? true : true;

  // Inject Topbar
  const topbar = document.createElement('header');
  topbar.className = 'deck-topbar';
  topbar.innerHTML = `
    <div class="topbar-left">
      <a class="home-btn" href="index.html">🏠 课程目录</a>
      <span class="deck-title-badge">${deckTitle}</span>
    </div>
    <div class="topbar-right">
      <button class="tool-btn" id="btn-toc" title="目录 (T)">📑 目录</button>
      <button class="tool-btn" id="btn-grid" title="总览 (G)">⊞ 概览</button>
      <button class="tool-btn active" id="btn-notes" title="显示/隐藏逐字精讲 (N)">🐱 逐字讲解</button>
      <button class="tool-btn" id="btn-reveal-all" title="展开当前页所有推导步骤">✨ 展开步骤</button>
      <span class="slide-counter" id="slide-counter">1 / ${slides.length}</span>
    </div>
  `;
  document.body.prepend(topbar);

  // Progress bar
  const track = document.createElement('div');
  track.className = 'progress-track';
  track.innerHTML = '<div class="progress-fill" id="progress-fill"></div>';
  topbar.after(track);

  // Wrap slide stage + notes panel inside .deck-shell
  const stage = document.querySelector('.slide-stage');
  const shell = document.createElement('main');
  shell.className = 'deck-shell';
  stage.parentNode.insertBefore(shell, stage);
  shell.appendChild(stage);

  const notesPanel = document.createElement('aside');
  notesPanel.className = 'notes-panel';
  notesPanel.id = 'notes-panel';
  notesPanel.innerHTML = `
    <div class="notes-header">
      <span>🐱 猫猫老师 · 逐字精讲</span>
      <span style="font-size:11.5px;font-weight:500;opacity:.8;">按 N 收起</span>
    </div>
    <div class="notes-body" id="notes-body"></div>
  `;
  shell.appendChild(notesPanel);

  // Footer nav
  const footer = document.createElement('footer');
  footer.className = 'deck-footer';
  footer.innerHTML = `
    <div style="display:flex;gap:8px;align-items:center;">
      <button class="nav-btn" id="btn-prev">← 上一页</button>
      ${prevDeckUrl ? `<a class="nav-btn" href="${prevDeckUrl}" id="link-prev-deck" style="display:none;">⏮ ${prevDeckLabel}</a>` : ''}
    </div>
    <div class="footer-hint">快捷键：<span class="code-chip">←</span> <span class="code-chip">→</span> / <span class="code-chip">Space</span> 翻页与推演步骤 · <span class="code-chip">N</span> 逐字讲解 · <span class="code-chip">T</span> 目录 · <span class="code-chip">G</span> 概览</div>
    <div style="display:flex;gap:8px;align-items:center;">
      <button class="nav-btn primary" id="btn-next">下一页 →</button>
      ${nextDeckUrl ? `<a class="nav-btn primary" href="${nextDeckUrl}" id="link-next-deck" style="display:none;">${nextDeckLabel} ⏭</a>` : ''}
    </div>
  `;
  document.body.appendChild(footer);

  // Overlay backdrop
  const backdrop = document.createElement('div');
  backdrop.className = 'overlay-backdrop';
  document.body.appendChild(backdrop);

  // TOC drawer
  const tocDrawer = document.createElement('nav');
  tocDrawer.className = 'toc-drawer';
  const tocItemsHtml = slides.map((s, i) => {
    const title = s.dataset.title || (s.querySelector('h1,h2')?.textContent || `第 ${i + 1} 页`).trim();
    return `<button class="toc-item" data-idx="${i}"><span class="toc-num">${String(i + 1).padStart(2, '0')}</span><span>${title}</span></button>`;
  }).join('');
  tocDrawer.innerHTML = `
    <div class="toc-header">
      <span>本讲目录（共 ${slides.length} 页）</span>
      <button class="tool-btn" id="btn-toc-close">✕</button>
    </div>
    <div class="toc-list">${tocItemsHtml}</div>
  `;
  document.body.appendChild(tocDrawer);

  // Grid overview modal
  const gridModal = document.createElement('div');
  gridModal.className = 'grid-modal';
  const gridItemsHtml = slides.map((s, i) => {
    const title = s.dataset.title || (s.querySelector('h1,h2')?.textContent || `第 ${i + 1} 页`).trim();
    const kicker = (s.querySelector('.slide-kicker')?.textContent || '').trim();
    return `<button class="grid-card" data-idx="${i}">
      <div class="g-num">SLIDE ${String(i + 1).padStart(2, '0')}</div>
      <div class="g-title">${title}</div>
      ${kicker ? `<div class="g-sub">${kicker}</div>` : ''}
    </button>`;
  }).join('');
  gridModal.innerHTML = `
    <div class="toc-header">
      <span>页面总览 · ${deckTitle}</span>
      <button class="tool-btn" id="btn-grid-close">✕ 关闭</button>
    </div>
    <div class="grid-body">${gridItemsHtml}</div>
  `;
  document.body.appendChild(gridModal);

  // Initialize steps on slides that contain .step-item
  slides.forEach((slide) => {
    const steps = Array.from(slide.querySelectorAll('.step-item'));
    if (!steps.length) return;
    steps.forEach((st, idx) => {
      if (idx > 0) st.classList.add('hidden-step');
      st.addEventListener('click', () => {
        if (st.classList.contains('hidden-step')) {
          st.classList.remove('hidden-step');
          updateStepButtons(slide);
        }
      });
    });

    const ctrl = document.createElement('div');
    ctrl.className = 'step-controls';
    ctrl.innerHTML = `
      <button class="step-btn" data-action="next-step">👉 点我看下一步推理</button>
      <button class="step-btn secondary" data-action="all-steps">一次展开全部步骤</button>
      <button class="step-btn secondary" data-action="reset-steps">重置步骤重推一遍</button>
    `;
    const anchor = slide.querySelector('.steps-anchor') || steps[steps.length - 1].parentElement;
    anchor.appendChild(ctrl);

    ctrl.querySelector('[data-action="next-step"]').addEventListener('click', () => {
      revealNextStep(slide);
    });
    ctrl.querySelector('[data-action="all-steps"]').addEventListener('click', () => {
      steps.forEach(st => st.classList.remove('hidden-step'));
      updateStepButtons(slide);
    });
    ctrl.querySelector('[data-action="reset-steps"]').addEventListener('click', () => {
      steps.forEach((st, idx) => {
        if (idx > 0) st.classList.add('hidden-step');
        else st.classList.remove('hidden-step');
      });
      updateStepButtons(slide);
    });
    updateStepButtons(slide);
  });

  function updateStepButtons(slide) {
    const hidden = slide.querySelectorAll('.step-item.hidden-step').length;
    const btn = slide.querySelector('[data-action="next-step"]');
    if (!btn) return;
    if (hidden > 0) {
      btn.style.display = 'inline-flex';
      btn.textContent = `👉 点我看下一步推理（还剩 ${hidden} 步）`;
    } else {
      btn.style.display = 'none';
    }
  }

  function revealNextStep(slide) {
    const nextHidden = slide.querySelector('.step-item.hidden-step');
    if (nextHidden) {
      nextHidden.classList.remove('hidden-step');
      nextHidden.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      updateStepButtons(slide);
      return true;
    }
    return false;
  }

  // Initialize quizzes
  document.querySelectorAll('.quiz').forEach((quiz) => {
    const opts = Array.from(quiz.querySelectorAll('.quiz-opt'));
    const fb = quiz.querySelector('.quiz-feedback');
    opts.forEach((opt) => {
      opt.addEventListener('click', () => {
        opts.forEach(o => o.classList.remove('correct', 'wrong'));
        const isRight = opt.dataset.correct === 'true';
        opt.classList.add(isRight ? 'correct' : 'wrong');
        if (!isRight) {
          const right = opts.find(o => o.dataset.correct === 'true');
          if (right) right.classList.add('correct');
        }
        if (fb) {
          fb.classList.add('show');
          const prefix = isRight ? '✅ <strong>答对啦！</strong>' : '💡 <strong>差点点，看这里：</strong>';
          fb.innerHTML = prefix + (opt.dataset.explain || fb.dataset.defaultExplain || '');
        }
      });
    });
  });

  function saveProgress(idx) {
    try {
      const store = JSON.parse(localStorage.getItem('dianzixue_slide_progress') || '{}');
      const prevMax = store[deckId]?.max || 0;
      store[deckId] = {
        current: idx,
        max: Math.max(prevMax, idx + 1),
        total: slides.length,
        updated: Date.now()
      };
      localStorage.setItem('dianzixue_slide_progress', JSON.stringify(store));
    } catch (e) {}
  }

  function goTo(idx, fromHash) {
    idx = Math.max(0, Math.min(slides.length - 1, idx));
    slides[current].classList.remove('active');
    current = idx;
    slides[current].classList.add('active');

    // Update counter & progress
    document.getElementById('slide-counter').textContent = `${current + 1} / ${slides.length}`;
    document.getElementById('progress-fill').style.width = `${((current + 1) / slides.length) * 100}%`;

    // Update speaker notes
    const noteEl = slides[current].querySelector('.speaker-notes-data');
    const notesBody = document.getElementById('notes-body');
    notesBody.innerHTML = noteEl ? noteEl.innerHTML : '<p>这一页的要点已经在左边写得很清楚啦，慢慢看，有卡壳的地方随时问猫猫～</p>';
    notesBody.scrollTop = 0;

    // Update buttons
    const btnPrev = document.getElementById('btn-prev');
    const btnNext = document.getElementById('btn-next');
    const linkPrev = document.getElementById('link-prev-deck');
    const linkNext = document.getElementById('link-next-deck');

    btnPrev.disabled = current === 0;
    if (linkPrev) linkPrev.style.display = current === 0 ? 'inline-flex' : 'none';
    if (current === slides.length - 1) {
      btnNext.style.display = linkNext ? 'none' : 'inline-flex';
      btnNext.disabled = true;
      if (linkNext) linkNext.style.display = 'inline-flex';
    } else {
      btnNext.style.display = 'inline-flex';
      btnNext.disabled = false;
      if (linkNext) linkNext.style.display = 'none';
    }

    // Highlight TOC / Grid
    tocDrawer.querySelectorAll('.toc-item').forEach((el, i) => el.classList.toggle('active', i === current));
    gridModal.querySelectorAll('.grid-card').forEach((el, i) => el.classList.toggle('active', i === current));

    if (!fromHash) {
      history.replaceState(null, '', `#${current + 1}`);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    saveProgress(current);
  }

  function nextAction() {
    if (revealNextStep(slides[current])) return;
    if (current < slides.length - 1) goTo(current + 1);
  }

  function prevAction() {
    if (current > 0) goTo(current - 1);
  }

  function toggleNotes(force) {
    notesOpen = typeof force === 'boolean' ? force : !notesOpen;
    shell.classList.toggle('notes-closed', !notesOpen);
    document.getElementById('btn-notes').classList.toggle('active', notesOpen);
  }

  function closeOverlays() {
    tocDrawer.classList.remove('open');
    gridModal.classList.remove('open');
    backdrop.classList.remove('open');
  }

  // Event bindings
  document.getElementById('btn-prev').addEventListener('click', prevAction);
  document.getElementById('btn-next').addEventListener('click', nextAction);
  document.getElementById('btn-notes').addEventListener('click', () => toggleNotes());
  document.getElementById('btn-reveal-all').addEventListener('click', () => {
    const steps = slides[current].querySelectorAll('.step-item');
    steps.forEach(st => st.classList.remove('hidden-step'));
    updateStepButtons(slides[current]);
  });

  document.getElementById('btn-toc').addEventListener('click', () => {
    tocDrawer.classList.add('open');
    backdrop.classList.add('open');
  });
  document.getElementById('btn-toc-close').addEventListener('click', closeOverlays);
  document.getElementById('btn-grid').addEventListener('click', () => {
    gridModal.classList.add('open');
    backdrop.classList.add('open');
  });
  document.getElementById('btn-grid-close').addEventListener('click', closeOverlays);
  backdrop.addEventListener('click', closeOverlays);

  tocDrawer.querySelectorAll('.toc-item').forEach(btn => {
    btn.addEventListener('click', () => {
      goTo(Number(btn.dataset.idx));
      closeOverlays();
    });
  });
  gridModal.querySelectorAll('.grid-card').forEach(btn => {
    btn.addEventListener('click', () => {
      goTo(Number(btn.dataset.idx));
      closeOverlays();
    });
  });

  document.addEventListener('keydown', (e) => {
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    if (e.key === 'Escape') {
      closeOverlays();
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
      if (e.target.tagName === 'BUTTON' || e.target.tagName === 'A') return;
      e.preventDefault();
      nextAction();
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      prevAction();
    } else if (e.key.toLowerCase() === 'n') {
      toggleNotes();
    } else if (e.key.toLowerCase() === 't') {
      const opening = !tocDrawer.classList.contains('open');
      closeOverlays();
      if (opening) {
        tocDrawer.classList.add('open');
        backdrop.classList.add('open');
      }
    } else if (e.key.toLowerCase() === 'g') {
      const opening = !gridModal.classList.contains('open');
      closeOverlays();
      if (opening) {
        gridModal.classList.add('open');
        backdrop.classList.add('open');
      }
    }
  });

  // Restore from URL hash
  const hashNum = parseInt(location.hash.replace('#', ''), 10);
  if (!isNaN(hashNum) && hashNum >= 1 && hashNum <= slides.length) {
    goTo(hashNum - 1, true);
  } else {
    goTo(0, true);
  }
})();
