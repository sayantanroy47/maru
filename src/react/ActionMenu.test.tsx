// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { AvatarEngine } from '../core/engine';
import { createConversation, type AnswerResult, type Conversation } from '../core/talk';
import type { MaruAction } from './ActionMenu';
import { Maru } from './Maru';
import {
  box,
  contextMenu,
  findRole,
  frame,
  makeEngine,
  must,
  press,
  render,
  stubBox,
} from './kit.test';

/** The avatar's root element. */
function rootOf(container: HTMLElement): HTMLElement {
  return must(container.querySelector<HTMLElement>('.maru-root'), 'the avatar root');
}

/** The open menu, if any. It is portalled to the body, so it is looked for there. */
function menus(): HTMLElement[] {
  return findRole(document.body, 'menu');
}

function items(): HTMLElement[] {
  return findRole(document.body, 'menuitem');
}

function itemNamed(name: string): HTMLElement {
  return must(findRole(document.body, 'menuitem', name)[0], `the menu item "${name}"`);
}

/** The labels of the items in the open menu, in order. */
function labels(): string[] {
  return items().map((el) => (el.textContent ?? '').trim());
}

/** A conversation whose hooks never finish, so it stays in the phase the test puts it in. */
function talker(engine: AvatarEngine): Conversation {
  return createConversation(engine, {
    listen: () => new Promise<string>(() => undefined),
    answer: () => new Promise<AnswerResult>(() => undefined),
  });
}

describe('ActionMenu through Maru', () => {
  it('opens on a right-click with the built-in choices, and "More…" last', () => {
    // The right-click bubble is the host's way in: side chat first, the host's own menu last.
    const onSideChat = vi.fn();
    const onOpenMenu = vi.fn();
    const { container } = render(<Maru engine={makeEngine()} label="Robo" onSideChat={onSideChat} onOpenMenu={onOpenMenu} />);

    // A prevented default tells the browser not to show its own menu on top.
    const notPrevented = contextMenu(rootOf(container));
    expect(notPrevented).toBe(false);

    const open = menus();
    expect(open).toHaveLength(1);
    expect(open[0]?.getAttribute('aria-label')).toBe('Robo');
    expect(labels()).toContain('Open side chat');
    expect(labels().at(-1)).toBe('More…');
    expect(onOpenMenu).not.toHaveBeenCalled();
  });

  it('gives a function the built-in choices and shows exactly what it returns', () => {
    // A function owns the whole menu: it sees the built-in ones (with "More…" last) and may reorder, drop or replace them.
    let seen: readonly string[] = [];
    const hide = vi.fn();
    const settings = vi.fn();
    const actions = (builtIn: readonly MaruAction[]): MaruAction[] => {
      seen = builtIn.map((action) => action.label);
      return [
        { id: 'hide', label: 'Hide', onSelect: hide },
        { id: 'settings', label: 'Settings…', onSelect: settings },
      ];
    };
    const { container } = render(<Maru engine={makeEngine()} onSideChat={() => {}} onOpenMenu={() => {}} actions={actions} />);

    contextMenu(rootOf(container));
    expect(seen[0]).toBe('Open side chat');
    expect(seen.at(-1)).toBe('More…');
    expect(labels()).toEqual(['Hide', 'Settings…']);
  });

  it('runs a lone choice on a right-click instead of opening a menu', () => {
    // One item is no choice: the right-click just does it. Superpowers are off so the one item is the only one.
    const only = vi.fn();
    const { container } = render(
      <Maru engine={makeEngine()} behavior={{ superpowers: false }} actions={[{ id: 'only', label: 'Only', onSelect: only }]} />,
    );

    contextMenu(rootOf(container));
    expect(only).toHaveBeenCalledTimes(1);
    expect(menus()).toHaveLength(0);
  });

  it('closes on Escape and gives focus back to the avatar', () => {
    const { container } = render(
      <Maru engine={makeEngine()} behavior={{ superpowers: false }} actions={[{ id: 'a', label: 'Alpha', onSelect: () => {} }, { id: 'b', label: 'Beta', onSelect: () => {} }]} />,
    );
    const root = rootOf(container);
    // Opened from the keyboard, so the first item takes focus.
    press(root, 'ContextMenu');
    expect(document.activeElement).toBe(itemNamed('Alpha'));

    press(itemNamed('Alpha'), 'Escape');
    expect(menus()).toHaveLength(0);
    expect(document.activeElement).toBe(root);
  });

  it('moves focus with the arrow keys and Home and End, skipping disabled choices', () => {
    // A disabled choice is shown but cannot be reached: the keyboard must step over it, both ways and at the ends.
    const actions: MaruAction[] = [
      { id: 'alpha', label: 'Alpha', onSelect: () => {} },
      { id: 'beta', label: 'Beta', onSelect: () => {}, disabled: true },
      { id: 'gamma', label: 'Gamma', onSelect: () => {} },
      { id: 'delta', label: 'Delta', onSelect: () => {} },
    ];
    const { container } = render(<Maru engine={makeEngine()} behavior={{ superpowers: false }} actions={actions} />);
    press(rootOf(container), 'ContextMenu');

    const focused = (): string | undefined => (document.activeElement as HTMLElement | null)?.textContent ?? undefined;
    expect(focused()).toBe('Alpha');

    press(itemNamed('Alpha'), 'ArrowDown');
    expect(focused()).toBe('Gamma');
    press(itemNamed('Gamma'), 'ArrowDown');
    expect(focused()).toBe('Delta');
    press(itemNamed('Delta'), 'ArrowDown');
    expect(focused()).toBe('Alpha');

    press(itemNamed('Alpha'), 'ArrowUp');
    expect(focused()).toBe('Delta');
    press(itemNamed('Delta'), 'ArrowUp');
    expect(focused()).toBe('Gamma');
    press(itemNamed('Gamma'), 'ArrowUp');
    expect(focused()).toBe('Alpha');

    press(itemNamed('Alpha'), 'End');
    expect(focused()).toBe('Delta');
    press(itemNamed('Delta'), 'Home');
    expect(focused()).toBe('Alpha');
  });

  it('runs the chosen item and closes the menu', () => {
    // Choosing closes first, then runs the choice: a choice that opens something else must not be fought by the old menu.
    const gamma = vi.fn();
    const alpha = vi.fn();
    const { container } = render(
      <Maru
        engine={makeEngine()}
        behavior={{ superpowers: false }}
        actions={[
          { id: 'alpha', label: 'Alpha', onSelect: alpha },
          { id: 'gamma', label: 'Gamma', onSelect: gamma },
        ]}
      />,
    );
    contextMenu(rootOf(container));
    expect(menus()).toHaveLength(1);

    act(() => itemNamed('Gamma').click());
    expect(gamma).toHaveBeenCalledTimes(1);
    expect(alpha).not.toHaveBeenCalled();
    expect(menus()).toHaveLength(0);
  });

  it('follows the avatar while it moves, and closes once it is out of the window', () => {
    // The menu sits over the avatar's head. A stroll or a drag moves the head, and the menu moves with it, without the page scrolling.
    const { container } = render(
      <Maru engine={makeEngine()} behavior={{ superpowers: false }} actions={[{ id: 'a', label: 'Alpha', onSelect: () => {} }, { id: 'b', label: 'Beta', onSelect: () => {} }]} />,
    );
    const root = rootOf(container);
    const avatar = stubBox(root, box(400, 300, 44, 44));
    contextMenu(root);
    const menu = must(menus()[0], 'the open menu');
    const startLeft = menu.style.left;
    const startTop = menu.style.top;
    expect(startLeft).toBe('422px');

    avatar.set(box(100, 200, 44, 44));
    frame();
    expect(menus()).toHaveLength(1);
    expect(menu.style.left).toBe('122px');
    expect(menu.style.top).not.toBe(startTop);
    expect(menu.style.left).not.toBe(startLeft);

    // Still in the window: it stays open. Out of it: the menu has nothing left to point at, so it closes.
    avatar.set(box(2_000, 200, 44, 44));
    frame();
    expect(menus()).toHaveLength(0);
  });
});

describe('ActionMenu talking through Maru', () => {
  it('offers Talk first when there is a conversation, and no talk choice without one', () => {
    // Talking is the first choice the menu offers when the avatar has a conversation; without one the menu is as it was.
    const engine = makeEngine();
    const withTalk = render(<Maru engine={engine} label="Robo" conversation={talker(engine)} onSideChat={() => {}} />);
    contextMenu(rootOf(withTalk.container));
    expect(labels()[0]).toBe('Talk');
    expect(labels()).toContain('Open side chat');
    withTalk.unmount();

    // A second choice keeps the menu open: one choice alone would just run on a right-click.
    const plain = render(<Maru engine={makeEngine()} label="Robo" onSideChat={() => {}} onOpenMenu={() => {}} />);
    contextMenu(rootOf(plain.container));
    expect(labels()).not.toContain('Talk');
    expect(labels()[0]).toBe('Open side chat');
  });

  it('starts listening when Talk is chosen, and then offers to stop listening', () => {
    // Choosing Talk closes the menu and starts the conversation: the root says so, for hosts and tests alike.
    const engine = makeEngine();
    const conversation = talker(engine);
    const { container } = render(<Maru engine={engine} label="Robo" conversation={conversation} onSideChat={() => {}} />);
    const root = rootOf(container);

    contextMenu(root);
    act(() => itemNamed('Talk').click());
    expect(menus()).toHaveLength(0);
    expect(conversation.phase).toBe('listening');
    expect(root.getAttribute('data-talk')).toBe('listening');

    contextMenu(root);
    expect(labels()[0]).toBe('Stop listening');
  });

  it('calls an answer off from the menu while it is thinking, returning the conversation to idle', () => {
    // In the thinking phase the same first choice reads "Stop answer", and choosing it takes the conversation back to idle.
    const engine = makeEngine();
    const conversation = talker(engine);
    const { container } = render(<Maru engine={engine} label="Robo" conversation={conversation} onSideChat={() => {}} />);
    const root = rootOf(container);

    act(() => {
      void conversation.ask('What is the build status?');
    });
    expect(conversation.phase).toBe('thinking');
    expect(root.getAttribute('data-talk')).toBe('thinking');

    contextMenu(root);
    expect(labels()[0]).toBe('Stop answer');
    act(() => itemNamed('Stop answer').click());
    expect(conversation.phase).toBe('idle');
    expect(root.getAttribute('data-talk')).toBeNull();
  });
});
