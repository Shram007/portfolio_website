// Chat and reactions. The server relays to others only, so our own are rendered locally.
import { $ } from './ui.js';
import { S, send } from './state.js';
import { REACTION_LIST, QUICK_REACTIONS } from './protocol.js';
import { isStageFullscreen, toast } from './stage.js';

export function addMessage(name, text, mine) {
  const log = $('log');
  const msg = document.createElement('div');
  msg.className = mine ? 'msg me' : 'msg';
  if (!mine) {
    const who = document.createElement('span');
    who.className = 'who';
    who.textContent = name;
    msg.append(who);
  }
  msg.append(document.createTextNode(text));
  // Only follow new messages if already near the bottom.
  const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  log.append(msg);
  if (atBottom || mine) log.scrollTop = log.scrollHeight;
  if (!mine && isStageFullscreen()) toast(name, text);
}

// Bundled pictures (public/emoji/, Fluent 3D) so a reaction looks the same on their phone and your
// PC. If one fails to load, the device's own emoji is shown instead.
const EMOJI_IMAGES = true;
const byEmoji = new Map(REACTION_LIST.map((r) => [r.emoji, r]));

/** One reaction as an element: the picture, or the plain emoji. */
function emojiEl(emoji) {
  const r = byEmoji.get(emoji);
  const text = document.createElement('span');
  text.className = 'emo';
  text.textContent = emoji;
  if (!EMOJI_IMAGES || !r) return text;
  const img = document.createElement('img');
  img.className = 'emo';
  img.src = `emoji/${r.file}.png`;
  img.alt = r.name;
  img.draggable = false;
  img.addEventListener('error', () => img.replaceWith(text), { once: true });
  return img;
}

export function floatEmoji(emoji) {
  const f = document.createElement('span');
  f.className = 'floater';
  f.append(emojiEl(emoji));
  f.style.left = `${10 + Math.random() * 80}%`;
  f.addEventListener('animationend', () => f.remove());
  $('floaters').append(f);
}

// Shows what you last sent, so you know it went.
function showSent(emoji) {
  const sent = $('reactSent');
  sent.replaceChildren(document.createTextNode('Sent '), emojiEl(emoji));
  sent.hidden = false;
}

function reactionButtons(list) {
  return list.map(({ emoji, name }) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = name;
    b.setAttribute('aria-label', `Send ${name}`);
    b.append(emojiEl(emoji));
    b.onclick = () => {
      send({ type: 'reaction', emoji });
      floatEmoji(emoji);
      showSent(emoji);
    };
    return b;
  });
}

const quick = REACTION_LIST.slice(0, QUICK_REACTIONS);
const more = $('reactMoreList');
const moreBtn = document.createElement('button');
moreBtn.type = 'button';
moreBtn.id = 'reactMore';
moreBtn.setAttribute('aria-controls', 'reactMoreList');
function showMore(open) {
  more.hidden = !open;
  moreBtn.textContent = open ? '−' : '+';
  moreBtn.setAttribute('aria-expanded', String(open));
  moreBtn.setAttribute('aria-label', open ? 'Fewer reactions' : 'More reactions');
  moreBtn.title = open ? 'Fewer' : 'More reactions';
}
moreBtn.onclick = () => showMore(more.hidden);
showMore(false);
$('reactions').append(...reactionButtons(quick), moreBtn);
more.append(...reactionButtons(REACTION_LIST.slice(QUICK_REACTIONS)));
// Fullscreen has room for the quick picks only.
$('fsReactions').append(...reactionButtons(quick));

function sendChatFrom(input) {
  const text = input.value.trim();
  if (!text) return;
  send({ type: 'chat', text });
  addMessage(S.myName, text, true);
  input.value = '';
}
$('chatForm').onsubmit = (e) => {
  e.preventDefault();
  sendChatFrom($('chatInput'));
};
$('fsChat').onsubmit = (e) => {
  e.preventDefault();
  sendChatFrom($('fsChatInput'));
};
