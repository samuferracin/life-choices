import { CATEGORIES, parseIdeas, restoreState, pendingIdeas, savedIdeas, exportMarkdown } from './ideas.mjs';
import { illustration } from './art.mjs';

const $ = id => document.getElementById(id);
const STORAGE_KEY = 'life-choices-2027-v1';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let ideas = [];
let history = [];
let category = 'all';
let current = null;
let busy = false;
let drag = null;
let toastTimer;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function storageUnavailable() {
  $('storage-note').textContent = 'Choices are temporary. Export your list to keep it.';
}

function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(history)); }
  catch { storageUnavailable(); }
}

function announce(text) { $('announcer').textContent = text; }
function toast(text) {
  clearTimeout(toastTimer);
  $('toast').textContent = text;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 2400);
}

function updateControls() {
  const disabled = busy || !current;
  $('pass-button').disabled = disabled;
  $('save-button').disabled = disabled;
  $('undo-button').disabled = busy || history.length === 0;
  $('category-filter').disabled = busy || ideas.length === 0;
}

function resetTransform() {
  $('idea-card').classList.remove('dragging', 'exiting');
  $('idea-card').style.transform = '';
  $('idea-card').style.opacity = '';
  $('stamp-yes').style.opacity = '0';
  $('stamp-no').style.opacity = '0';
}

function showMessage(title, description, buttonLabel, action, symbol = '✳') {
  const message = $('deck-message');
  message.replaceChildren(element('span', 'message-symbol', symbol), element('h2', '', title), element('p', '', description));
  const button = element('button', '', buttonLabel);
  button.type = 'button';
  button.addEventListener('click', action);
  message.append(button);
  message.hidden = false;
  $('idea-card').hidden = true;
  document.querySelectorAll('.card-underlay').forEach(node => { node.hidden = true; });
}

function render({ announceCard = false, preferredId = null } = {}) {
  const pending = pendingIdeas(ideas, history, category);
  current = pending.find(idea => idea.id === preferredId) || pending[0] || null;
  resetTransform();
  $('saved-count').textContent = savedIdeas(ideas, history).length;
  $('progress-count').textContent = `${history.length} / ${ideas.length}`;
  $('progress').setAttribute('aria-valuemax', ideas.length);
  $('progress').setAttribute('aria-valuenow', history.length);
  $('progress-fill').style.width = `${ideas.length ? history.length / ideas.length * 100 : 0}%`;
  $('progress-label').textContent = history.length ? `${history.length} ${history.length === 1 ? 'possibility explored' : 'possibilities explored'}. Keep following your curiosity.` : 'Your year starts with a little curiosity';
  $('deck-position').textContent = `${pending.length} ${pending.length === 1 ? 'idea' : 'ideas'} to explore`;
  if (current) {
    renderCard(current);
    if (announceCard) announce(`${current.title}. ${current.description} ${pending.length} ideas left in this view.`);
  } else if (category !== 'all' && pendingIdeas(ideas, history).length > 0) {
    showMessage('A little more to discover.', `You’ve explored every ${category.toLowerCase()} idea. Your next possibility might be somewhere new.`, 'Explore all possibilities', () => { category = 'all'; $('category-filter').value = 'all'; render({ announceCard: true }); $('idea-card').focus({ preventScroll: true }); });
    if (announceCard) announce(`All ${category} ideas reviewed. Explore another category or open My 2027.`);
  } else {
    const count = savedIdeas(ideas, history).length;
    showMessage('Hello, possibility.', `You explored all ${ideas.length} ideas and saved ${count}. ${count ? 'Your kind of year is taking shape.' : 'A fresh start can spark something new.'}`, count ? 'See my 2027' : 'Explore again', count ? openWishlist : () => $('reset-dialog').showModal());
    if (announceCard) announce(`You’ve explored all ${ideas.length} ideas. ${count} saved to My 2027.`);
  }
  updateControls();
}

async function decide(choice, fromDrag = false) {
  if (busy || !current || $('wishlist-dialog').open || $('reset-dialog').open) return;
  busy = true;
  const chosen = current;
  updateControls();
  const direction = choice === 'yes' ? 1 : -1;
  $('idea-card').classList.remove('dragging');
  $('idea-card').classList.add('exiting');
  $(`stamp-${choice === 'yes' ? 'yes' : 'no'}`).style.opacity = '1';
  $('idea-card').style.transform = `translateX(${direction * (fromDrag ? 180 : 110)}px) rotate(${direction * 13}deg)`;
  $('idea-card').style.opacity = '0';
  await new Promise(resolve => setTimeout(resolve, reducedMotion.matches ? 0 : 220));
  history.push({ id: chosen.id, choice });
  persist();
  busy = false;
  render();
  announce(`${chosen.title} ${choice === 'yes' ? 'saved to My 2027' : 'passed'}.${current ? ` Next: ${current.title}.` : ' All ideas in this view explored.'}`);
  if (document.activeElement === $('save-button') || document.activeElement === $('pass-button') || document.activeElement === document.body) {
    if (current) document.getElementById(choice === 'yes' ? 'save-button' : 'pass-button').focus({ preventScroll: true });
    else $('deck-message').querySelector('button').focus({ preventScroll: true });
  }
}

function undo() {
  if (busy || !history.length) return;
  const last = history.pop();
  category = 'all';
  $('category-filter').value = category;
  persist();
  const idea = ideas.find(item => item.id === last.id);
  render({ preferredId: last.id });
  toast(`Undid “${idea.title}”`);
  announce(`Undid last choice. ${idea.title} is ready to explore again.`);
  $('idea-card').focus({ preventScroll: true });
}

function renderCard(idea) {
  $('deck-message').hidden = true;
  $('idea-card').hidden = false;
  document.querySelectorAll('.card-underlay').forEach(node => { node.hidden = false; });
  $('card-art').innerHTML = illustration(idea.category);
  $('card-art').append(element('span', 'art-label', 'THE ART OF TRYING SOMETHING NEW'), element('span', 'art-spark', '✳'));
  $('idea-category').textContent = idea.category;
  $('idea-number').textContent = `NO. ${String(ideas.indexOf(idea) + 1).padStart(3, '0')} / ${ideas.length}`;
  $('idea-title').textContent = idea.title;
  $('idea-description').textContent = idea.description;
  $('idea-time').textContent = idea.time;
  $('idea-cost').textContent = idea.cost;
  $('idea-step').textContent = idea.step;
  $('idea-card').setAttribute('aria-label', `${idea.title}. ${idea.description} Swipe left to pass or right to save. Arrow keys and buttons also work.`);
  updateControls();
}

function renderWishlist() {
  const saved = savedIdeas(ideas, history);
  const content = $('wishlist-content');
  content.replaceChildren();
  $('wishlist-description').textContent = saved.length ? `${saved.length} ${saved.length === 1 ? 'possibility' : 'possibilities'} for your year. No pressure to do it all.` : 'Your collection of possibilities. No pressure to do it all.';
  if (!saved.length) {
    const empty = element('div', 'wishlist-empty');
    empty.append(element('div', 'empty-heart', '♡'), element('h3', '', 'Leave a little room for yes.'), element('p', '', 'Swipe right or tap “Yes, let’s” on an idea. The things that spark your curiosity will find a home here.'));
    content.append(empty);
  }
  for (const idea of saved) {
    const item = element('article', 'saved-item');
    const details = element('div');
    details.append(element('span', 'saved-category', idea.category), element('h3', '', idea.title), element('p', '', `Start small: ${idea.step}`));
    const remove = element('button', 'remove-button', '×');
    remove.type = 'button';
    remove.setAttribute('aria-label', `Remove ${idea.title} from My 2027`);
    remove.title = 'Remove from list and return to the deck';
    remove.addEventListener('click', () => {
      const position = [...content.children].indexOf(item);
      history = history.filter(entry => entry.id !== idea.id);
      persist(); render(); renderWishlist();
      const buttons = content.querySelectorAll('button');
      (buttons[Math.min(position, buttons.length - 1)] || $('close-wishlist')).focus({ preventScroll: true });
      toast(`“${idea.title}” returned to the deck`);
    });
    item.append(details, remove);
    content.append(item);
  }
  $('export-button').disabled = !saved.length;
  $('reset-button').disabled = !history.length;
}

function openWishlist() {
  renderWishlist();
  $('wishlist-dialog').showModal();
  $('close-wishlist').focus({ preventScroll: true });
}

function downloadList() {
  const saved = savedIdeas(ideas, history);
  if (!saved.length) return;
  const url = URL.createObjectURL(new Blob([exportMarkdown(saved)], { type: 'text/markdown;charset=utf-8' }));
  const link = element('a');
  link.href = url;
  link.download = 'my-2027.md';
  document.body.append(link);
  link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function attachEvents() {
  $('pass-button').addEventListener('click', () => decide('no'));
  $('save-button').addEventListener('click', () => decide('yes'));
  $('undo-button').addEventListener('click', undo);
  $('category-filter').addEventListener('change', event => { category = event.target.value; render({ announceCard: true }); });
  $('open-wishlist').addEventListener('click', openWishlist);
  $('close-wishlist').addEventListener('click', () => $('wishlist-dialog').close());
  $('export-button').addEventListener('click', downloadList);
  $('reset-button').addEventListener('click', () => $('reset-dialog').showModal());
  $('cancel-reset').addEventListener('click', () => $('reset-dialog').close());
  $('confirm-reset').addEventListener('click', () => {
    history = []; category = 'all'; $('category-filter').value = 'all';
    persist(); render();
    $('reset-dialog').close(); $('wishlist-dialog').close();
    $('idea-card').focus({ preventScroll: true });
    announce('A fresh start. All ideas are ready to explore again.');
  });
  for (const id of ['wishlist-dialog', 'reset-dialog']) {
    $(id).addEventListener('click', event => {
      const rect = $(id).getBoundingClientRect();
      if (event.target === $(id) && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) $(id).close();
    });
  }
  document.addEventListener('keydown', event => {
    if ($('wishlist-dialog').open || $('reset-dialog').open || /^(SELECT|INPUT|TEXTAREA)$/.test(event.target.tagName) || event.target.isContentEditable || event.altKey) return;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z' && !event.shiftKey) { event.preventDefault(); undo(); }
    else if (!event.metaKey && !event.ctrlKey && ['ArrowLeft', 'ArrowRight'].includes(event.key)) { event.preventDefault(); if (!event.repeat) decide(event.key === 'ArrowRight' ? 'yes' : 'no'); }
  });
  const card = $('idea-card');
  card.addEventListener('pointerdown', event => {
    if (busy || !current || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, horizontal: false };
    card.setPointerCapture(event.pointerId);
  });
  card.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.horizontal && Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { drag = null; resetTransform(); return; }
    if (Math.abs(dx) > 8) drag.horizontal = true;
    if (!drag.horizontal) return;
    drag.dx = dx;
    card.classList.add('dragging');
    card.style.transform = `translateX(${dx}px) rotate(${dx / 22}deg)`;
    $('stamp-yes').style.opacity = dx > 0 ? Math.min(dx / 95, 1) : 0;
    $('stamp-no').style.opacity = dx < 0 ? Math.min(-dx / 95, 1) : 0;
  });
  function endDrag(event, cancelled = false) {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = drag.dx;
    drag = null;
    if (card.hasPointerCapture(event.pointerId)) card.releasePointerCapture(event.pointerId);
    if (!cancelled && Math.abs(dx) > Math.min(95, card.clientWidth * .25)) decide(dx > 0 ? 'yes' : 'no', true);
    else resetTransform();
  }
  card.addEventListener('pointerup', event => endDrag(event));
  card.addEventListener('pointercancel', event => endDrag(event, true));
  card.addEventListener('lostpointercapture', event => endDrag(event, true));
  // Another tab may update this same local collection.
  window.addEventListener('storage', event => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    if (busy) return;
    history = restoreState(event.newValue, ideas);
    render();
    if ($('wishlist-dialog').open) renderWishlist();
  });
}

async function init() {
  $('deck').setAttribute('aria-busy', 'true');
  $('category-filter').disabled = true;
  try {
    const response = await fetch('./ideas.md', { cache: 'no-store' });
    if (!response.ok) throw new Error(`Couldn’t load ideas.md (HTTP ${response.status}). Check that the file is in the project folder.`);
    ideas = parseIdeas(await response.text());
    for (const name of CATEGORIES.filter(name => ideas.some(idea => idea.category === name))) {
      const option = element('option', '', name);
      option.value = name;
      $('category-filter').append(option);
    }
    try { history = restoreState(localStorage.getItem(STORAGE_KEY), ideas); localStorage.setItem(STORAGE_KEY, JSON.stringify(history)); }
    catch { storageUnavailable(); }
    render();
  } catch (error) {
    showMessage('A small detour.', location.protocol === 'file:' ? 'This page needs a local server to read ideas.md. Run python3 -m http.server 2027 --bind 127.0.0.1 in the project folder, then open http://localhost:2027.' : error.message, 'Try again', () => location.reload(), '↻');
    announce('Ideas could not be loaded. Check the message on the page.');
  } finally {
    $('deck').setAttribute('aria-busy', 'false');
  }
}

attachEvents();
init();
