// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { AvatarEngine } from '../core/engine';
import { createConversation, type AnswerResult, type Conversation } from '../core/talk';
import { Maru } from './Maru';
import {
  advance,
  box,
  clock,
  contextMenu,
  findRole,
  frame,
  makeEngine,
  must,
  press,
  render,
  sendEvent,
  stubBox,
} from './kit.test';

/** The avatar's root element. */
function rootOf(container: HTMLElement): HTMLElement {
  return must(container.querySelector<HTMLElement>('.maru-root'), 'the avatar root');
}

/** The speech bubble, if it is showing. It is portalled to the body. */
function bubbleOf(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.maru-say');
}

/** The words in the bubble: its text, not the stylesheet that is inside it too. */
function wordsOf(bubble: HTMLElement): string {
  return must(bubble.querySelector('.maru-say-text'), 'the bubble text').textContent ?? '';
}

function liveRegions(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[role="status"][aria-live="polite"]'));
}

/** How many speech bubbles are on the page: an exchange and what the host says share the one place. */
function bubbleCount(): number {
  return document.querySelectorAll('.maru-say').length;
}

/** A conversation whose hooks never finish, so it stays in the phase the test puts it in. */
function talker(engine: AvatarEngine): Conversation {
  return createConversation(engine, {
    listen: () => new Promise<string>(() => undefined),
    answer: () => new Promise<AnswerResult>(() => undefined),
  });
}

describe('SpeechBubble through Maru', () => {
  it('shows what it is told to say, hidden from assistive technology, and hides when hushed', () => {
    // The words are read through the live region, so the bubble itself is hidden from screen readers and takes no focus.
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} label="Robo" />);
    // A bubble only shows over an avatar that is on the page: give it a place in the window.
    stubBox(rootOf(container), box(400, 300, 44, 44));

    sendEvent(engine, { type: 'say', text: 'Build passed' });
    frame();
    const bubble = must(bubbleOf(), 'the speech bubble');
    expect(wordsOf(bubble)).toBe('Build passed');
    expect(bubble.getAttribute('aria-hidden')).toBe('true');
    expect(bubble.hasAttribute('tabindex')).toBe(false);
    bubble.focus();
    expect(document.activeElement).not.toBe(bubble);

    sendEvent(engine, { type: 'hush' });
    expect(bubbleOf()).toBeNull();
  });

  it('goes away by itself once its time is up, and not before', () => {
    // The engine decides how long a line stays; the bubble only follows the engine's clock.
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} label="Robo" />);
    stubBox(rootOf(container), box(400, 300, 44, 44));

    sendEvent(engine, { type: 'say', text: 'Build passed' });
    const until = engine.read().speechUntil;
    expect(until).toBeGreaterThan(clock.now);

    advance(until - clock.now - 100);
    expect(bubbleOf()).not.toBeNull();

    advance(200);
    expect(bubbleOf()).toBeNull();
    expect(engine.getSnapshot().speech).toBeNull();
  });

  it('is hushed by a click on it', () => {
    // A click on the bubble dismisses it: it sends `hush` to the engine, so the engine and the page agree.
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} label="Robo" />);
    stubBox(rootOf(container), box(400, 300, 44, 44));

    sendEvent(engine, { type: 'say', text: 'Build passed' });
    const bubble = must(bubbleOf(), 'the speech bubble');
    act(() => bubble.click());

    expect(engine.getSnapshot().speech).toBeNull();
    expect(bubbleOf()).toBeNull();
  });

  it('is not shown when speech is off, though the engine still holds the words', () => {
    // Off is a display choice: a host that hides the bubble still has the text, and can show it some other way.
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} speech={false} label="Robo" />);
    stubBox(rootOf(container), box(400, 300, 44, 44));

    sendEvent(engine, { type: 'say', text: 'Build passed' });
    frame();
    expect(bubbleOf()).toBeNull();
    expect(engine.getSnapshot().speech).toBe('Build passed');
  });

  it('is taken away while the action menu is open, and returns when the menu closes if it is still being said', () => {
    // The action menu takes the spot over the head; the bubble comes back afterwards, because the words are still there.
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} label="Robo" onSideChat={() => {}} onOpenMenu={() => {}} />);
    const root = rootOf(container);
    stubBox(root, box(400, 300, 44, 44));

    sendEvent(engine, { type: 'say', text: 'Build passed' });
    frame();
    expect(bubbleOf()).not.toBeNull();

    contextMenu(root);
    expect(findRole(document.body, 'menu')).toHaveLength(1);
    expect(bubbleOf()).toBeNull();

    press(must(findRole(document.body, 'menuitem')[0], 'a menu item'), 'Escape');
    expect(findRole(document.body, 'menu')).toHaveLength(0);
    expect(bubbleOf()).not.toBeNull();
  });

  it('is read out through the live region as "<label> says: <text>" when announcements are on', () => {
    // What it says is announced as it changes, with the avatar's name, so a listener knows who is speaking.
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} label="Robo" />);
    stubBox(rootOf(container), box(400, 300, 44, 44));
    const region = must(liveRegions()[0], 'the live region');

    sendEvent(engine, { type: 'say', text: 'Build passed' });
    expect(region.textContent?.trim()).toBe('Robo says: Build passed');
    sendEvent(engine, { type: 'hush' });
    expect(region.textContent?.trim()).toBe('Robo says: Build passed');
  });

  it('does not read out what it says when announcements are off, or when speech is off', () => {
    // Either switch on its own is enough to keep the words off the screen reader.
    const quiet = makeEngine();
    const first = render(<Maru engine={quiet} label="Robo" announce={false} />);
    stubBox(rootOf(first.container), box(400, 300, 44, 44));
    sendEvent(quiet, { type: 'say', text: 'Build passed' });
    expect(liveRegions()).toHaveLength(0);
    first.unmount();

    const silent = makeEngine();
    const second = render(<Maru engine={silent} label="Robo" speech={false} />);
    stubBox(rootOf(second.container), box(400, 300, 44, 44));
    sendEvent(silent, { type: 'say', text: 'Build passed' });
    const region = must(liveRegions()[0], 'the live region');
    expect(region.textContent?.trim()).toBe('');
  });

  it('cuts a very long line to the engine limit, with an ellipsis', () => {
    // The engine trims what it is given; the bubble shows exactly what the engine holds, never more.
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} label="Robo" />);
    stubBox(rootOf(container), box(400, 300, 44, 44));

    sendEvent(engine, { type: 'say', text: 'word '.repeat(80) });
    const held = must(engine.getSnapshot().speech, 'the held speech');
    expect(held.length).toBeLessThanOrEqual(140);
    expect(held.endsWith('…')).toBe(true);

    const bubble = must(bubbleOf(), 'the speech bubble');
    expect(wordsOf(bubble)).toBe(held);
  });
});

describe('SpeechBubble for an exchange, through Maru', () => {
  it('shows "Listening…" in a muted tone, then the words heard, also muted', () => {
    // While it listens the bubble says so; the user's own words replace the placeholder as they are heard.
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} label="Robo" />);
    stubBox(rootOf(container), box(400, 300, 44, 44));

    sendEvent(engine, { type: 'listen_start' });
    const placeholder = must(bubbleOf(), 'the bubble while listening');
    expect(wordsOf(placeholder)).toBe('Listening…');
    expect(placeholder.getAttribute('data-tone')).toBe('muted');

    sendEvent(engine, { type: 'heard', text: 'what is the build' });
    const heard = must(bubbleOf(), 'the bubble with the words');
    expect(wordsOf(heard)).toBe('what is the build');
    expect(heard.getAttribute('data-tone')).toBe('muted');
  });

  it('shows three dots and no words while it thinks', () => {
    // Thinking is the dots alone: no words, and not the listening placeholder either.
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} label="Robo" />);
    stubBox(rootOf(container), box(400, 300, 44, 44));

    sendEvent(engine, { type: 'listen_start' });
    sendEvent(engine, { type: 'heard', text: 'what is the build' });
    sendEvent(engine, { type: 'listen_end', text: 'What is the build status?' });
    const bubble = must(bubbleOf(), 'the bubble while thinking');
    expect(bubble.querySelectorAll('.maru-say-dot')).toHaveLength(3);
    expect(bubble.getAttribute('data-pending')).toBe('true');
    expect(wordsOf(bubble)).toBe('');
  });

  it('shows an answer as it arrives, keeping its newest words in view, and from its start once it is whole', () => {
    // The answer's box is six lines high and scrolls: while it arrives its end is kept in view, and once it is whole its start is.
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} label="Robo" />);
    stubBox(rootOf(container), box(400, 300, 44, 44));

    sendEvent(engine, { type: 'answer_start' });
    sendEvent(engine, { type: 'answer', text: 'It is' });
    const bubble = must(bubbleOf(), 'the bubble with the answer');
    const text = must(bubble.querySelector<HTMLElement>('.maru-say-text'), 'the answer text');
    expect(wordsOf(bubble)).toBe('It is');
    expect(bubble.getAttribute('data-wide')).toBe('true');
    expect(bubble.getAttribute('data-reading')).toBe('true');
    expect(bubble.getAttribute('data-follow')).toBe('true');
    expect(bubble.style.getPropertyValue('--mr-say-lines')).toBe('6');

    // Taller than its box: the end of the text is scrolled into view as it grows.
    Object.defineProperty(text, 'scrollHeight', { configurable: true, value: 240 });
    sendEvent(engine, { type: 'answer', text: 'It is green, and the build has been passing since noon.' });
    expect(text.scrollTop).toBe(240);
    expect(wordsOf(bubble)).toBe('It is green, and the build has been passing since noon.');

    // Whole: it is shown from its start, and the text is no longer following.
    sendEvent(engine, { type: 'answer_end' });
    expect(bubble.getAttribute('data-follow')).toBeNull();
    expect(text.scrollTop).toBe(0);
  });

  it('is gone when the exchange ends, and when a finished answer is hushed', () => {
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} label="Robo" />);
    stubBox(rootOf(container), box(400, 300, 44, 44));

    sendEvent(engine, { type: 'listen_start' });
    expect(bubbleOf()).not.toBeNull();
    sendEvent(engine, { type: 'talk_end' });
    expect(bubbleOf()).toBeNull();

    sendEvent(engine, { type: 'answer_start' });
    sendEvent(engine, { type: 'answer', text: 'It is green.' });
    sendEvent(engine, { type: 'answer_end' });
    expect(wordsOf(must(bubbleOf(), 'the finished answer'))).toBe('It is green.');
    sendEvent(engine, { type: 'hush' });
    expect(bubbleOf()).toBeNull();
    expect(engine.getSnapshot().talk).toBeNull();
  });

  it('takes the place of a line the host says, and the line comes back when the exchange ends', () => {
    // One bubble at a time: the exchange is what the user is doing, so it shows, and the line is still being said afterwards.
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} label="Robo" />);
    stubBox(rootOf(container), box(400, 300, 44, 44));

    sendEvent(engine, { type: 'say', text: 'Build passed' });
    expect(wordsOf(must(bubbleOf(), 'the line'))).toBe('Build passed');
    sendEvent(engine, { type: 'listen_start' });
    expect(bubbleCount()).toBe(1);
    expect(wordsOf(must(bubbleOf(), 'the exchange bubble'))).toBe('Listening…');
    sendEvent(engine, { type: 'talk_end' });
    expect(bubbleCount()).toBe(1);
    expect(wordsOf(must(bubbleOf(), 'the line again'))).toBe('Build passed');
  });

  it('shows an exchange when speech is off, and no line the host says', () => {
    // Speech off hides what the host says; an exchange the user started is not the host's, so it still shows.
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} speech={false} label="Robo" />);
    stubBox(rootOf(container), box(400, 300, 44, 44));

    sendEvent(engine, { type: 'say', text: 'Build passed' });
    expect(bubbleOf()).toBeNull();
    sendEvent(engine, { type: 'listen_start' });
    expect(wordsOf(must(bubbleOf(), 'the exchange bubble'))).toBe('Listening…');
  });

  it('calls the conversation off when clicked while it listens', () => {
    // With a conversation the click goes through it, so its own state goes back to idle with the engine's.
    const engine = makeEngine();
    const conversation = talker(engine);
    const cancel = vi.spyOn(conversation, 'cancel');
    const { container } = render(<Maru engine={engine} label="Robo" conversation={conversation} />);
    stubBox(rootOf(container), box(400, 300, 44, 44));

    act(() => conversation.start());
    expect(conversation.phase).toBe('listening');
    act(() => must(bubbleOf(), 'the bubble while listening').click());

    expect(cancel).toHaveBeenCalledTimes(1);
    expect(conversation.phase).toBe('idle');
    expect(engine.getSnapshot().talk).toBeNull();
    expect(bubbleOf()).toBeNull();
  });

  it('ends the exchange through the engine when clicked while it listens, with no conversation', () => {
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} label="Robo" />);
    stubBox(rootOf(container), box(400, 300, 44, 44));

    sendEvent(engine, { type: 'listen_start' });
    act(() => must(bubbleOf(), 'the bubble while listening').click());
    expect(engine.getSnapshot().talk).toBeNull();
    expect(bubbleOf()).toBeNull();
  });

  it('takes a finished answer away when it is clicked', () => {
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} label="Robo" />);
    stubBox(rootOf(container), box(400, 300, 44, 44));

    sendEvent(engine, { type: 'answer_start' });
    sendEvent(engine, { type: 'answer', text: 'It is green.' });
    sendEvent(engine, { type: 'answer_end' });
    act(() => must(bubbleOf(), 'the finished answer').click());
    expect(engine.getSnapshot().talk).toBeNull();
    expect(bubbleOf()).toBeNull();
  });

  it('ends the exchange when Escape is pressed on the focused avatar, and does nothing on Escape otherwise', () => {
    // Escape only means something while an exchange is on: with nothing on, the line the host says is left alone.
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} label="Robo" />);
    const root = rootOf(container);
    stubBox(root, box(400, 300, 44, 44));

    sendEvent(engine, { type: 'say', text: 'Build passed' });
    press(root, 'Escape');
    expect(engine.getSnapshot().speech).toBe('Build passed');

    sendEvent(engine, { type: 'listen_start' });
    press(root, 'Escape');
    expect(engine.getSnapshot().talk).toBeNull();
    // The line the host said is still being said, so it comes back.
    expect(wordsOf(must(bubbleOf(), 'the line again'))).toBe('Build passed');
  });

  it('announces that it is listening, and an answer once it is whole, but not the words heard or the answer as it arrives', () => {
    // A screen reader hears each of the two once. The words as they are heard, and the answer as it streams, are not read out.
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} label="Robo" />);
    stubBox(rootOf(container), box(400, 300, 44, 44));
    const region = must(liveRegions()[0], 'the live region');

    sendEvent(engine, { type: 'listen_start' });
    expect(region.textContent?.trim()).toBe('Robo is listening');
    const held = region.textContent;
    sendEvent(engine, { type: 'heard', text: 'what is the build' });
    expect(region.textContent).toBe(held);
    sendEvent(engine, { type: 'listen_end', text: 'what is the build' });
    sendEvent(engine, { type: 'answer_start' });
    sendEvent(engine, { type: 'answer', text: 'It is' });
    expect(region.textContent).toBe(held);

    sendEvent(engine, { type: 'answer', text: 'It is green.' });
    sendEvent(engine, { type: 'answer_end' });
    expect(region.textContent?.trim()).toBe('Robo says: It is green.');
    // Once: taking the answer away does not read it again.
    const said = region.textContent;
    sendEvent(engine, { type: 'hush' });
    expect(region.textContent).toBe(said);
  });

  it('announces nothing about the exchange when announcements are off, though the bubble still shows', () => {
    const engine = makeEngine();
    const { container } = render(<Maru engine={engine} announce={false} label="Robo" />);
    stubBox(rootOf(container), box(400, 300, 44, 44));

    sendEvent(engine, { type: 'listen_start' });
    expect(liveRegions()).toHaveLength(0);
    expect(wordsOf(must(bubbleOf(), 'the exchange bubble'))).toBe('Listening…');
  });
});
