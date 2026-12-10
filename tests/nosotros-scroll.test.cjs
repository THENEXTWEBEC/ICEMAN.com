const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const app = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
const timeline = app.slice(app.indexOf('    // Sticky story scenes'), app.indexOf('    const hero=root.querySelector("[data-reveal-hero]");'));

function element() {
  return {
    attrs: {},
    handlers: {},
    style: { setProperty(property, value) { this[property] = value; } },
    classList: new Set(),
    setAttribute(key, value) { this.attrs[key] = value; },
    addEventListener(event, handler) { this.handlers[event] = handler; }
  };
}

function fixture({ width = 1440, height = 850, reducedMotion = false } = {}) {
  const buttons = Array.from({ length: 3 }, element);
  const photos = Array.from({ length: 3 }, () => ({ ...element(), complete: true, naturalWidth: 100 }));
  const slides = photos.map(photo => ({ ...element(), querySelector: () => photo }));
  const caption = { ...element(), textContent: 'First description' };
  const wrap = { offsetHeight: 520 };
  const section = {
    ...element(),
    dataset: { storySelector: 'concepts' },
    offset: 1000,
    querySelector: selector => selector === '.wrap' ? wrap : caption,
    querySelectorAll: selector => selector === '.story-panel-slide' ? slides : buttons,
    getBoundingClientRect: () => ({
      top: section.offset - window.scrollY,
      bottom: section.offset - window.scrollY + wrap.offsetHeight
    })
  };
  section.classList.toggle = (name, value) => value ? section.classList.add(name) : section.classList.delete(name);
  const window = { ...element(), scrollY: 0, innerHeight: height, scrollTo(options) { this.lastScroll = options; if (options.behavior === 'instant') { this.scrollY = options.top; this.handlers.scroll?.(); } } };
  const preference = { matches: reducedMotion, addEventListener() {} };
  const root = { querySelector: () => ({ offsetHeight: 76 }), querySelectorAll: () => [section] };
  let id = 0, now = 0;
  const frames = new Map(), timers = new Map();
  const sync = () => {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach(callback => callback(now));
  };
  const advance = (duration = 600) => {
    for (let elapsed = 0; elapsed < duration; elapsed += 20) {
      now += 20;
      for (const [key, timer] of timers) if (timer.at <= now) { timers.delete(key); timer.callback(); }
      sync();
    }
  };
  vm.runInNewContext(timeline, {
    window, root, reduced: preference,
    storyConcepts: ['First description', 'Second description', 'Third description'].map(text => ({ text })),
    signal: new AbortController().signal,
    matchMedia: () => ({ matches: width <= 820 }),
    requestAnimationFrame(callback) { frames.set(++id, callback); return id; },
    cancelAnimationFrame(key) { frames.delete(key); },
    setTimeout(callback, delay) { timers.set(++id, {callback, at: now + delay}); return id; },
    clearTimeout(key) { timers.delete(key); },
    ResizeObserver: class { observe() {} disconnect() {} }
  });
  sync();
  return {
    section, window, buttons, caption, photos, slides, sync, advance,
    scroll(progress) {
      const travel = parseFloat(section.style['--story-scene-height']) - wrap.offsetHeight;
      window.scrollY = section.offset - 76 + progress * travel;
      window.handlers.scroll();
      sync();
    }
  };
}

test('photo, caption and controls advance together and reverse with natural scroll', () => {
  const story = fixture();
  for (const [progress, active, description] of [
    [.26, 1, 'Second description'], [.8, 2, 'Third description'], [.45, 1, 'Second description'], [0, 0, 'First description']
  ]) {
    story.scroll(progress);
    assert.equal(story.slides[active].attrs['aria-hidden'], 'false');
    assert.equal(story.buttons[active].attrs['aria-pressed'], 'true');
    assert.equal(story.caption.textContent, description);
  }
});

test('each frame is composed as an opaque background and a fading foreground', () => {
  const story = fixture();
  story.scroll(.25);
  assert.equal(story.slides[0].style.opacity, '1');
  assert.ok(Math.abs(Number(story.slides[1].style.opacity) - .5) < .00001);
  story.scroll(.22);
  assert.ok(Number(story.slides[1].style.opacity) < .5);
  assert.equal(story.slides[0].style.opacity, '1');
});

test('slow photos preserve the current content and catch up when the image loads', () => {
  const story = fixture();
  const photo = story.photos[1];
  photo.complete = false;
  photo.naturalWidth = 0;
  story.scroll(.5);
  assert.equal(story.slides[0].style.opacity, '1');
  assert.equal(story.caption.textContent, 'First description');
  photo.complete = true;
  photo.naturalWidth = 100;
  photo.handlers.load();
  story.sync();
  assert.equal(story.caption.textContent, 'Second description');
});

test('desktop controls move to the matching point using the current section bounds', () => {
  const story = fixture();
  story.section.offset = 1820;
  story.buttons[2].handlers.click();
  assert.equal(story.caption.textContent, 'Third description');
  assert.ok(Math.abs(story.window.lastScroll.top - (1820 - 76 + 850)) < .001);
  assert.equal(story.window.lastScroll.behavior, 'smooth');
  story.window.handlers.pointerdown();
  story.scroll(.5);
  assert.equal(story.caption.textContent, 'Second description');
});

test('reduced-motion layouts switch images without moving the page', () => {
  for (const options of [{ reducedMotion: true }]) {
    const story = fixture(options);
    assert.equal(story.section.classList.has('is-flowing'), true);
    story.buttons[2].handlers.click();
    assert.equal(story.caption.textContent, 'Third description');
    assert.equal(story.window.lastScroll, undefined);
    story.window.scrollY += 50;
    story.window.handlers.scroll();
    story.sync();
    assert.equal(story.caption.textContent, 'Third description');
  }
});

test('mobile photos advance and reverse with scroll while the scene stays pinned', () => {
  const story = fixture({ width: 390, height: 844 });
  assert.equal(story.section.classList.has('is-flowing'), false);
  for (const [progress, description] of [[.5, 'Second description'], [1, 'Third description'], [0, 'First description']]) {
    story.scroll(progress);
    assert.equal(story.caption.textContent, description);
  }
  story.buttons[2].handlers.click();
  assert.equal(story.window.lastScroll.behavior, 'smooth');
});

function wheel(story, deltaY = 120, extra = {}) {
  let canceled = false;
  story.window.handlers.wheel({deltaY, deltaX: 0, preventDefault() { canceled = true; }, ...extra});
  return canceled;
}

test('one wheel burst stops at the next word, then fresh gestures advance and reverse', () => {
  for (const width of [390, 1440]) {
    const story = fixture({width});
    story.scroll(0);
    assert.equal(wheel(story), true);
    story.advance(300);
    assert.equal(wheel(story, 3000), true);
    story.advance();
    assert.equal(story.caption.textContent, 'Second description');
    assert.equal(wheel(story), true);
    story.advance();
    assert.equal(story.caption.textContent, 'Third description');
    assert.equal(wheel(story, -120), true);
    story.advance();
    assert.equal(story.caption.textContent, 'Second description');
  }
});

test('first and last word release outgoing gestures and allow reverse entry', () => {
  const story = fixture({width:390});
  story.scroll(0);
  assert.equal(wheel(story, -120), false);
  story.scroll(1);
  assert.equal(wheel(story, 120), false);
  story.scroll(1.1);
  assert.equal(wheel(story, -120), true);
  story.advance();
  assert.equal(story.caption.textContent, 'Third description');
  story.scroll(-.1);
  assert.equal(wheel(story), true);
  story.advance();
  assert.equal(story.caption.textContent, 'First description');
});

test('one touch swipe advances once; taps, cancellation, pinch and horizontal gestures do not', () => {
  const story = fixture({width:390});
  const touch = (x,y) => ({touches:[{clientX:x,clientY:y}],preventDefault(){}});
  story.scroll(0);
  story.window.handlers.touchstart(touch(150,500));
  for (const y of [490,450,350,200]) story.window.handlers.touchmove(touch(150,y));
  story.window.handlers.touchend();
  story.advance();
  assert.equal(story.caption.textContent, 'Second description');
  story.window.handlers.touchstart(touch(150,500));
  story.window.handlers.touchend();
  story.advance();
  assert.equal(story.caption.textContent, 'Second description');
  story.window.handlers.touchstart(touch(150,500));
  story.window.handlers.touchmove(touch(300,495));
  story.window.handlers.touchend();
  story.advance();
  assert.equal(story.caption.textContent, 'Second description');
  story.window.handlers.touchstart(touch(150,500));
  story.window.handlers.touchmove(touch(150,400));
  story.window.handlers.touchcancel();
  story.window.handlers.touchend();
  story.advance();
  assert.equal(story.caption.textContent, 'Second description');
  story.window.handlers.touchstart({touches:[{},{}]});
  story.window.handlers.touchend();
  assert.equal(wheel(story,120,{ctrlKey:true}),false);
});
