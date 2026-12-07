const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

$('#year').textContent = new Date().getFullYear();

// Mobile navigation
const menuToggle = $('#menuToggle');
const nav = $('#nav');
menuToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});
$$('.nav a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
}));

// Highlight the current section in the navigation
const sections = $$('main section[id]');
const navLinks = $$('.nav-link');
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`));
    }
  });
}, { rootMargin: '-35% 0px -55% 0px' });
sections.forEach(section => observer.observe(section));

// Tool tabs
$$('.tool-tab').forEach(tab => tab.addEventListener('click', () => {
  $$('.tool-tab').forEach(item => item.classList.toggle('active', item === tab));
  $$('.tool-view').forEach(view => view.classList.toggle('active', view.id === `${tab.dataset.tool}Tool`));
}));

// Word counter
const counterInput = $('#counterInput');
function updateCounts() {
  const text = counterInput.value;
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  $('#wordCount').textContent = words.toLocaleString();
  $('#charCount').textContent = text.length.toLocaleString();
  $('#readTime').textContent = words ? `${Math.max(1, Math.ceil(words / 200))} min` : '0 min';
}
counterInput.addEventListener('input', updateCounts);

// Text case converter
const caseInput = $('#caseInput');
const caseOutput = $('#caseOutput');
$$('[data-case]').forEach(button => button.addEventListener('click', () => {
  const text = caseInput.value;
  let result = text;
  switch (button.dataset.case) {
    case 'upper': result = text.toUpperCase(); break;
    case 'lower': result = text.toLowerCase(); break;
    case 'title': result = text.toLowerCase().replace(/\b[a-z]/g, char => char.toUpperCase()); break;
    case 'sentence': result = text.toLowerCase().replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, char => char.toUpperCase()); break;
  }
  caseOutput.value = result;
  $('#copyStatus').textContent = '';
}));

$('#copyOutput').addEventListener('click', async () => {
  if (!caseOutput.value) return;
  try {
    await navigator.clipboard.writeText(caseOutput.value);
    $('#copyStatus').textContent = 'Copied to clipboard.';
  } catch {
    caseOutput.select();
    document.execCommand('copy');
    $('#copyStatus').textContent = 'Copied.';
  }
});
