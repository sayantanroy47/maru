/**
 * Where the avatar goes: next to the composer, with the bridge connected and
 * the user's settings applied. Type-checked but not part of the package; copy
 * what you need.
 */
import { useEffect, useRef } from 'react';
import { Maru, settingsToEngineOptions, settingsToProps, useAvatarEngine, type AvatarSettings } from '../src';
import { connectAvatar, type Harness } from './bridge';
import { WORK_PROPS } from './props';

export function Composer({
  harness,
  settings,
  maxEffort,
  onSettings,
  onSideChat,
}: {
  harness: Harness;
  /** The user's choices: what `<MaruSettings>` edits. Read stored ones through `sanitizeSettings`. */
  settings: AvatarSettings;
  /** Your max-effort mode. The avatar powers up while it is on. */
  maxEffort: boolean;
  onSettings: (next: AvatarSettings) => void;
  onSideChat: () => void;
}) {
  // One engine for as long as this composer lives, with its inner life kept
  // between launches. For an app with several sessions, keep one engine per
  // session instead and pass the active one.
  const avatar = useAvatarEngine({
    persistKey: 'avatar-life',
    // Anything the engine could not use is worth knowing about.
    onInvalid: (event, problem) => console.warn('avatar: ignored an event:', problem, event),
  });
  const composer = useRef<HTMLDivElement>(null);
  const panels = useRef<HTMLDivElement>(null);
  const approve = useRef<HTMLButtonElement>(null);

  // Connect once; disconnect on unmount. Safe under React's strict mode.
  useEffect(() => connectAvatar(harness, avatar), [harness, avatar]);
  // The one setting that belongs to the engine: how long before it sleeps.
  useEffect(() => avatar.setOptions(settingsToEngineOptions(settings)), [avatar, settings]);

  return (
    <>
      {/* Notifications, approval prompts, anything shown above the composer.
          Each direct child is a ledge the avatar can stand on. */}
      <div ref={panels}>
        <div>
          Allow this command? <button ref={approve}>Approve</button>
        </div>
      </div>

      <div ref={composer}>
        <textarea placeholder="Ask for something…" />
      </div>

      {settings.enabled && (
        <Maru
          engine={avatar}
          {...settingsToProps(settings)}
          customProps={WORK_PROPS}
          powered={maxEffort}
          perch={{
            home: composer,
            stack: panels,
            align: settings.align,
            onAlignChange: (align) => onSettings({ ...settings, align }),
          }}
          attentionTarget={approve}
          onSideChat={onSideChat}
        />
      )}
    </>
  );
}
