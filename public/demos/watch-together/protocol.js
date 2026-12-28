// The WebSocket protocol, shared by the page and the server so the two can't drift apart.
// parseClientMessage is the only way a client message reaches the room logic: it returns a
// message with known fields of known types, or null for anything else.
//
// Client -> server: join, ping, control, buffering, chat, signal, reaction, queue-add,
//   queue-remove, ready-check, ready, ready-cancel, ended, src, play, pause, seek.
// Server -> client: hello, state, tick, pong, peers, control, queue, readycheck, chat, signal,
//   reaction, jobs, library.

// Reactions: the first QUICK_REACTIONS are always shown, the rest behind "+". The emoji itself is
// what goes over the wire, so older pages (the first six of these) keep working. `file` is the
// bundled picture's name in /emoji/, so they look the same on every device.
export const REACTION_LIST = [
  { emoji: '❤️', name: 'heart', file: 'red_heart' },
  { emoji: '😂', name: 'laughing', file: 'face_with_tears_of_joy' },
  { emoji: '😭', name: 'crying', file: 'loudly_crying_face' },
  { emoji: '😍', name: 'heart eyes', file: 'smiling_face_with_heart-eyes' },
  { emoji: '😱', name: 'scared', file: 'face_screaming_in_fear' },
  { emoji: '😘', name: 'kiss', file: 'face_blowing_a_kiss' },
  { emoji: '🔥', name: 'fire', file: 'fire' },
  { emoji: '🥰', name: 'in love', file: 'smiling_face_with_hearts' },
  { emoji: '🥺', name: 'pleading', file: 'pleading_face' },
  { emoji: '😊', name: 'blushing', file: 'smiling_face_with_smiling_eyes' },
  { emoji: '🤭', name: 'giggle', file: 'face_with_hand_over_mouth' },
  { emoji: '🙄', name: 'eye roll', file: 'face_with_rolling_eyes' },
  { emoji: '😮', name: 'wow', file: 'face_with_open_mouth' },
  { emoji: '😢', name: 'sad', file: 'crying_face' },
  { emoji: '😠', name: 'angry', file: 'angry_face' },
  { emoji: '😴', name: 'sleepy', file: 'sleeping_face' },
  { emoji: '🤔', name: 'thinking', file: 'thinking_face' },
  { emoji: '🤯', name: 'mind blown', file: 'exploding_head' },
  { emoji: '💀', name: 'dead', file: 'skull' },
  { emoji: '👏', name: 'clap', file: 'clapping_hands' },
  { emoji: '👍', name: 'thumbs up', file: 'thumbs_up' },
  { emoji: '🙌', name: 'hooray', file: 'raising_hands' },
  { emoji: '🫣', name: 'peeking', file: 'face_with_peeking_eye' },
  { emoji: '💖', name: 'sparkling heart', file: 'sparkling_heart' },
  { emoji: '💕', name: 'two hearts', file: 'two_hearts' },
  { emoji: '💋', name: 'kiss mark', file: 'kiss_mark' },
  { emoji: '🌹', name: 'rose', file: 'rose' },
  { emoji: '🍿', name: 'popcorn', file: 'popcorn' },
  { emoji: '🌙', name: 'moon', file: 'crescent_moon' },
  { emoji: '✨', name: 'sparkles', file: 'sparkles' },
  { emoji: '🥳', name: 'party', file: 'partying_face' },
];
export const QUICK_REACTIONS = 7;
export const REACTIONS = REACTION_LIST.map((r) => r.emoji);

export const LIMITS = {
  room: 32,
  clientId: 64,
  name: 24,
  chat: 500,
  queue: 50,
  fileName: 255,
};

// What the library lists and the player can load.
export const LIBRARY_EXT = /\.(mp4|m4v|mov|webm)$/i;

/**
 * A film a client asks the room to play: a plain file name with a library extension, so it can
 * only ever point inside /media. It needn't exist yet (a conversion may still be running), and
 * non-ASCII names dropped into media/ by hand are fine, so this checks shape, not the listing.
 */
export function toSrc(v) {
  const s = typeof v === 'string' ? v : '';
  if (!s || s.length > LIMITS.fileName || s.startsWith('.') || /[\\/\0]/.test(s) || !LIBRARY_EXT.test(s)) return null;
  return s;
}

// A playback position: finite and not negative. Infinity would turn into null in JSON and
// break every client's sync math.
export function toPosition(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

const str = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v));

/** @param {unknown} raw a socket message (text or Buffer) */
export function parseClientMessage(raw) {
  let msg;
  try {
    msg = JSON.parse(String(raw));
  } catch {
    return null;
  }
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return null;
  const { type } = msg;
  switch (type) {
    case 'join': {
      const room = str(msg.room).trim().slice(0, LIMITS.room);
      if (!room) return null;
      return {
        type,
        room,
        clientId: msg.clientId ? str(msg.clientId).slice(0, LIMITS.clientId) : null,
        // One per page load: tells a reconnect of this page from a duplicated tab (same clientId).
        instance: msg.instance ? str(msg.instance).slice(0, LIMITS.clientId) : null,
        name: str(msg.name).trim().slice(0, LIMITS.name) || 'Guest',
      };
    }
    case 'ping':
      return { type, t: msg.t };
    case 'control':
      return { type, mode: msg.mode === 'host' ? 'host' : 'everyone' };
    case 'buffering':
      return { type, value: !!msg.value };
    case 'chat': {
      const text = str(msg.text).trim().slice(0, LIMITS.chat);
      return text ? { type, text } : null;
    }
    case 'signal':
      // WebRTC offer/answer/ICE, relayed as-is: the browsers on each end check them.
      if (!msg.description && !msg.candidate && !msg.bye) return null;
      return { type, description: msg.description, candidate: msg.candidate, bye: msg.bye };
    case 'reaction':
      return REACTIONS.includes(msg.emoji) ? { type, emoji: msg.emoji } : null;
    case 'queue-add':
    case 'src': {
      const src = toSrc(msg.src);
      return src ? { type, src } : null;
    }
    case 'queue-remove':
      return Number.isInteger(msg.index) && msg.index >= 0 ? { type, index: msg.index } : null;
    case 'ended':
      return { type, src: str(msg.src) };
    case 'play':
    case 'pause':
    case 'seek':
      return { type, position: toPosition(msg.position) };
    case 'ready-check':
    case 'ready':
    case 'ready-cancel':
      return { type };
    default:
      return null;
  }
}
