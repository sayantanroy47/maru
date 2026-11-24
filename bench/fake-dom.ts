/**
 * Just enough of the DOM for `paintFrame` to run in node, counting every
 * write that would reach the real DOM. It measures what the renderer's own
 * JavaScript costs and how many writes a frame makes; it says nothing about
 * what the browser then spends on style, layout and paint (see browser.mjs).
 */

export const writes = { attributes: 0, styles: 0, dataset: 0, nodes: 0 };

export function resetWrites(): void {
  writes.attributes = 0;
  writes.styles = 0;
  writes.dataset = 0;
  writes.nodes = 0;
}

export function totalWrites(): number {
  return writes.attributes + writes.styles + writes.dataset + writes.nodes;
}

function counted(kind: 'styles' | 'dataset'): Record<string, string> {
  return new Proxy({} as Record<string, string>, {
    // The CSSStyleDeclaration methods the painter calls for custom properties (eyes, superpowers).
    get(target, key) {
      if (key === 'setProperty') return (name: string, value: string) => void ((writes[kind]++), (target[name] = value));
      if (key === 'removeProperty') return (name: string) => void ((writes[kind]++), delete target[name]);
      return target[key as string];
    },
    set(target, key, value) {
      writes[kind]++;
      target[key as string] = value as string;
      return true;
    },
    deleteProperty(target, key) {
      writes[kind]++;
      delete target[key as string];
      return true;
    },
  });
}

export class FakeElement {
  readonly attributes = new Map<string, string>();
  readonly childNodes: FakeElement[] = [];
  readonly style = counted('styles');
  readonly dataset = counted('dataset');
  textContent = '';
  constructor(readonly nodeName: string) {}
  setAttribute(name: string, value: string): void {
    writes.attributes++;
    this.attributes.set(name, String(value));
  }
  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }
  get firstChild(): FakeElement | null {
    return this.childNodes[0] ?? null;
  }
  get lastChild(): FakeElement | null {
    return this.childNodes[this.childNodes.length - 1] ?? null;
  }
  appendChild(child: FakeElement): FakeElement {
    writes.nodes++;
    this.childNodes.push(child);
    return child;
  }
  removeChild(child: FakeElement): FakeElement {
    writes.nodes++;
    const index = this.childNodes.indexOf(child);
    if (index >= 0) this.childNodes.splice(index, 1);
    return child;
  }
}

/** Install a `document` with `createElementNS`, as `paintSprite` needs. */
export function installFakeDocument(): void {
  (globalThis as { document?: unknown }).document = {
    createElementNS: (_ns: string, name: string) => new FakeElement(name),
  };
}

/** Every named node the drawing has, created the first time it is asked for. */
export function fakeNodes(): Record<string, FakeElement> {
  const made: Record<string, FakeElement> = {};
  return new Proxy(made, {
    get(target, key) {
      if (typeof key !== 'string') return undefined;
      return (target[key] ??= new FakeElement('g'));
    },
  });
}
