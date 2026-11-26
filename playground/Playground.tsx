import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import {
  AVATAR_SIZES,
  DEFAULT_CONFIG,
  EMOTIONS,
  Maru,
  PASTIMES,
  PASTIME_VERSIONS,
  SUPERPOWER_NAMES,
  superpowerTitle,
  PALETTES,
  PERSONALITIES,
  TRAILING,
  WEARABLES,
  describeSnapshot,
  resolveConfig,
  createConversation,
  useAvatarEngine,
  type AvatarBehavior,
  type AvatarColors,
  type AvatarEmotes,
  type AvatarEngine,
  type AvatarEvent,
  type AvatarLook,
  type DeepPartial,
  type PaletteName,
  type PersonalityName,
  type ToolKind,
  type TrailingName,
  type WearableName,
} from '../src';
import { WORK_PROPS } from '../examples/props';

interface Line {
  id: number;
  who: 'user' | 'agent' | 'tool' | 'approval';
  text: string;
  failed?: boolean;
}

/** Everything the customizer changes, passed straight to <Maru>. */
interface Custom {
  palette: PaletteName;
  colors: Partial<AvatarColors>;
  look: Partial<AvatarLook>;
  personality: PersonalityName;
  behavior: DeepPartial<AvatarBehavior>;
}

const INITIAL: Custom = {
  palette: 'classic',
  colors: {},
  look: {},
  personality: 'balanced',
  behavior: {},
};

/** A cancellable timeline: every wait rejects once the run is cancelled. */
class Run {
  cancelled = false;
  private timers = new Set<number>();
  wait(ms: number): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.cancelled) return reject(CANCELLED);
      const timer = window.setTimeout(() => {
        this.timers.delete(timer);
        if (this.cancelled) reject(CANCELLED);
        else resolve();
      }, ms);
      this.timers.add(timer);
    });
  }
  cancel() {
    this.cancelled = true;
    for (const timer of this.timers) window.clearTimeout(timer);
  }
}
const CANCELLED = Symbol('cancelled');
const SIZE_KEY = 'maru-buddy:size';
const ALIGN_KEY = 'maru-buddy:align';

/** A panel or notification stacked above the composer. */
interface Panel {
  id: number;
  kind: 'note' | 'tall' | 'narrow' | 'approval';
  text: string;
}

const PANEL_TEXT: Record<Exclude<Panel['kind'], 'approval'>, string> = {
  note: 'Build finished in 41 s.',
  tall: 'Three files changed. Review the diff before continuing, or let the agent carry on.',
  narrow: 'Synced',
};

export function Playground() {
  // The hour can be faked from the controls, to see morning and night without waiting for them.
  const hour = useRef<number | null>(null);
  const engine = useAvatarEngine({
    sleepAfterMs: 30_000,
    persistKey: 'maru-playground-life',
    wallClock: () => {
      const date = new Date();
      if (hour.current !== null) date.setHours(hour.current, 0, 0, 0);
      return date;
    },
  });
  const snapshot = useSyncExternalStore(engine.subscribe, engine.getSnapshot);
  const setHour = (next: number | null) => {
    hour.current = next;
    engine.send({ type: 'life', set: {} });
  };

  const [dark, setDark] = useState(true);
  const [calm, setCalm] = useState(false);
  const [still, setStill] = useState(false);
  const [hidden, setHidden] = useState(false);
  // The person's own choice of size, kept between visits.
  const [size, setSize] = useState(() => {
    const stored = Number(window.localStorage.getItem(SIZE_KEY));
    return stored >= 24 && stored <= 96 ? stored : AVATAR_SIZES.medium;
  });
  // Where along the composer it lives; changed by dragging or throwing it.
  const [align, setAlign] = useState(() => {
    const stored = window.localStorage.getItem(ALIGN_KEY);
    const value = stored === null ? NaN : Number(stored);
    return value >= 0 && value <= 1 ? value : 0.06;
  });
  const [panels, setPanels] = useState<Panel[]>([]);
  const [sleepAfter, setSleepAfter] = useState(30);
  const [heartbeat, setHeartbeat] = useState(true);
  const [custom, setCustom] = useState<Custom>(INITIAL);
  const [lines, setLines] = useState<Line[]>([]);
  const [draft, setDraft] = useState('');
  const [sideChat, setSideChat] = useState(false);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [running, setRunning] = useState(false);

  const run = useRef<Run | null>(null);
  const approve = useRef<(() => void) | null>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const approveButton = useRef<HTMLButtonElement>(null);
  const panelId = useRef(1);
  const nextId = useRef(1);
  const toolId = useRef(1);
  const openTools = useRef<string[]>([]);
  const openSubagents = useRef<string[]>([]);
  const heartbeatOn = useRef(heartbeat);
  heartbeatOn.current = heartbeat;

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);
  useEffect(() => engine.setOptions({ sleepAfterMs: sleepAfter * 1000 }), [engine, sleepAfter]);
  useEffect(() => window.localStorage.setItem(SIZE_KEY, String(size)), [size]);
  useEffect(() => window.localStorage.setItem(ALIGN_KEY, String(align)), [align]);

  const addPanel = (kind: Exclude<Panel['kind'], 'approval'>) =>
    setPanels((all) => [...all, { id: panelId.current++, kind, text: PANEL_TEXT[kind] }]);
  const removePanel = (id?: number) =>
    setPanels((all) => (id === undefined ? all.slice(0, -1) : all.filter((panel) => panel.id !== id)));
  useEffect(() => {
    transcript.current?.scrollTo({ top: transcript.current.scrollHeight });
  }, [lines]);

  // Signs of life while the agent works. Turn this off to see an honest stall.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const s = engine.getSnapshot().state;
      const busy = s === 'thinking' || s === 'working' || s === 'streaming';
      if (heartbeatOn.current && busy) engine.send({ type: 'activity' });
    }, 350);
    return () => window.clearInterval(timer);
  }, [engine]);

  const say = (who: Line['who'], text: string, failed = false) =>
    setLines((all) => [...all.slice(-40), { id: nextId.current++, who, text, failed }]);
  const send = (event: AvatarEvent) => engine.send(event);
  // A conversation with a pretend microphone and a pretend model, so talking can be tried with neither.
  const talk = useMemo(() => createConversation(engine, { listen: pretendToListen, answer: pretendToAnswer }), [engine]);
  useEffect(() => () => talk.dispose(), [talk]);

  const stop = () => {
    run.current?.cancel();
    run.current = null;
    approve.current = null;
    setRunning(false);
  };

  const reset = () => {
    stop();
    openTools.current = [];
    openSubagents.current = [];
    setLines([]);
    setPanels((all) => all.filter((panel) => panel.kind !== 'approval'));
    send({ type: 'reset' });
  };

  const runSession = async (prompt: string) => {
    stop();
    const r = new Run();
    run.current = r;
    setRunning(true);
    const tool = async (kind: ToolKind, label: string, ms: number, ok = true) => {
      const id = `t${toolId.current++}`;
      send({ type: 'tool_start', id, kind });
      await r.wait(ms);
      send({ type: 'tool_end', id, ok });
      say('tool', label, !ok);
    };
    const think = async (ms: number) => {
      send({ type: 'thinking_start' });
      await r.wait(ms);
      send({ type: 'thinking_end' });
    };
    try {
      say('user', prompt);
      send({ type: 'message_sent' });
      await r.wait(300);
      await think(2_400);
      await Promise.all([
        tool('read', 'Read src/session/store.ts', 1_300),
        tool('search', 'Search "retryPolicy"', 1_800),
      ]);
      await think(1_100);
      await tool('edit', 'Edit src/session/store.ts', 2_000);
      await tool('shell', 'Run npm test (2 failed)', 2_600, false);
      await think(1_500);
      await tool('edit', 'Edit src/session/retry.ts', 1_400);

      send({ type: 'subagent_start', id: 'sub-a' });
      send({ type: 'subagent_start', id: 'sub-b' });
      say('tool', 'Started 2 subagents to check call sites');
      await r.wait(2_200);

      // The approval arrives as a panel above the composer, like a real harness.
      setPanels((all) => [
        ...all,
        { id: panelId.current++, kind: 'approval', text: 'Allow the agent to run `npm run migrate`?' },
      ]);
      send({ type: 'needs_input', reason: 'approval' });
      await new Promise<void>((resolve, reject) => {
        approve.current = resolve;
        const poll = window.setInterval(() => {
          if (r.cancelled) {
            window.clearInterval(poll);
            reject(CANCELLED);
          } else if (approve.current === null) {
            window.clearInterval(poll);
          }
        }, 200);
      });
      send({ type: 'input_resolved' });
      setPanels((all) => all.filter((panel) => panel.kind !== 'approval'));

      await tool('shell', 'Run npm run migrate', 2_200);
      send({ type: 'subagent_end', id: 'sub-a' });
      await r.wait(700);
      send({ type: 'subagent_end', id: 'sub-b' });
      await tool('shell', 'Run npm test (all passed)', 2_000);

      send({ type: 'stream_start' });
      const reply = 'Done. The retry policy now backs off, and both failing tests pass.';
      const id = nextId.current++;
      for (let i = 1; i <= reply.length; i += 2) {
        setLines((all) => [
          ...all.filter((line) => line.id !== id),
          { id, who: 'agent', text: reply.slice(0, i + 1) },
        ]);
        send({ type: 'stream_delta' });
        await r.wait(55);
      }
      send({ type: 'stream_end' });
      send({ type: 'turn_done' });
    } catch (error) {
      if (error !== CANCELLED) throw error;
    } finally {
      if (run.current === r) {
        run.current = null;
        setRunning(false);
      }
    }
  };

  const submit = () => {
    const prompt = draft.trim() || 'Make the retry policy back off and fix the failing tests.';
    setDraft('');
    void runSession(prompt);
  };

  const startTool = (kind: ToolKind, prop?: string) => {
    const id = `m${toolId.current++}`;
    openTools.current.push(id);
    send({ type: 'tool_start', id, kind, prop });
  };
  const endTool = (ok: boolean) => {
    const id = openTools.current.shift();
    if (id) send({ type: 'tool_end', id, ok });
  };
  const blips = async () => {
    for (let i = 0; i < 6; i++) {
      const id = `b${toolId.current++}`;
      send({ type: 'tool_start', id, kind: 'read' });
      window.setTimeout(() => send({ type: 'tool_end', id }), 50);
      await new Promise((resolve) => window.setTimeout(resolve, 140));
    }
  };
  const startSubagent = () => {
    const id = `s${toolId.current++}`;
    openSubagents.current.push(id);
    send({ type: 'subagent_start', id });
  };
  const endSubagent = () => {
    const id = openSubagents.current.shift();
    if (id) send({ type: 'subagent_end', id });
  };

  const caretPoint = () => {
    const el = textarea.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const lastLine = el.value.slice(el.value.lastIndexOf('\n') + 1);
    return { x: rect.left + Math.min(rect.width - 24, 14 + lastLine.length * 7.4), y: rect.top + 22 };
  };

  // Stable between renders, so typing in the composer does not redraw the gallery.
  const pickWearable = useRef((name: WearableName) =>
    setCustom((c) => ({ ...c, look: { ...c.look, wearable: name } })),
  ).current;
  const avatarProps = useMemo(
    () => ({
      palette: custom.palette,
      colors: custom.colors,
      look: custom.look,
      personality: custom.personality,
      // Superpowers are a setting; the playground has them on so they can be tried.
      behavior: { ...custom.behavior, superpowers: true },
      customProps: WORK_PROPS,
      calm,
      reducedMotion: still ? true : ('auto' as const),
    }),
    [custom, calm, still],
  );

  return (
    <div className="page">
      <header className="masthead">
        <h1>Maru</h1>
        <p>
          Prototype. Click to poke, stroke to pet, drag and throw, double-click for a side chat,
          right-click for the menu. <a href="#settings">The settings panel</a> · <a href="#super">Superpowers</a> · <a href="#art">Art board: every drawing, large</a>
        </p>
      </header>

      <main className="stage">
        <section className="app" aria-label="Mock harness">
          <div className="transcript" ref={transcript}>
            {lines.length === 0 && (
              <p className="empty">Send a message to run a scripted session, or drive it by hand.</p>
            )}
            {lines.map((line) => (
              <div key={line.id} className={`line ${line.who}${line.failed ? ' failed' : ''}`}>
                {line.text}
              </div>
            ))}
          </div>

          {/* Whatever the harness shows above the composer. The avatar rides the top of it. */}
          <div className="stack" ref={stack}>
            {panels.map((panel) => (
              <div key={panel.id} className={`panel ${panel.kind}`}>
                <span>{panel.text}</span>
                {panel.kind === 'approval' ? (
                  <button
                    ref={approveButton}
                    className="primary"
                    onClick={() => {
                      approve.current?.();
                      approve.current = null;
                    }}
                  >
                    Approve
                  </button>
                ) : (
                  <button aria-label="Dismiss" onClick={() => removePanel(panel.id)}>
                    Dismiss
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="composer" ref={composer}>
            {!hidden && (
              <Maru
                engine={engine}
                size={size}
                {...avatarProps}
                perch={{ home: composer, stack, align, onAlignChange: setAlign }}
                attentionTarget={approveButton}
                getCaretPoint={caretPoint}
                onSideChat={() => setSideChat(true)}
                onOpenMenu={setMenu}
                conversation={talk}
                actions={[
                  // A choice of the host's own in the right-click menu.
                  { id: 'break', label: 'Take a break', onSelect: () => engine.send({ type: 'pastime' }) },
                ]}
              />
            )}
            {sideChat && (
              <div className="sidechat" role="dialog" aria-label="Side chat">
                <strong>Side chat</strong>
                <p>A quick question here would not interrupt the main run.</p>
                <button onClick={() => setSideChat(false)}>Close</button>
              </div>
            )}
            <textarea
              ref={textarea}
              value={draft}
              rows={2}
              placeholder="Ask for something…"
              onChange={(event) => {
                setDraft(event.target.value);
                send({ type: 'user_typing' });
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  submit();
                }
              }}
            />
            <div className="composer-bar">
              <span className="status" aria-live="polite">
                {describeSnapshot(snapshot)}
              </span>
              {hidden && <button onClick={() => setHidden(false)}>Show avatar</button>}
              {running ? (
                <button onClick={stop}>Stop</button>
              ) : (
                <button className="primary" onClick={submit}>
                  Send
                </button>
              )}
            </div>
          </div>
        </section>

        <aside className="controls" aria-label="Controls">
          <Group title="Turn">
            <button onClick={() => send({ type: 'message_sent' })}>Message sent</button>
            <button onClick={() => send({ type: 'thinking_start' })}>Thinking</button>
            <button onClick={() => send({ type: 'thinking_end' })}>Stop thinking</button>
            <button onClick={() => send({ type: 'stream_start' })}>Streaming</button>
            <button onClick={() => send({ type: 'stream_end' })}>Stop streaming</button>
            <button onClick={() => send({ type: 'turn_done' })}>Turn done</button>
            <button onClick={() => send({ type: 'turn_failed' })}>Turn failed</button>
            <button onClick={() => send({ type: 'celebrate' })}>Celebrate</button>
          </Group>
          <Group title="Tools (electrons)">
            {(['read', 'search', 'edit', 'shell', 'web'] as const).map((kind) => (
              <button key={kind} onClick={() => startTool(kind)}>
                + {kind}
              </button>
            ))}
            <button onClick={() => endTool(true)}>End oldest</button>
            <button onClick={() => endTool(false)}>Fail oldest</button>
            <button onClick={() => void blips()}>Six 50 ms calls</button>
          </Group>
          <Group title="Props for your tools">
            {Object.keys(WORK_PROPS).map((name) => (
              <button key={name} onClick={() => startTool('other', name)}>
                + {name}
              </button>
            ))}
            <button onClick={() => endTool(true)}>End oldest</button>
          </Group>
          <Group title="Subagents (satellites)">
            <button onClick={startSubagent}>+ subagent</button>
            <button onClick={endSubagent}>End oldest</button>
          </Group>
          <Group title="Needs you">
            <button onClick={() => send({ type: 'needs_input', reason: 'approval' })}>Needs approval</button>
            <button onClick={() => send({ type: 'needs_input', reason: 'question' })}>Asks a question</button>
            <button onClick={() => send({ type: 'input_resolved' })}>Resolved</button>
          </Group>
          <Group title="Says (a message over its head)">
            <button onClick={() => send({ type: 'say', text: 'Tests passed' })}>Tests passed</button>
            <button onClick={() => send({ type: 'say', text: '3 files changed, 2 tests failing' })}>A result</button>
            <button
              onClick={() =>
                send({ type: 'say', text: 'The build took four minutes and finished with twelve warnings, none of them new, so it is safe to carry on with the release.' })
              }
            >
              A long one
            </button>
            <button onClick={() => send({ type: 'say', text: 'Staying until hushed', ms: 60_000 })}>For a minute</button>
            <button onClick={() => send({ type: 'hush' })}>Hush</button>
          </Group>
          <Group title="Talks (a pretend microphone and model; also in its right-click menu)">
            <button onClick={() => talk.toggle()}>Talk, or stop</button>
            <button onClick={() => void talk.ask('How did the build go?')}>Ask a typed question</button>
            <button onClick={() => talk.cancel()}>Call it off</button>
          </Group>
          <Group title="Panels above the composer">
            <button onClick={() => addPanel('note')}>+ notification</button>
            <button onClick={() => addPanel('tall')}>+ tall panel</button>
            <button onClick={() => addPanel('narrow')}>+ narrow panel</button>
            <button onClick={() => removePanel()}>Remove newest</button>
          </Group>
          <Group title="Feelings, on demand">
            {EMOTIONS.map((emotion) => (
              <button key={emotion} onClick={() => send({ type: 'express', emotion })}>
                {emotion}
              </button>
            ))}
          </Group>
          <Group title="Its life: how the session has gone, and the hour">
            <button onClick={() => send({ type: 'life', set: { spirits: 0.9, stress: 0, fatigue: 0 } })}>Happy</button>
            <button onClick={() => send({ type: 'life', set: { spirits: -0.3, stress: 0.9, fatigue: 0.2 } })}>Stressed</button>
            <button onClick={() => send({ type: 'life', set: { spirits: 0, stress: 0.1, fatigue: 0.95 } })}>Worn out</button>
            <button onClick={() => send({ type: 'life', set: { spirits: -0.8, stress: 0.1, fatigue: 0.1 } })}>Glum</button>
            <button onClick={() => send({ type: 'life', set: { spirits: 0.1, stress: 0, fatigue: 0 } })}>Content</button>
            <button onClick={() => setHour(8)}>8 am</button>
            <button onClick={() => setHour(13)}>1 pm</button>
            <button onClick={() => setHour(19)}>7 pm</button>
            <button onClick={() => setHour(23)}>11 pm</button>
            <button onClick={() => setHour(null)}>Real time</button>
            <button onClick={() => send({ type: 'life', set: { greeted: null } })}>Forget today&apos;s hello</button>
            <span className="mood">mood: {snapshot.mood}</span>
          </Group>
          <Group title="Pastimes: every version of every story (they also play by themselves)">
            {PASTIMES.map((name) => (
              <span key={name} className="versions">
                <b>{name}</b>
                {PASTIME_VERSIONS[name].map((version) => (
                  <button key={version.name} onClick={() => send({ type: 'pastime', name, version: version.name })}>
                    {version.name}
                  </button>
                ))}
              </span>
            ))}
            <button onClick={() => send({ type: 'pastime' })}>Surprise me</button>
          </Group>
          <Group title="Power">
            <button onClick={() => send({ type: 'power_up' })}>Power up</button>
            <button onClick={() => send({ type: 'power_down' })}>Power down</button>
          </Group>
          <Group title="Superpowers: right-click or Alt+click it, or pick one">
            <button onClick={() => send({ type: 'superpower' })}>Surprise me</button>
            {SUPERPOWER_NAMES.map((name) => (
              <button key={name} title={name} onClick={() => send({ type: 'superpower', name })}>
                {superpowerTitle(name)}
              </button>
            ))}
          </Group>
          <Group title="System">
            <button
              onClick={() => {
                send({ type: 'compact_start' });
                window.setTimeout(() => send({ type: 'compact_end' }), 1_600);
              }}
            >
              Compact
            </button>
            <button onClick={() => send({ type: 'offline' })}>Offline</button>
            <button onClick={() => send({ type: 'online' })}>Online</button>
            <button onClick={() => send({ type: 'sleep' })}>Sleep now</button>
            <button onClick={reset}>Reset</button>
          </Group>
          <Group title="Playground">
            <Toggle label="Dark theme" value={dark} onChange={setDark} />
            <Toggle label="Agent heartbeat" value={heartbeat} onChange={setHeartbeat} />
            <Toggle label="Calm mode" value={calm} onChange={setCalm} />
            <Toggle label="Reduced motion" value={still} onChange={setStill} />
            <Toggle label="Hide avatar" value={hidden} onChange={setHidden} />
            <label className="field">
              Sleeps after
              <select value={sleepAfter} onChange={(event) => setSleepAfter(Number(event.target.value))}>
                <option value={8}>8 seconds</option>
                <option value={30}>30 seconds</option>
                <option value={90}>90 seconds</option>
              </select>
            </label>
          </Group>
        </aside>
      </main>

      <Customizer custom={custom} onChange={setCustom} size={size} onSize={setSize} />

      <section className="gallery" aria-label="Wardrobe">
        <h2>Wardrobe: click one to wear it</h2>
        <div className="grid">
          {WEARABLES.map((name) => (
            <Wearing
              key={name}
              name={name}
              active={(custom.look.wearable ?? 'none') === name}
              avatarProps={avatarProps}
              onPick={pickWearable}
            />
          ))}
        </div>
      </section>

      <section className="gallery" aria-label="Every state">
        <h2>Every state, held</h2>
        <div className="grid">
          {GALLERY.map((item) => (
            <Held key={item.name} item={item} avatarProps={avatarProps} />
          ))}
        </div>
      </section>

      {menu && (
        <>
          <div className="scrim" onClick={() => setMenu(null)} />
          <div className="menu" role="menu" style={{ left: menu.x, top: menu.y }}>
            <button
              role="menuitem"
              onClick={() => {
                setHidden(true);
                setMenu(null);
              }}
            >
              Hide avatar
            </button>
            <button
              role="menuitem"
              onClick={() => {
                setCalm(!calm);
                setMenu(null);
              }}
            >
              {calm ? 'Leave calm mode' : 'Calm mode'}
            </button>
            <div className="menu-label">Size</div>
            {SIZE_NAMES.map((name) => (
              <button
                key={name}
                role="menuitemradio"
                aria-checked={size === AVATAR_SIZES[name]}
                onClick={() => {
                  setSize(AVATAR_SIZES[name]);
                  setMenu(null);
                }}
              >
                {capitalize(name)} ({AVATAR_SIZES[name]}px)
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const SIZE_NAMES = Object.keys(AVATAR_SIZES) as (keyof typeof AVATAR_SIZES)[];
const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

// ── customizer ──────────────────────────────────────────────────────────────

const COLOR_FIELDS: { key: keyof AvatarColors; label: string; fallback: string }[] = [
  { key: 'body', label: 'Body', fallback: '#4f6ef7' },
  { key: 'eye', label: 'Eyes', fallback: '#ffffff' },
  { key: 'attention', label: 'Needs you', fallback: '#f5a524' },
  { key: 'error', label: 'Failed', fallback: '#e5484d' },
  { key: 'muted', label: 'Offline', fallback: '#7d828d' },
  { key: 'blush', label: 'Blush', fallback: '#ff86b0' },
  { key: 'spark', label: 'Sparkles', fallback: '#ffc83d' },
  { key: 'love', label: 'Hearts', fallback: '#ff5d8f' },
  { key: 'wear', label: 'Wearable', fallback: '#ff6b57' },
  { key: 'power', label: 'Power-up', fallback: '#25bfff' },
];

const LOOK_SLIDERS: { key: keyof AvatarLook; label: string; min: number; max: number; step: number }[] = [
  { key: 'eyeWidth', label: 'Eye width', min: 3, max: 10, step: 0.2 },
  { key: 'eyeHeight', label: 'Eye height', min: 6, max: 22, step: 0.5 },
  { key: 'eyeSpacing', label: 'Eye spacing', min: 5, max: 13, step: 0.2 },
  { key: 'eyeY', label: 'Eye height on body', min: -10, max: 6, step: 0.5 },
  { key: 'eyeLean', label: 'Eye lean', min: -25, max: 25, step: 1 },
  { key: 'eyeReach', label: 'Gaze travel', min: 0, max: 1.5, step: 0.05 },
  { key: 'propScale', label: 'Prop size', min: 0.5, max: 1.5, step: 0.05 },
  { key: 'shadeDepth', label: 'Shade depth', min: 0, max: 2, step: 0.05 },
  { key: 'morph', label: 'Shape morphing', min: 0, max: 1, step: 0.05 },
];

const LOOK_TOGGLES: { key: keyof AvatarLook; label: string }[] = [
  { key: 'highlight', label: 'Highlight' },
  { key: 'shadow', label: 'Shadow' },
  { key: 'blush', label: 'Blush' },
  { key: 'ripples', label: 'Ripples' },
  { key: 'rings', label: 'Rings' },
  { key: 'electrons', label: 'Electrons' },
  { key: 'trails', label: 'Trails' },
  { key: 'activityProps', label: 'Activity props' },
  { key: 'momentProps', label: 'Moment props' },
  { key: 'hands', label: 'Hands' },
  { key: 'feet', label: 'Feet' },
  { key: 'mouth', label: 'Mouth' },
];

const BEHAVIOR_SLIDERS: {
  key: 'attention' | 'motion' | 'bounce' | 'jelly' | 'snap' | 'fidgets' | 'blinkRate' | 'roam';
  label: string;
  max: number;
}[] = [
  { key: 'attention', label: 'Needs-you loudness', max: 1.5 },
  { key: 'snap', label: 'Snap (0 eased, 1 snappy)', max: 1 },
  { key: 'roam', label: 'Roaming', max: 3 },
  { key: 'motion', label: 'Motion', max: 1.5 },
  { key: 'bounce', label: 'Bounce', max: 1.5 },
  { key: 'jelly', label: 'Softness (0 rigid, 1.5 water balloon)', max: 1.5 },
  { key: 'fidgets', label: 'Fidgets', max: 3 },
  { key: 'blinkRate', label: 'Blinking', max: 3 },
];

const BEHAVIOR_TOGGLES: { key: 'boredom' | 'hover' | 'saccades' | 'powerUp'; label: string }[] = [
  { key: 'powerUp', label: 'Power-up form' },
  { key: 'boredom', label: 'Gets bored' },
  { key: 'hover', label: 'Perks up on hover' },
  { key: 'saccades', label: 'Darting gaze' },
];

const EMOTE_LABELS: Record<keyof AvatarEmotes, string> = {
  sleep: 'z z z',
  attention: '! and ?',
  celebrate: 'Sparkles',
  love: 'Hearts',
  dizzy: 'Dizzy stars',
  sweat: 'Sweat drop',
  music: 'Whistling',
  thinking: 'Thought bubble',
  manga: 'Manga marks',
  confetti: 'Confetti',
  idea: 'Idea bulb',
  sfx: 'Sound-effect lettering',
};

function Customizer({
  custom,
  onChange,
  size,
  onSize,
}: {
  custom: Custom;
  onChange: (update: (previous: Custom) => Custom) => void;
  size: number;
  onSize: (size: number) => void;
}) {
  // What is in effect, so every control shows a real value.
  const resolved = resolveConfig(custom.personality, { look: custom.look, behavior: custom.behavior });
  const palette: Partial<AvatarColors> = PALETTES[custom.palette];
  // Updates build on the latest state, so quick successive changes all land.
  const setLook = (patch: Partial<AvatarLook>) =>
    onChange((c) => ({ ...c, look: { ...c.look, ...patch } }));
  const setBehavior = (patch: DeepPartial<AvatarBehavior>) =>
    onChange((c) => ({ ...c, behavior: { ...c.behavior, ...patch } }));
  const [copied, setCopied] = useState(false);
  const code = snippet(custom, size);

  return (
    <section className="customizer" aria-label="Customize">
      <div className="customizer-head">
        <h2>Customize</h2>
        <button onClick={() => onChange(() => INITIAL)}>Reset to defaults</button>
      </div>
      <div className="customizer-grid">
        <Group title="Size and colour">
          <label className="field">
            Size {size}px
            <input
              type="range"
              min={24}
              max={96}
              step={2}
              value={size}
              onChange={(event) => onSize(Number(event.target.value))}
            />
          </label>
          <div className="swatches" role="radiogroup" aria-label="Palette">
            {(Object.keys(PALETTES) as PaletteName[]).map((name) => (
              <button
                key={name}
                role="radio"
                aria-checked={custom.palette === name}
                className="swatch"
                title={capitalize(name)}
                style={{ background: PALETTES[name].body }}
                onClick={() => onChange((c) => ({ ...c, palette: name, colors: {} }))}
              >
                <span className="sr-only">{capitalize(name)}</span>
              </button>
            ))}
          </div>
          {COLOR_FIELDS.map(({ key, label, fallback }) => (
            <label key={key} className="field">
              {label}
              <input
                type="color"
                value={toHex(custom.colors[key] ?? palette[key] ?? fallback)}
                onChange={(event) => {
                  const value = event.target.value;
                  onChange((c) => ({ ...c, colors: { ...c.colors, [key]: value } }));
                }}
              />
            </label>
          ))}
        </Group>

        <Group title="Look">
          <label className="field">
            Wearing
            <select
              value={resolved.look.wearable}
              onChange={(event) => setLook({ wearable: event.target.value as WearableName })}
            >
              {WEARABLES.map((name) => (
                <option key={name} value={name}>
                  {capitalize(name)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Trailing
            <select
              value={resolved.look.trailing}
              onChange={(event) => setLook({ trailing: event.target.value as TrailingName })}
            >
              {TRAILING.map((name) => (
                <option key={name} value={name}>
                  {capitalize(name)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Eyes
            <select
              value={resolved.look.eyeStyle}
              onChange={(event) => setLook({ eyeStyle: event.target.value as AvatarLook['eyeStyle'] })}
            >
              <option value="anime">Anime (dark, glossy)</option>
              <option value="glow">Glow (solid light)</option>
            </select>
          </label>
          <label className="field">
            Shading
            <select
              value={resolved.look.shading}
              onChange={(event) => setLook({ shading: event.target.value as AvatarLook['shading'] })}
            >
              <option value="cel">Flat two-tone (cel)</option>
              <option value="flat">Flat, one colour</option>
              <option value="soft">Soft gradient</option>
            </select>
          </label>
          {LOOK_SLIDERS.map(({ key, label, min, max, step }) => (
            <Slider
              key={key}
              label={label}
              value={resolved.look[key] as number}
              min={min}
              max={max}
              step={step}
              onChange={(value) => setLook({ [key]: value })}
            />
          ))}
          {LOOK_TOGGLES.map(({ key, label }) => (
            <Toggle
              key={key}
              label={label}
              value={resolved.look[key] as boolean}
              onChange={(value) => setLook({ [key]: value })}
            />
          ))}
        </Group>

        <Group title="Behaviour">
          <label className="field">
            Personality
            <select
              value={custom.personality}
              onChange={(event) => {
                const personality = event.target.value as PersonalityName;
                onChange((c) => ({ ...c, personality, behavior: {} }));
              }}
            >
              {(Object.keys(PERSONALITIES) as PersonalityName[]).map((name) => (
                <option key={name} value={name}>
                  {capitalize(name)}
                </option>
              ))}
            </select>
          </label>
          {BEHAVIOR_SLIDERS.map(({ key, label, max }) => (
            <Slider
              key={key}
              label={label}
              value={resolved.behavior[key]}
              min={0}
              max={max}
              step={0.05}
              onChange={(value) => setBehavior({ [key]: value })}
            />
          ))}
          {BEHAVIOR_TOGGLES.map(({ key, label }) => (
            <Toggle
              key={key}
              label={label}
              value={resolved.behavior[key]}
              onChange={(value) => setBehavior({ [key]: value })}
            />
          ))}
          <div className="subhead">Emotes</div>
          {(Object.keys(EMOTE_LABELS) as (keyof AvatarEmotes)[]).map((key) => (
            <Toggle
              key={key}
              label={EMOTE_LABELS[key]}
              value={resolved.behavior.emotes[key]}
              onChange={(value) =>
                onChange((c) => ({
                  ...c,
                  behavior: { ...c.behavior, emotes: { ...c.behavior.emotes, [key]: value } },
                }))
              }
            />
          ))}
        </Group>

        <Group title="Your props">
          <pre className="code">{code}</pre>
          <button
            onClick={() => {
              void navigator.clipboard?.writeText(code).then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1_500);
              });
            }}
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        </Group>
      </div>
    </section>
  );
}

/** The JSX that reproduces the current customisation: only what differs from default. */
function snippet(custom: Custom, size: number): string {
  const lines = ['<Maru', '  engine={avatar}'];
  if (size !== AVATAR_SIZES.medium) lines.push(`  size={${size}}`);
  if (custom.palette !== 'classic') lines.push(`  palette="${custom.palette}"`);
  if (Object.keys(custom.colors).length > 0) lines.push(`  colors={${literal(custom.colors)}}`);
  if (custom.personality !== 'balanced') lines.push(`  personality="${custom.personality}"`);
  const look = changed(custom.look, DEFAULT_CONFIG.look);
  if (Object.keys(look).length > 0) lines.push(`  look={${literal(look)}}`);
  const preset = resolveConfig(custom.personality).behavior;
  const { emotes, pastimeKinds, ...rest } = custom.behavior;
  const behavior: Record<string, unknown> = changed(rest, preset);
  const emoteChanges = changed(emotes ?? {}, preset.emotes);
  if (Object.keys(emoteChanges).length > 0) behavior.emotes = emoteChanges;
  const pastimeChanges = changed(pastimeKinds ?? {}, preset.pastimeKinds);
  if (Object.keys(pastimeChanges).length > 0) behavior.pastimeKinds = pastimeChanges;
  if (Object.keys(behavior).length > 0) lines.push(`  behavior={${literal(behavior)}}`);
  lines.push('/>');
  return lines.join('\n');
}

function changed<T extends object>(value: Partial<T>, base: T): Partial<T> {
  const out: Partial<T> = {};
  for (const key of Object.keys(value) as (keyof T)[]) {
    if (value[key] !== undefined && value[key] !== base[key]) out[key] = value[key];
  }
  return out;
}

function literal(value: unknown): string {
  return JSON.stringify(value)
    .replace(/"([A-Za-z_]\w*)":/g, '$1: ')
    .replace(/"/g, "'")
    .replace(/,/g, ', ')
    .replace(/^\{/, '{ ')
    .replace(/\}$/, ' }');
}

/** Colour inputs only take #rrggbb. */
function toHex(color: string): string {
  if (/^#[0-9a-f]{6}$/i.test(color)) return color;
  if (/^#[0-9a-f]{3}$/i.test(color)) {
    return '#' + [...color.slice(1)].map((c) => c + c).join('');
  }
  return '#000000';
}

// ── gallery ─────────────────────────────────────────────────────────────────

interface GalleryItem {
  name: string;
  note: string;
  setup: AvatarEvent[];
  /** Re-sent every second to hold a state that would otherwise lapse. */
  keep?: AvatarEvent;
  /** Replayed on click, for one-shot reactions. */
  replay?: AvatarEvent;
}

const GALLERY: GalleryItem[] = [
  { name: 'Idle', note: 'Breathes, blinks, looks around', setup: [] },
  { name: 'Watching', note: 'You are typing', setup: [], keep: { type: 'user_typing' } },
  { name: 'Thinking', note: 'Thought bubble, hand on chin', setup: [{ type: 'thinking_start' }], keep: { type: 'activity' } },
  { name: 'Streaming', note: 'Talks as the text arrives', setup: [{ type: 'stream_start' }], keep: { type: 'stream_delta' } },
  { name: 'Read', note: 'A big book, pages turning', setup: [{ type: 'tool_start', id: 'a', kind: 'read' }], keep: { type: 'activity' } },
  { name: 'Search', note: 'One huge eye through the lens', setup: [{ type: 'tool_start', id: 'a', kind: 'search' }], keep: { type: 'activity' } },
  { name: 'Edit', note: 'Scribbling furiously', setup: [{ type: 'tool_start', id: 'a', kind: 'edit' }], keep: { type: 'activity' } },
  { name: 'Shell', note: 'Ratcheting a wrench', setup: [{ type: 'tool_start', id: 'a', kind: 'shell' }], keep: { type: 'activity' } },
  {
    name: 'Three tools',
    note: 'Parallel calls, with trails',
    setup: [
      { type: 'tool_start', id: 'a', kind: 'read' },
      { type: 'tool_start', id: 'b', kind: 'read' },
      { type: 'tool_start', id: 'c', kind: 'read' },
    ],
    keep: { type: 'activity' },
  },
  {
    name: 'Subagents',
    note: 'Outer satellites',
    setup: [{ type: 'message_sent' }, { type: 'subagent_start', id: 'a' }, { type: 'subagent_start', id: 'b' }],
    keep: { type: 'activity' },
  },
  { name: 'Web', note: 'Globe, paper plane', setup: [{ type: 'tool_start', id: 'a', kind: 'web' }], keep: { type: 'activity' } },
  { name: 'Stalled', note: 'No events arriving', setup: [{ type: 'tool_start', id: 'a', kind: 'shell' }] },
  { name: 'Compacting', note: 'Squeezes, sweeps', setup: [{ type: 'compact_start' }] },
  { name: 'Needs approval', note: 'Waves after 20 s', setup: [{ type: 'needs_input', reason: 'approval' }] },
  { name: 'Has a question', note: 'Head tilted', setup: [{ type: 'needs_input', reason: 'question' }] },
  { name: 'Offline', note: 'Or rate limited', setup: [{ type: 'offline' }] },
  { name: 'Asleep', note: 'z z z, nose bubble, nightcap', setup: [{ type: 'sleep' }] },
  {
    name: 'Powered up',
    note: 'Click to power up again',
    replay: { type: 'power_up' },
    setup: [{ type: 'power_up' }, { type: 'thinking_start' }],
    keep: { type: 'activity' },
  },
  { name: 'Done', note: 'Click to replay', setup: [], replay: { type: 'turn_done' } },
  { name: 'Failed', note: 'Click to replay', setup: [], replay: { type: 'turn_failed' } },
  { name: 'Celebrate', note: 'Click to replay', setup: [], replay: { type: 'celebrate' } },
  { name: 'Petted', note: 'Click to replay', setup: [], replay: { type: 'pet' } },
  { name: 'Dizzy', note: 'Click to replay', setup: [], replay: { type: 'flick' } },
  { name: 'Tool failed', note: 'Click to replay', setup: [], replay: { type: 'tool_end', id: 'x', ok: false } },
  ...EMOTIONS.map(
    (emotion): GalleryItem => ({
      name: `Feeling: ${emotion}`,
      note: 'Click to replay',
      setup: [],
      replay: { type: 'express', emotion },
    }),
  ),
  ...Object.keys(WORK_PROPS).map(
    (name): GalleryItem => ({
      name: `Tool prop: ${name}`,
      note: 'One of your tools is running',
      setup: [{ type: 'tool_start', id: 'a', kind: 'other', prop: name }],
      keep: { type: 'activity' },
    }),
  ),
  ...PASTIMES.map(
    (name): GalleryItem => ({
      name: `Pastime: ${name}`,
      note: 'Click to replay',
      setup: [],
      replay: { type: 'pastime', name },
    }),
  ),
];

/** Today as the engine writes it, so the gallery's many avatars do not all say hello at once. */
function today(): string {
  const date = new Date();
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const Held = memo(function Held({
  item,
  avatarProps,
}: {
  item: GalleryItem;
  avatarProps: Omit<React.ComponentProps<typeof Maru>, 'engine'>;
}) {
  const engine = useAvatarEngine({ sleepAfterMs: 3_600_000, life: { greeted: today() } });
  useEffect(() => {
    engine.send({ type: 'reset' });
    for (const event of item.setup) engine.send(event);
    play(engine, item);
    if (!item.keep) return;
    const keep = item.keep;
    const timer = window.setInterval(() => engine.send(keep), 1_000);
    return () => window.clearInterval(timer);
  }, [engine, item]);

  const replay = item.replay;
  return (
    <figure
      className={replay ? 'cell replay' : 'cell'}
      onClick={replay ? () => play(engine, item) : undefined}
    >
      <div className="cell-stage">
        <Maru engine={engine} size={76} trackCursor={false} announce={false} label={item.name} {...avatarProps} />
      </div>
      <figcaption>
        <strong>{item.name}</strong>
        <span>{item.note}</span>
      </figcaption>
    </figure>
  );
});

/** One wearable on an idle avatar. */
const Wearing = memo(function Wearing({
  name,
  active,
  avatarProps,
  onPick,
}: {
  name: WearableName;
  active: boolean;
  avatarProps: Omit<React.ComponentProps<typeof Maru>, 'engine'>;
  onPick: (name: WearableName) => void;
}) {
  const engine = useAvatarEngine({ sleepAfterMs: 3_600_000, life: { greeted: today() } });
  return (
    <figure className={active ? 'cell replay active' : 'cell replay'} onClick={() => onPick(name)}>
      <div className="cell-stage">
        <Maru
          engine={engine}
          size={76}
          trackCursor={false}
          announce={false}
          label={name}
          {...avatarProps}
          look={{ ...avatarProps.look, wearable: name }}
        />
      </div>
      <figcaption>
        <strong>{capitalize(name)}</strong>
      </figcaption>
    </figure>
  );
});

function play(engine: AvatarEngine, item: GalleryItem) {
  const replay = item.replay;
  if (!replay) return;
  // A failed tool needs a tool to fail.
  if (replay.type === 'tool_end') engine.send({ type: 'tool_start', id: replay.id, kind: 'shell' });
  // To watch the transformation again it has to power down first.
  if (replay.type === 'power_up') engine.send({ type: 'power_down' });
  engine.send(replay);
}

// ── small parts ─────────────────────────────────────────────────────────────

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="group">
      <legend>{title}</legend>
      <div className="group-body">{children}</div>
    </fieldset>
  );
}

function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={value} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="field">
      <span>
        {label} <output>{Math.round(value * 100) / 100}</output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

// ── a pretend microphone and model, for trying a conversation ───────────────

const PRETEND_WORDS = 'How did the build go and are the tests green'.split(' ');
const PRETEND_REPLY =
  'The build passed on the main branch in four minutes. All three hundred and twelve tests are green, and there are two new warnings, neither of them in your change.';

/** Hears a made-up sentence, a word every third of a second, with a voice that rises and falls; stops when asked to. */
function pretendToListen({ signal, finish, heard, level }: { signal: AbortSignal; finish: AbortSignal; heard(text: string): void; level(level: number): void }): Promise<string> {
  return new Promise((resolve) => {
    let said = '';
    let word = 0;
    let ticks = 0;
    const timer = window.setInterval(() => {
      ticks++;
      // Loud on a word, quieter between them.
      level(0.35 + 0.45 * Math.abs(Math.sin(ticks * 0.9)) + (ticks % 7 === 0 ? 0.15 : 0));
      if (ticks % 7 === 0 && word < PRETEND_WORDS.length) {
        said = PRETEND_WORDS.slice(0, ++word).join(' ');
        heard(said);
      }
      if (word >= PRETEND_WORDS.length && ticks % 7 === 6) done();
    }, 50);
    const done = (): void => {
      window.clearInterval(timer);
      resolve(said);
    };
    finish.addEventListener('abort', done, { once: true });
    signal.addEventListener('abort', done, { once: true });
  });
}

/** Thinks for a moment, then gives a made-up answer a few characters at a time. */
function pretendToAnswer(_question: string, { signal, add }: { signal: AbortSignal; add(delta: string): void }): Promise<void> {
  return new Promise((resolve) => {
    let at = 0;
    const begin = window.setTimeout(() => {
      const timer = window.setInterval(() => {
        if (signal.aborted || at >= PRETEND_REPLY.length) {
          window.clearInterval(timer);
          resolve();
          return;
        }
        // In small uneven pieces, the way a model sends them.
        const piece = 2 + ((at * 7) % 5);
        add(PRETEND_REPLY.slice(at, at + piece));
        at += piece;
      }, 70);
    }, 900);
    signal.addEventListener('abort', () => window.clearTimeout(begin), { once: true });
  });
}
