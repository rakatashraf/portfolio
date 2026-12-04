// dialogue.js — avatar speech panel (typewriter) + content.json loader.
// Contract: export class Dialogue { constructor(panelEl) } with show(text, name),
// hide(), next() queue support; export function loadContent().

const REDUCED_MOTION =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const TYPEWRITER_MS = 18;

function published(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.filter((r) => r && r.status === 'published');
}

/**
 * Load ../content.json and return parsed data with only published rows.
 * Never throws: on any failure returns a safe empty-state object.
 */
export async function loadContent() {
  const empty = {
    profile: {},
    dialogues: {},
    projects: [],
    experiences: [],
    achievements: [],
    certifications: [],
    education: [],
    skills: [],
    research_interests: [],
    site: {},
  };
  try {
    const res = await fetch('../content.json', { cache: 'no-cache' });
    if (!res || !res.ok) return empty;
    const data = await res.json();
    if (!data || typeof data !== 'object') return empty;
    return {
      profile: data.profile && typeof data.profile === 'object' ? data.profile : {},
      dialogues: data.dialogues && typeof data.dialogues === 'object' ? data.dialogues : {},
      projects: published(data.projects),
      experiences: published(data.experiences),
      achievements: published(data.achievements),
      certifications: published(data.certifications),
      education: published(data.education),
      // skills rows carry no status field in content.json — keep all of them.
      skills: Array.isArray(data.skills) ? data.skills : [],
      research_interests: Array.isArray(data.research_interests)
        ? data.research_interests
        : [],
      site: data.site && typeof data.site === 'object' ? data.site : {},
    };
  } catch (_err) {
    return empty;
  }
}

export class Dialogue {
  /**
   * @param {HTMLElement} panelEl — the dialogue panel element. Expected to
   *   contain [data-dialogue-name] and [data-dialogue-text] descendants
   *   (main.js / index.html provide them). Missing nodes are tolerated.
   */
  constructor(panelEl) {
    this.panel = panelEl || null;
    this.nameEl = panelEl ? panelEl.querySelector('[data-dialogue-name]') : null;
    this.textEl = panelEl ? panelEl.querySelector('[data-dialogue-text]') : null;
    this.queue = []; // { text, name }
    this.current = null;
    this.timer = null;
    this.charIndex = 0;
    this.fullText = '';
    this.onDone = null; // optional callback when a line finishes typing
    this.reducedMotion = REDUCED_MOTION;
  }

  /** Show a line. Queued only while another line is still typing; a
   *  finished line on screen is replaced immediately. */
  show(text, name = 'Rakat') {
    const line = { text: typeof text === 'string' ? text : '', name };
    if (this.current && this.typing) {
      this.queue.push(line);
      return;
    }
    this._start(line);
  }

  /** Advance: finish the current line instantly, or show the next queued line. */
  next() {
    if (this.current && this.charIndex < this.fullText.length) {
      this._finishInstantly();
      return true;
    }
    if (this.queue.length > 0) {
      this._start(this.queue.shift());
      return true;
    }
    return false;
  }

  /** True while a line is on screen (typing or complete). */
  get visible() {
    return !!this.current;
  }

  /** True while the typewriter is still typing. */
  get typing() {
    return !!this.current && this.charIndex < this.fullText.length;
  }

  hide() {
    this._clearTimer();
    this.queue = [];
    this.current = null;
    this.fullText = '';
    this.charIndex = 0;
    if (this.panel) this.panel.hidden = true;
    if (this.textEl) this.textEl.textContent = '';
  }

  _start(line) {
    this.current = line;
    this.fullText = line.text;
    this.charIndex = 0;
    if (this.nameEl) this.nameEl.textContent = line.name || 'Rakat';
    if (this.panel) this.panel.hidden = false;
    if (this.textEl) this.textEl.textContent = '';
    if (this.reducedMotion || this.fullText.length === 0) {
      this._finishInstantly();
      return;
    }
    this._clearTimer();
    this.timer = window.setInterval(() => this._tick(), TYPEWRITER_MS);
  }

  _tick() {
    if (!this.current) return;
    this.charIndex += 1;
    if (this.textEl) {
      this.textEl.textContent = this.fullText.slice(0, this.charIndex);
    }
    if (this.charIndex >= this.fullText.length) {
      this._finishInstantly();
    }
  }

  _finishInstantly() {
    this._clearTimer();
    if (this.textEl) this.textEl.textContent = this.fullText;
    this.charIndex = this.fullText.length;
    if (typeof this.onDone === 'function') {
      const cb = this.onDone;
      this.onDone = null;
      cb(this.current);
    }
  }

  _clearTimer() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }
}
