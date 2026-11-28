/**
 * One exchange after another, and what trails in around them: a finished
 * answer still up to be read must not hold up the next question, sounds that
 * arrive late must not set it listening again, and someone speaking or being
 * answered is someone being there.
 */
import { describe, expect, it } from 'vitest';
import { AvatarEngine, type EngineOptions } from './engine';
import { createConversation } from './talk';

function setup(options: EngineOptions = {}) {
  const clock = { now: 1_000 };
  const engine = new AvatarEngine({ now: () => clock.now, wallClock: () => new Date(2026, 0, 15, 14, 0), life: { greeted: '2026-01-15' }, ...options });
  return { clock, engine, shot: () => engine.getSnapshot() };
}

// Timers that never fire: the engine's own clock is all that matters here.
const noTimers = { set: (): unknown => 0, clear: (): void => undefined };

describe('a second question while the first answer is still up', () => {
  it('shows the second answer of a conversation that is asked twice in a row', async () => {
    const { engine, shot } = setup();
    const talk = createConversation(engine, {
      answer: async (question) => (question === 'one' ? 'First answer.' : 'Second answer.'),
      timers: noTimers,
    });
    await talk.ask('one');
    expect(shot().talkText).toBe('First answer.');
    await talk.ask('two');
    expect(shot()).toMatchObject({ talk: 'speaking', talkText: 'Second answer.', talkStreaming: false });
  });

  it('lets an exchange under a new id take the place of an answer that is whole', () => {
    const { clock, engine, shot } = setup();
    engine.send({ type: 'answer_start', id: 'a' });
    engine.send({ type: 'answer_end', id: 'a', text: 'First answer.' });
    clock.now += 1_000;
    engine.send({ type: 'answer_start', id: 'b' });
    expect(shot().talk).toBe('thinking');
    engine.send({ type: 'answer', id: 'b', text: 'Second' });
    expect(shot()).toMatchObject({ talk: 'speaking', talkText: 'Second', talkStreaming: true });
    // What is late for the first one stays dropped.
    engine.send({ type: 'answer', id: 'a', text: 'First answer, again.' });
    engine.send({ type: 'answer_end', id: 'b', text: 'Second answer.' });
    expect(shot().talkText).toBe('Second answer.');
  });

  it('with no ids, takes answer_start as the next exchange beginning', () => {
    const { clock, engine, shot } = setup();
    engine.send({ type: 'answer_start' });
    engine.send({ type: 'answer_end', text: 'Hello there, friend.' });
    clock.now += 1_000;
    engine.send({ type: 'answer_start' });
    expect(shot()).toMatchObject({ talk: 'thinking' });
    // The new answer opens with the same word as the old: not the old one sent again.
    engine.send({ type: 'answer', text: 'Hello' });
    expect(shot()).toMatchObject({ talk: 'speaking', talkText: 'Hello', talkStreaming: true });
  });

  it('still drops another exchange while one is being listened to, thought about or still arriving', () => {
    const { engine, shot } = setup();
    engine.send({ type: 'answer_start', id: 'a' });
    engine.send({ type: 'answer', id: 'a', text: 'Still arriv' });
    engine.send({ type: 'answer_start', id: 'b' });
    engine.send({ type: 'answer_end', id: 'b', text: 'Other.' });
    expect(shot()).toMatchObject({ talkText: 'Still arriv', talkStreaming: true });
    expect(engine.explain().talk?.id).toBe('a');
  });

  it('knows a late event for what it is long after its exchange ended', () => {
    const { engine, shot } = setup();
    for (let i = 0; i < 20; i++) {
      engine.send({ type: 'listen_start', id: `e${i}` });
      engine.send({ type: 'talk_end', id: `e${i}` });
    }
    engine.send({ type: 'answer_start', id: 'e0' });
    expect(shot().talk).toBeNull();
  });
});

describe('what trails in after an exchange', () => {
  it('is not set listening again by a level that arrives late', () => {
    const { clock, engine, shot } = setup();
    engine.send({ type: 'listen_start' });
    clock.now += 500;
    engine.send({ type: 'listen_end', text: '' });
    clock.now += 20;
    engine.send({ type: 'listen_level', level: 0.4 });
    engine.tick();
    expect(shot().talk).toBeNull();
  });

  it('keeps thinking while an answer has only blank lines in it', () => {
    const { engine, shot } = setup();
    engine.send({ type: 'answer_start', id: 'a' });
    engine.send({ type: 'answer', id: 'a', text: '\n\n  ' });
    expect(shot()).toMatchObject({ talk: 'thinking', talkText: null, talkStreaming: false });
    engine.send({ type: 'answer', id: 'a', text: '\n\nHere it is' });
    expect(shot()).toMatchObject({ talk: 'speaking', talkText: 'Here it is' });
  });
});

describe('words that are too long to show', () => {
  it('keeps the newest words of what is being heard, and lets the start go', () => {
    const { engine, shot } = setup();
    const said = Array.from({ length: 60 }, (_, i) => `word${i}`).join(' ') + ' LASTWORD';
    engine.send({ type: 'listen_start', id: 'a' });
    engine.send({ type: 'heard', id: 'a', text: said });
    const shown = shot().talkText ?? '';
    expect(shown.startsWith('…')).toBe(true);
    expect(shown.endsWith('LASTWORD')).toBe(true);
    expect(shown.length).toBeLessThanOrEqual(140);
    // Something short is shown as it is.
    engine.send({ type: 'heard', id: 'a', text: '  just  this ' });
    expect(shot().talkText).toBe('just this');
  });

  it('never cuts an emoji in half, at either end', () => {
    const { engine, shot } = setup();
    const lone = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
    // One emoji (two units) across the cut at the end of an answer.
    engine.send({ type: 'answer_end', text: 'a'.repeat(598) + '\u{1F600}' + 'b'.repeat(10) });
    const answer = shot().talkText ?? '';
    expect(answer.endsWith('…')).toBe(true);
    expect(answer).not.toMatch(lone);
    // And across the cut at the start of what is heard.
    engine.send({ type: 'listen_start', id: 'h' });
    engine.send({ type: 'heard', id: 'h', text: 'x'.repeat(20) + '\u{1F600}' + 'y'.repeat(138) });
    const heard = shot().talkText ?? '';
    expect(heard.startsWith('…')).toBe(true);
    expect(heard).not.toMatch(lone);
  });
});

describe('an exchange going on is someone being there', () => {
  const MINUTE = 60_000;

  it('stays awake while someone is speaking for longer than it takes to fall asleep', () => {
    const { clock, engine, shot } = setup({ sleepAfterMs: MINUTE });
    engine.send({ type: 'listen_start', id: 'q' });
    for (let i = 0; i < 600; i++) {
      clock.now += 200;
      engine.send({ type: 'listen_level', id: 'q', level: 0.4 });
      engine.tick();
    }
    expect(shot()).toMatchObject({ talk: 'listening', state: 'idle' });
  });

  it('stays awake while an answer is still arriving', () => {
    const { clock, engine, shot } = setup({ sleepAfterMs: MINUTE });
    engine.send({ type: 'answer_start', id: 'a' });
    let text = '';
    for (let i = 0; i < 120; i++) {
      clock.now += 1_000;
      text += 'word ';
      engine.send({ type: 'answer', id: 'a', text });
      engine.tick();
    }
    expect(shot()).toMatchObject({ talkStreaming: true, state: 'idle' });
  });
});
