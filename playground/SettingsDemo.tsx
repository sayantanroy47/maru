import { useEffect, useRef, useState } from 'react';
import { Maru, MaruSettings, sanitizeSettings, settingsToEngineOptions, settingsToProps, useAvatarEngine, type AvatarSettings } from '../src';
import { WORK_PROPS } from '../examples/props';

const STORE = 'avatar-playground-settings';

const load = (): AvatarSettings => {
  try {
    return sanitizeSettings(JSON.parse(window.localStorage.getItem(STORE) ?? 'null'));
  } catch {
    return sanitizeSettings(null);
  }
};

/**
 * The settings panel beside a composer it controls: change something on the
 * left and the avatar standing on the composer changes with it. Its choices
 * and its inner life are both kept between visits.
 */
export function SettingsDemo() {
  const [settings, setSettings] = useState<AvatarSettings>(load);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const avatar = useAvatarEngine({ persistKey: 'avatar-playground-life' });
  const composer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.localStorage.setItem(STORE, JSON.stringify(settings));
  }, [settings]);
  // The one setting that belongs to the engine: how long before it sleeps.
  useEffect(() => avatar.setOptions(settingsToEngineOptions(settings)), [avatar, settings]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <div className="page">
      <header className="masthead">
        <h1>Settings</h1>
        <p>
          The panel on the left is a component in the library. The composer on the right is its subject.{' '}
          <a href="#">Back to the playground</a>
          {' · '}
          <button type="button" className="linkish" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            Switch to {theme === 'dark' ? 'light' : 'dark'}
          </button>
        </p>
      </header>
      <div className="settings-demo">
        <MaruSettings value={settings} onChange={setSettings} theme={theme} name="Buddy" />
        <div className="settings-subject">
          <p className="settings-note">Your app. Drag it along the composer; where it lands is saved too.</p>
          <div className="mock-composer" ref={composer}>
            <span>Ask for something…</span>
          </div>
          {settings.enabled && (
            <Maru
              engine={avatar}
              {...settingsToProps(settings)}
              customProps={WORK_PROPS}
              label="Buddy"
              perch={{ home: composer, align: settings.align, onAlignChange: (align) => setSettings((now) => ({ ...now, align })) }}
            />
          )}
          <div className="settings-buttons">
            <button type="button" onClick={() => avatar.send({ type: 'message_sent' })}>
              Send a message
            </button>
            <button type="button" onClick={() => avatar.send({ type: 'tool_start', id: `t${Date.now()}`, kind: 'shell' })}>
              Run a tool
            </button>
            <button type="button" onClick={() => avatar.send({ type: 'turn_done' })}>
              Finish the turn
            </button>
            <button type="button" onClick={() => avatar.send({ type: 'turn_failed' })}>
              Fail the turn
            </button>
            <button type="button" onClick={() => avatar.send({ type: 'pastime' })}>
              A pastime
            </button>
          </div>
          <pre className="settings-json">{JSON.stringify(settings, null, 2)}</pre>
        </div>
      </div>
    </div>
  );
}
