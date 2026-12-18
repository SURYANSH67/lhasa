const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.primary-nav');

menuButton.addEventListener('click', () => {
  const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Open navigation' : 'Close navigation');
  navigation.classList.toggle('open', !isOpen);
});

navigation.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open navigation');
    navigation.classList.remove('open');
    document.querySelectorAll('.nav-group').forEach((group) => { group.classList.remove('is-open'); group.querySelector('.nav-menu-trigger').setAttribute('aria-expanded', 'false'); });
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    menuButton.click();
    menuButton.focus();
  }
});

const toolContent = {
  plan: { label: 'PROJECT BRIEF', text: 'Capture your location, project type and priorities in a shareable note.', action: 'Build a project brief', href: '#project-brief' },
  budget: { label: 'ESTIMATE REQUEST', text: 'Send the project scope to the studio so the team can prepare a detailed quotation.', action: 'Request an estimate', href: '#project-brief' },
  style: { label: 'DESIGN IDEAS', text: 'Browse color, material and lighting directions to bring a starting point to your consultation.', action: 'Browse design ideas', href: '#inspiration' }
};
const toolPanel = document.querySelector('.tool-panel');
const toolTabs = [...document.querySelectorAll('.tool-item')];
toolTabs.forEach((item, index) => { item.tabIndex = index === 0 ? 0 : -1; });
document.querySelectorAll('.tool-item').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tool-item').forEach((item) => {
      item.classList.toggle('active', item === tab);
      item.setAttribute('aria-selected', String(item === tab));
      item.tabIndex = item === tab ? 0 : -1;
    });
    const content = toolContent[tab.dataset.tool];
    toolPanel.querySelector('.panel-kicker').textContent = content.label;
    toolPanel.querySelector('p').textContent = content.text;
    toolPanel.querySelector('.button').firstChild.textContent = content.action + ' ';
    toolPanel.querySelector('.button').href = content.href;
  });
  tab.addEventListener('keydown', (event) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const tabs = [...document.querySelectorAll('.tool-item')];
    let index = tabs.indexOf(tab);
    if (event.key === 'ArrowDown') index = (index + 1) % tabs.length;
    if (event.key === 'ArrowUp') index = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') index = 0;
    if (event.key === 'End') index = tabs.length - 1;
    tabs[index].focus(); tabs[index].click();
  });
});

const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
if (finePointer.matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      if (card.classList.contains('service-card')) {
        card.style.transform = `rotateY(${x * 5}deg) rotateX(${-y * 4}deg) translateZ(4px)`;
      } else if (card.classList.contains('tools-visual')) {
        card.style.transform = `rotateY(${x * 2}deg) rotateX(${-y * 2}deg)`;
      }
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
}

// Header dropdowns work by click, pointer, and keyboard.
const dropdownTriggers = [...document.querySelectorAll('.nav-menu-trigger')];
dropdownTriggers.forEach((trigger) => {
  trigger.addEventListener('click', () => {
    const group = trigger.closest('.nav-group');
    const willOpen = trigger.getAttribute('aria-expanded') !== 'true';
    document.querySelectorAll('.nav-group').forEach((other) => {
      other.classList.remove('is-open');
      other.querySelector('.nav-menu-trigger').setAttribute('aria-expanded', 'false');
    });
    group.classList.toggle('is-open', willOpen);
    trigger.setAttribute('aria-expanded', String(willOpen));
  });
});
document.addEventListener('pointerdown', (event) => {
  if (!event.target.closest('.nav-group')) {
    document.querySelectorAll('.nav-group').forEach((group) => {
      group.classList.remove('is-open');
      group.querySelector('.nav-menu-trigger').setAttribute('aria-expanded', 'false');
    });
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    document.querySelectorAll('.nav-group.is-open').forEach((group) => {
      group.classList.remove('is-open');
      const trigger = group.querySelector('.nav-menu-trigger');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.focus();
    });
  }
});

// Three-image hero carousel, with manual controls and a pause button.
const slides = [...document.querySelectorAll('.hero-slide')];
const dots = [...document.querySelectorAll('.slide-dot')];
const slideCount = document.querySelector('.slide-count');
const slideName = document.querySelector('.slide-name');
const pauseButton = document.querySelector('.slide-pause');
const slideNames = ['A home that moves with you · Lhasa Interiors', 'Residence in the hills · New Delhi', 'A warmer way to gather · Kitchen & dining', 'A quieter start · Bedroom design'];
const heroVideo = document.querySelector('.hero-video');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let activeSlide = 0;
let slideTimer;
let isPaused = reducedMotion.matches;
function showSlide(index) {
  const previousSlide = activeSlide;
  activeSlide = (index + slides.length) % slides.length;
  slides.forEach((slide, i) => {
    slide.classList.toggle('is-active', i === activeSlide);
    slide.setAttribute('aria-hidden', String(i !== activeSlide));
  });
  dots.forEach((dot, i) => {
    dot.classList.toggle('is-active', i === activeSlide);
    if (i === activeSlide) dot.setAttribute('aria-current', 'true');
    else dot.removeAttribute('aria-current');
  });
  slideCount.textContent = `${String(activeSlide + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
  slideName.textContent = slideNames[activeSlide];
  if (activeSlide === 0 && previousSlide !== 0) heroVideo.currentTime = 0;
  if (activeSlide !== 0 || isPaused) heroVideo.pause();
  else heroVideo.play().catch(() => {});
}
function stopSlideTimer() { window.clearInterval(slideTimer); }
function startSlideTimer() {
  stopSlideTimer();
  if (!isPaused) {
    if (activeSlide === 0) heroVideo.play().catch(() => {});
    slideTimer = window.setTimeout(() => {
      showSlide(activeSlide + 1);
      startSlideTimer();
    }, activeSlide === 0 ? 11500 : 6500);
  } else if (activeSlide === 0) heroVideo.pause();
}
document.querySelector('.previous-slide').addEventListener('click', () => { showSlide(activeSlide - 1); startSlideTimer(); });
document.querySelector('.next-slide').addEventListener('click', () => { showSlide(activeSlide + 1); startSlideTimer(); });
dots.forEach((dot, i) => dot.addEventListener('click', () => { showSlide(i); startSlideTimer(); }));
pauseButton.addEventListener('click', () => {
  isPaused = !isPaused;
  pauseButton.setAttribute('aria-label', isPaused ? 'Play slideshow' : 'Pause slideshow');
  pauseButton.title = isPaused ? 'Play slideshow' : 'Pause slideshow';
  pauseButton.textContent = isPaused ? '▶' : 'Ⅱ';
  startSlideTimer();
});
const carousel = document.querySelector('.hero');
carousel.addEventListener('mouseenter', stopSlideTimer);
carousel.addEventListener('mouseleave', startSlideTimer);
carousel.addEventListener('focusin', stopSlideTimer);
carousel.addEventListener('focusout', (event) => { if (!carousel.contains(event.relatedTarget)) startSlideTimer(); });
reducedMotion.addEventListener?.('change', (event) => {
  isPaused = event.matches;
  pauseButton.hidden = event.matches;
  startSlideTimer();
});
pauseButton.hidden = reducedMotion.matches;
slides.forEach((slide, i) => slide.setAttribute('aria-hidden', String(i !== activeSlide)));
startSlideTimer();

// Filter concept visualizations and open a larger image without leaving the page.
const portfolioCards = [...document.querySelectorAll('.portfolio-card')];
document.querySelectorAll('.portfolio-filter').forEach((filter) => {
  filter.addEventListener('click', () => {
    const category = filter.dataset.filter;
    document.querySelectorAll('.portfolio-filter').forEach((button) => {
      const selected = button === filter;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    portfolioCards.forEach((card) => { card.hidden = category !== 'all' && card.dataset.category !== category; });
  });
});
const portfolioDialog = document.querySelector('.portfolio-dialog');
const viewerImage = portfolioDialog.querySelector('img');
const viewerCaption = portfolioDialog.querySelector('p');
portfolioCards.forEach((card) => card.addEventListener('click', () => {
  viewerImage.src = card.dataset.full;
  viewerImage.alt = card.querySelector('img').alt;
  viewerCaption.textContent = card.dataset.caption;
  portfolioDialog.showModal();
}));
portfolioDialog.querySelector('.dialog-close').addEventListener('click', () => portfolioDialog.close());
portfolioDialog.addEventListener('click', (event) => { if (event.target === portfolioDialog) portfolioDialog.close(); });

// Build a shareable project brief locally; it only opens a message when the visitor chooses.
const briefForm = document.querySelector('#brief-form');
const briefResult = document.querySelector('#brief-result');
let generatedBrief = '';
briefForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const values = new FormData(briefForm);
  const area = values.get('area')?.trim();
  const notes = values.get('notes')?.trim();
  generatedBrief = [
    'Hello Lhasa Interiors, I would like to discuss a project.',
    `Project: ${values.get('project')}`,
    `Location: ${values.get('location')}`,
    area ? `Approx. area: ${area} sq. ft.` : '',
    `Main priority: ${values.get('priority')}`,
    notes ? `Notes: ${notes}` : ''
  ].filter(Boolean).join('\n');
  briefResult.querySelector('.brief-result-text').textContent = generatedBrief;
  briefResult.querySelector('.send-brief').href = `https://wa.me/918448333561?text=${encodeURIComponent(generatedBrief)}`;
  briefResult.querySelector('.copy-status').textContent = '';
  briefResult.hidden = false;
});
briefResult.querySelector('.copy-brief').addEventListener('click', async () => {
  const status = briefResult.querySelector('.copy-status');
  try {
    await navigator.clipboard.writeText(generatedBrief);
  } catch {
    const temporary = document.createElement('textarea');
    temporary.value = generatedBrief; temporary.style.position = 'fixed'; temporary.style.opacity = '0';
    document.body.append(temporary); temporary.select(); document.execCommand('copy'); temporary.remove();
  }
  status.textContent = 'Brief copied';
});

// Subtle depth follows the pointer on desktop; it stays still on touch and reduced-motion devices.
const heroSection = document.querySelector('.hero');
if (finePointer.matches && !reducedMotion.matches) {
  heroSection.addEventListener('pointermove', (event) => {
    const rect = heroSection.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    heroSection.style.setProperty('--hero-x', `${-x * 8}px`);
    heroSection.style.setProperty('--hero-y', `${-y * 6}px`);
    heroSection.querySelector('.hero-content').style.transform = `translate3d(${x * 5}px,${y * 3}px,0)`;
  });
  heroSection.addEventListener('pointerleave', () => {
    heroSection.style.setProperty('--hero-x', '0px');
    heroSection.style.setProperty('--hero-y', '0px');
    heroSection.querySelector('.hero-content').style.transform = '';
  });
}

// Small section reveals, disabled automatically when reduced motion is preferred.
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const revealTargets = document.querySelectorAll('.section-heading,.studio-stats,.why-card,.process-list li,.inspiration-card,.brief-form');
  revealTargets.forEach((item) => item.classList.add('section-reveal'));
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    });
  }, { threshold: .12 });
  revealTargets.forEach((item) => revealObserver.observe(item));
}

// Keep the compact header shaded after the page starts scrolling.
const siteHeader = document.querySelector('.site-header');
window.addEventListener('scroll', () => siteHeader.classList.toggle('scrolled', window.scrollY > 8), { passive: true });
