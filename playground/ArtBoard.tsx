import { WORK_PROPS } from '../examples/props';
import { MaruSprite, SPRITES, WEARABLES, type PropDef, type SpriteKind } from '../src';

const WORN = new Set<string>([...WEARABLES, 'partyHat', 'nightcap', 'bandage']);
/** Drawn about the eyes rather than the body. */
const ON_FACE = new Set<string>(['glasses', 'halfGlasses']);

/** Every drawing, large, so the art can be judged on its own. */
export function ArtBoard() {
  const kinds = (Object.keys(SPRITES) as SpriteKind[]).filter((kind) => SPRITES[kind].length > 0);
  return (
    <div className="page">
      <header className="masthead">
        <h1>Art board</h1>
        <p>
          Every sprite at large size. <a href="#">Back to the playground</a>
        </p>
      </header>
      <div className="art-grid">
        {(Object.entries(WORK_PROPS) as [string, PropDef][]).flatMap(([name, prop]) =>
          [prop.shapes, ...(prop.frames ?? [])].map((shapes, index) => (
            <figure key={`${name}-${index}`} className="art-cell">
              <MaruSprite prop={{ ...prop, shapes }} size={150} />
              <figcaption>{index === 0 ? `tool prop: ${name}` : `tool prop: ${name}, frame ${index + 1}`}</figcaption>
            </figure>
          )),
        )}
        {kinds.map((kind) => (
          <figure key={kind} className="art-cell">
            <MaruSprite kind={kind} size={150} onBody={WORN.has(kind) && !ON_FACE.has(kind)} />
            <figcaption>{kind}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
