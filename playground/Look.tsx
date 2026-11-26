import { useEffect, useRef, useState } from 'react';
import {
  AvatarEngine,
  EMOTIONS,
  Maru,
  MaruSprite,
  PASTIMES,
  PASTIME_MS,
  PASTIME_VERSIONS,
  SPRITES,
  NOTHING_WORN,
  OUTFIT_NAMES,
  SUPERPOWERS,
  WEARABLES,
  outfitNamed,
  slotOf,
  type AvatarEvent,
  type Emotion,
  type MaruProps,
  type OutfitName,
  type PaletteName,
  type PastimeMood,
  TRAILING,
  type PastimeName,
  type SpriteKind,
  type TrailingName,
  type WearableName,
} from '../src';
import { WORK_PROPS } from '../examples/props';

/**
 * A page for looking at one thing, frozen, so a drawing or a moment of an
 * animation can be judged from a screenshot. `tools/look.mjs` photographs it.
 *
 *   #look?sprites=mug,cookie              drawings, large
 *   #look?sprites=beanie&onbody=1         drawings on the body
 *   #look?wear=beanie,cap&state=idle      the whole avatar wearing each
 *   #look?outfit=wizard,chef              the whole avatar in each ready-made outfit (outfit=all for every one)
 *   #look?item=robe,pendant,staff         the whole avatar wearing each thing alone, in the slot it belongs to
 *   #look?trail=scarf,cape&state=idle     the whole avatar with each kind of cloth
 *                                         (scarf, cape, tail, ribbon), in the state given
 *   #look?pastime=game&version=win&feeling=proud&at=0.1,0.4,0.7,0.95,1.08
 *                                         moments of a pastime; `at` is the fraction
 *                                         of its length, and past 1 is the feeling after it
 *   #look?feeling=cry&at=150,500,900,1400 moments of a feeling, in ms after it starts
 *   #look?event=turn_done&at=200,600,1200 moments after any event with no fields
 *   #look?talk=listening&at=300,600,900   listening to a voice: attentive, with sound arcs at each side
 *                                         that pulse with the voice; `at` is ms after it starts listening
 *   #look?talk=thinking&at=300,900        working out an answer: eyes up and to one side
 *   #look?talk=speaking&at=200,500,800,3000
 *                                         speaking an answer as it arrives (the mouth follows the words),
 *                                         then whole: a small smile; `at` is ms after it starts speaking
 *   #look?superpower=goldenTransformation&at=0.1,0.3,0.5,0.7,0.9
 *                                         moments of a superpower; `at` is the fraction of its length
 *
 * Extras: size=140, palette=mint, theme=light, mood=grumpy, wearing=cap, dress=wizard (an outfit), eyes=glow,
 * hour=23 (the time its clock says), hold=1 (hold a feeling for four seconds), stage=80 (the size superpowers are framed for; 0 frames them exactly as written).
 */
export function Look({ query }: { query: string }) {
  const params = new URLSearchParams(query);
  const list = (key: string): string[] => (params.get(key) ?? '').split(',').map((entry) => entry.trim()).filter(Boolean);
  const size = Number(params.get('size')) || 140;
  // The hour its own clock says: 14 unless asked, 23 for night.
  const hour = params.has('hour') ? Number(params.get('hour')) || 0 : 14;
  const theme = params.get('theme') === 'light' ? 'light' : 'dark';
  const look: Partial<MaruProps> = {
    palette: (params.get('palette') as PaletteName | null) ?? undefined,
    look: {
      wearable: (params.get('wearing') as WearableName | null) ?? 'none',
      outfit: outfitNamed(params.get('dress')) ? (params.get('dress') as OutfitName) : 'none',
      eyeStyle: params.get('eyes') === 'glow' ? 'glow' : 'anime',
    },
    // stage=<px>: the size superpowers are framed for (behavior.superpowerStage).
    behavior: { superpowers: true, ...(params.has('stage') ? { superpowerStage: Number(params.get('stage')) || 0 } : {}) },
  };
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const problems: string[] = [];
  const cells: { label: string; setup: (engine: AvatarEngine) => void; at: number; look: Partial<MaruProps>; tall?: boolean; script?: TalkStep[] }[] = [];

  const sprites = list('sprites');
  for (const kind of sprites) if (!(kind in SPRITES)) problems.push(`no sprite called "${kind}"`);

  const pastime = params.get('pastime') as PastimeName | null;
  if (pastime) {
    if (!PASTIMES.includes(pastime)) problems.push(`no pastime called "${pastime}"`);
    else {
      const version = params.get('version') ?? PASTIME_VERSIONS[pastime][0]?.name ?? '';
      if (!PASTIME_VERSIONS[pastime].some((entry) => entry.name === version)) {
        problems.push(`"${pastime}" has no version "${version}": it has ${PASTIME_VERSIONS[pastime].map((entry) => entry.name).join(', ')}`);
      }
      const feeling = (params.get('feeling') ?? 'none') as Emotion | 'none';
      if (feeling !== 'none' && !EMOTIONS.includes(feeling)) problems.push(`no feeling called "${feeling}"`);
      const mood = (params.get('mood') ?? 'easy') as PastimeMood;
      const moments = list('at').map(Number);
      for (const q of moments.length > 0 ? moments : [0.1, 0.3, 0.5, 0.7, 0.9, 1.08]) {
        cells.push({
          label: `${pastime} / ${version}${feeling === 'none' ? '' : ` / ${feeling}`} @ ${q}`,
          setup: (engine) => engine.send({ type: 'pastime', name: pastime, version, mood, feeling }),
          at: q * PASTIME_MS[pastime],
          look,
        });
      }
    }
  }

  const feeling = pastime ? null : (params.get('feeling') as Emotion | null);
  if (feeling) {
    if (!EMOTIONS.includes(feeling)) problems.push(`no feeling called "${feeling}"`);
    else {
      const moments = list('at').map(Number);
      for (const ms of moments.length > 0 ? moments : [150, 500, 900, 1_400]) {
        cells.push({ label: `${feeling} @ ${ms} ms`, setup: (engine) => engine.send(params.get('hold') === '1' ? { type: 'express', emotion: feeling, ms: 4_000 } : { type: 'express', emotion: feeling }), at: ms, look });
      }
    }
  }

  const talk = params.get('talk');
  if (talk) {
    if (talk !== 'listening' && talk !== 'thinking' && talk !== 'speaking') problems.push(`no talk called "${talk}": there are listening, thinking, speaking`);
    else {
      const moments = list('at').map(Number);
      const defaults = talk === 'listening' ? [300, 600, 900] : talk === 'thinking' ? [300, 900] : [200, 500, 800, 3_000];
      for (const ms of moments.length > 0 ? moments : defaults) {
        cells.push({ label: `${talk} @ ${ms} ms`, setup: () => undefined, script: talkScript(talk), at: ms, look });
      }
    }
  }

  const superpower = params.get('superpower');
  if (superpower) {
    const def = SUPERPOWERS[superpower];
    if (!def) problems.push(`no superpower called "${superpower}": there are ${Object.keys(SUPERPOWERS).join(', ')}`);
    else {
      const moments = list('at').map(Number);
      for (const q of moments.length > 0 ? moments : [0.08, 0.22, 0.36, 0.5, 0.66, 0.82, 0.95]) {
        // Tall, with the avatar low: a superpower's picture grows upward from the ground it stands on.
        cells.push({ label: `${superpower} @ ${q}`, setup: (engine) => engine.send({ type: 'superpower', name: superpower }), at: q * def.ms, look, tall: true });
      }
    }
  }

  const event = params.get('event');
  if (event) {
    const moments = list('at').map(Number);
    for (const ms of moments.length > 0 ? moments : [200, 600, 1_200]) {
      cells.push({ label: `${event} @ ${ms} ms`, setup: (engine) => engine.send({ type: event } as AvatarEvent), at: ms, look });
    }
  }

  const state = params.get('state') ?? 'idle';
  const setupState = (engine: AvatarEngine) => {
    if (state === 'thinking') engine.send({ type: 'thinking_start' });
    if (state === 'working') engine.send({ type: 'tool_start', id: 'look', kind: 'shell' });
    if (state === 'sleeping') engine.send({ type: 'sleep' });
  };
  for (const wearable of list('wear')) {
    if (!(WEARABLES as readonly string[]).includes(wearable)) {
      problems.push(`no wearable called "${wearable}"`);
      continue;
    }
    cells.push({
      label: `${wearable}, ${state}`,
      setup: setupState,
      at: Number(list('at')[0]) || 1_500,
      look: { ...look, look: { ...look.look, wearable: wearable as WearableName } },
    });
  }
  // outfit=: every slot at once.
  const outfits = list('outfit');
  for (const name of outfits.includes('all') ? OUTFIT_NAMES : outfits) {
    if (!outfitNamed(name)) {
      problems.push(`no outfit called "${name}": there are ${OUTFIT_NAMES.join(', ')}`);
      continue;
    }
    cells.push({
      label: `outfit ${name}, ${state}`,
      setup: setupState,
      at: Number(list('at')[0]) || 1_500,
      look: { ...look, look: { ...look.look, outfit: name as OutfitName } },
    });
  }
  // item=: one thing from the wardrobe, worn alone in its own slot.
  for (const name of list('item')) {
    const slot = slotOf(name);
    if (!slot) {
      problems.push(`nothing in the wardrobe is called "${name}"`);
      continue;
    }
    cells.push({
      label: `${slot}: ${name}, ${state}`,
      setup: setupState,
      at: Number(list('at')[0]) || 1_500,
      look: { ...look, look: { ...look.look, wear: { ...NOTHING_WORN, [slot]: name } } },
    });
  }
  // trail=: the cloth the avatar wears, shown in the same states as wear=.
  for (const trailing of list('trail')) {
    if (trailing === 'none' || !(TRAILING as readonly string[]).includes(trailing)) {
      problems.push(`no trail called "${trailing}": there are ${TRAILING.filter((name) => name !== 'none').join(', ')}`);
      continue;
    }
    cells.push({
      label: `trail ${trailing}, ${state}`,
      setup: setupState,
      at: Number(list('at')[0]) || 1_500,
      look: { ...look, look: { ...look.look, trailing: trailing as TrailingName } },
    });
  }

  return (
    <div className="page look-page">
      {problems.map((problem) => (
        <p key={problem} className="look-problem">
          {problem}
        </p>
      ))}
      {sprites.length > 0 && (
        <div className="art-grid">
          {sprites
            .filter((kind) => kind in SPRITES)
            .map((kind) => (
              <figure key={kind} className="art-cell">
                <MaruSprite kind={kind as SpriteKind} size={Math.max(size, 150)} onBody={params.get('onbody') === '1'} palette={look.palette} />
                <figcaption>{kind}</figcaption>
              </figure>
            ))}
        </div>
      )}
      {cells.length > 0 && (
        <div className="look-strip">
          {cells.map((cell, index) => (
            <Moment key={`${index}:${cell.label}`} {...cell} size={size} hour={hour} />
          ))}
        </div>
      )}
    </div>
  );
}

// A headless browser fast-forwards timers but hands out few animation frames,
// so on this page frames come from a timer: every avatar is stepped in time
// with its own clock, and a screenshot lands on the moment asked for.
if (typeof window !== 'undefined' && window.location.hash.startsWith('#look?')) {
  window.requestAnimationFrame = (callback) => window.setTimeout(() => callback(performance.now()), 16);
  window.cancelAnimationFrame = (handle) => window.clearTimeout(handle);
}

/** Idle this long first, so whatever is asked for starts from rest. */
const WARM_MS = 3_000;
/** How far its clock moves each frame: just inside the animator's longest step, so springs keep up. */
const STEP_MS = 48;

/** One event of a scripted exchange, due `at` milliseconds after it starts. */
interface TalkStep {
  at: number;
  event: AvatarEvent;
}

/** A sentence for the voice to be heard saying, and the answer it gets. */
const HEARD = 'what is the build status on the main branch';
const ANSWER = 'Yes, the build passed on the main branch, and all three hundred and twelve tests are green now, so it is safe to merge.';

/**
 * The events of a small exchange, timed from its start, for the moments `talk=`
 * photographs. Listening: the voice for four seconds, a level every 50 ms and the
 * words heard so far. Thinking: the answer has begun. Speaking: the answer grows
 * three characters every 60 ms, and is whole at 2.5 s.
 */
function talkScript(phase: 'listening' | 'thinking' | 'speaking'): TalkStep[] {
  const steps: TalkStep[] = [{ at: 0, event: phase === 'listening' ? { type: 'listen_start' } : { type: 'answer_start' } }];
  if (phase === 'listening') {
    for (let at = 0; at <= 4_000; at += 50) {
      // The voice rises and falls around 0.7, a little differently every 50 ms.
      const level = 0.7 + 0.18 * Math.sin(at / 97) + 0.1 * Math.sin(at / 31 + 1);
      steps.push({ at, event: { type: 'listen_level', level: Math.min(1, Math.max(0, level)) } });
    }
    for (let at = 120; at <= 4_000; at += 120) steps.push({ at, event: { type: 'heard', text: HEARD.slice(0, Math.floor(at / 60)) } });
  } else if (phase === 'speaking') {
    for (let at = 0; at <= 2_400; at += 60) steps.push({ at, event: { type: 'answer', text: ANSWER.slice(0, 3 * (at / 60 + 1)) } });
    steps.push({ at: 2_500, event: { type: 'answer_end', text: ANSWER } });
  }
  return steps.sort((a, b) => a.at - b.at);
}

/** One avatar on a clock of its own, run forward to a moment and stopped there. A scripted one counts from the start of its script. */
function Moment({ label, setup, script, at, look, size, hour, tall }: { label: string; setup: (engine: AvatarEngine) => void; script?: TalkStep[]; at: number; look: Partial<MaruProps>; size: number; hour: number; tall?: boolean }) {
  const clock = useRef(0);
  const [engine] = useState(
    () => new AvatarEngine({ now: () => clock.current, wallClock: () => new Date(2026, 0, 15, hour, 0), life: { greeted: '2026-01-15' }, sleepAfterMs: 36_000_000 }),
  );
  const [reached, setReached] = useState(false);
  useEffect(() => {
    let frame = 0;
    let begun = false;
    let origin = WARM_MS;
    let next = 0;
    const loop = () => {
      if (clock.current < WARM_MS) clock.current += STEP_MS;
      else {
        if (!begun) {
          begun = true;
          setup(engine);
          if (script) origin = clock.current;
        }
        // The steps due by now, in order, sent at the moment they fall due.
        if (script) {
          for (; next < script.length && (script[next] as TalkStep).at <= clock.current - origin; next++) engine.send((script[next] as TalkStep).event);
        }
        clock.current = Math.min(origin + at, clock.current + STEP_MS);
        if (clock.current >= origin + at) setReached(true);
      }
      // Whatever is running should not go quiet while we get there.
      const state = engine.getSnapshot().state;
      if (begun && state !== 'idle' && state !== 'sleeping') engine.send({ type: 'activity' });
      frame = window.setTimeout(loop, 16);
    };
    frame = window.setTimeout(loop, 16);
    return () => window.clearTimeout(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <figure className="look-cell" data-reached={reached || undefined}>
      <div className="look-stage" style={tall ? { width: size * 2, height: size * 3.6, paddingTop: size * 2.2 } : { width: size * 2, height: size * 2.1 }}>
        <Maru engine={engine} size={size} trackCursor={false} interactive={false} announce={false} customProps={WORK_PROPS} {...look} />
      </div>
      <figcaption>{label}</figcaption>
    </figure>
  );
}
