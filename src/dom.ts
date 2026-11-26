/**
 * `maru-buddy/dom`: the avatar for an application that is not written in
 * React. Give `mount` an element and it draws the avatar there; what comes
 * back is the engine to send events to, and a few things to call:
 *
 *   import { mount } from 'maru-buddy/dom';
 *
 *   const maru = mount(document.getElementById('avatar')!, { size: 'medium' });
 *   maru.send({ type: 'message_sent' });
 *   maru.say('Build passed');
 *   maru.update({ palette: 'mint' });
 *   maru.unmount();
 *
 * The drawing is still done by the React component, so `react` and
 * `react-dom` have to be installed; the application itself writes none.
 */
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { AvatarEngine, type EngineOptions } from './core/engine';
import type { AvatarEvent, EmotionId } from './core/events';
import { Maru, type MaruProps } from './react/Maru';

/** Everything the component takes, except the engine: `mount` makes that, or is given one. */
export type MountProps = Omit<MaruProps, 'engine'>;

export interface MountOptions extends MountProps {
  /** An engine of your own, to share with something else. Left out, one is made from `engineOptions`. */
  engine?: AvatarEngine;
  /** Options for the engine `mount` makes: see `EngineOptions`. Ignored when `engine` is given. */
  engineOptions?: EngineOptions;
}

/** What `mount` hands back. */
export interface MaruHandle {
  /** The engine behind it: `engine.send(event)`, `engine.explain()`, `engine.getLife()`. */
  readonly engine: AvatarEngine;
  /** The same as `engine.send(event)`. */
  send(event: AvatarEvent): void;
  /**
   * Say something in a few words over its head. `ms` is how long it stays (left out, as long as it
   * takes to read); with an `emotion` it acts the feeling out as it speaks.
   */
  say(text: string, options?: number | { ms?: number; emotion?: EmotionId }): void;
  /** Take away what it is saying. */
  hush(): void;
  /** Change some of its props. Anything not named keeps its value; a value of `undefined` goes back to the default. */
  update(props: Partial<MountProps>): void;
  /** Take it off the page and stop all its work. The engine is left as it is. */
  unmount(): void;
}

/**
 * Draw the avatar inside `container`. Call `unmount()` on what it returns
 * before the element is removed. It throws only if `container` is not an
 * element, since nothing can be drawn then.
 */
export function mount(container: Element, options: MountOptions = {}): MaruHandle {
  if (typeof Element === 'undefined' || !(container instanceof Element)) {
    throw new TypeError('mount needs the element to draw the avatar in');
  }
  const { engine: given, engineOptions, ...first } = options ?? {};
  const engine = given instanceof AvatarEngine ? given : new AvatarEngine(engineOptions);
  const root = createRoot(container);
  let props: MountProps = first;
  let mounted = true;
  const draw = (): void => root.render(createElement(Maru, { ...props, engine }));
  draw();
  return {
    engine,
    send: (event) => engine.send(event),
    say: (text, options) =>
      engine.send(typeof options === 'number' ? { type: 'say', text, ms: options } : { type: 'say', text, ms: options?.ms, emotion: options?.emotion }),
    hush: () => engine.send({ type: 'hush' }),
    update(next) {
      if (!mounted || next === null || typeof next !== 'object') return;
      props = { ...props, ...next };
      draw();
    },
    unmount() {
      if (!mounted) return;
      mounted = false;
      root.unmount();
    },
  };
}
