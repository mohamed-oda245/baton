import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { invoke, view } from '@forge/bridge';
import { makeT, reasonLabel, formatTime } from './i18n.js';

const OPEN_BUCKETS = ['atRisk', 'needsAction', 'waiting', 'active'];

function Chips({ reasons, lang }) {
  if (!reasons || !reasons.length) return null;
  return (
    <span className="chips">
      {reasons.map((reason, index) => (
        <span key={`${reason.code}-${index}`} className={`chip chip-${reason.code}`}>
          {reasonLabel(reason, lang)}
        </span>
      ))}
    </span>
  );
}

function NoteForm({ issueKey, t, onSaved, compact }) {
  const [text, setText] = useState('');
  const [post, setPost] = useState(false);
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');

  const save = async () => {
    if (!text.trim()) return;
    setState('saving');
    setError('');
    const res = await invoke('addNote', { issueKey, text, postComment: post });
    if (res && res.ok) {
      setText('');
      setState('saved');
      onSaved(issueKey, res.data.notes);
      setTimeout(() => setState('idle'), 1800);
    } else {
      setState('error');
      setError((res && res.error) || t('error'));
    }
  };

  return (
    <div className={`note-form${compact ? ' note-form-compact' : ''}`}>
      <textarea
        value={text}
        placeholder={t('notePlaceholder')}
        onChange={(event) => setText(event.target.value)}
        rows={compact ? 2 : 3}
        dir="auto"
      />
      <div className="note-actions">
        <label className="check">
          <input type="checkbox" checked={post} onChange={(event) => setPost(event.target.checked)} />
          {t('postAsComment')}
        </label>
        <button className="btn btn-primary" onClick={save} disabled={state === 'saving' || !text.trim()}>
          {state === 'saving' ? t('saving') : state === 'saved' ? t('saved') : t('save')}
        </button>
      </div>
      {error ? <p className="inline-error">{error}</p> : null}
    </div>
  );
}

function IssueRow({ issue, t, lang, expanded, onToggle, onSaved, notes }) {
  return (
    <div className={`row${expanded ? ' row-open' : ''}`}>
      <button className="row-head" onClick={onToggle} aria-expanded={expanded}>
        <span className="row-key">{issue.key}</span>
        <span className="row-summary" dir="auto">{issue.summary}</span>
        <Chips reasons={issue.reasons} lang={lang} />
        <span className="row-meta">
          <span className={`status status-${issue.statusCategory}`}>{issue.status}</span>
          <span className="assignee">{issue.assignee ? issue.assignee.name : t('unassigned')}</span>
          {issue.hoursSinceUpdate !== null && issue.hoursSinceUpdate >= 24 ? (
            <span className="age">{Math.floor(issue.hoursSinceUpdate / 24)}{t('days')} {t('noUpdate')}</span>
          ) : null}
        </span>
      </button>
      {expanded ? (
        <div className="row-body">
          <dl className="facts">
            <div><dt>{t('assignee')}</dt><dd>{issue.assignee ? issue.assignee.name : t('unassigned')}</dd></div>
            <div><dt>{t('due')}</dt><dd>{issue.due ? issue.due.slice(0, 10) : '-'}</dd></div>
            <div><dt>{t('updated')}</dt><dd>{formatTime(issue.updated, lang)}</dd></div>
            <div><dt>{t('why')}</dt><dd><Chips reasons={issue.reasons} lang={lang} /></dd></div>
          </dl>
          <div className="notes">
            <h4>{t('notes')}</h4>
            {notes && notes.length ? (
              <ul>
                {notes.map((note, index) => (
                  <li key={index}>
                    <span className="note-text" dir="auto">{note.text}</span>
                    <span className="note-meta">{note.author} - {formatTime(note.at, lang)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">{t('noNotes')}</p>
            )}
            <NoteForm issueKey={issue.key} t={t} onSaved={onSaved} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function PanelView() {
  const [lang, setLang] = useState('en');
  const t = makeT(lang);
  const [context, setContext] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      const ctx = await view.getContext();
      const issueKey = ctx && ctx.extension && ctx.extension.issue ? ctx.extension.issue.key : null;
      if (!issueKey) {
        setError('No issue in context.');
        return;
      }
      const res = await invoke('issueContext', { issueKey });
      if (res && res.ok) setContext(res.data);
      else setError((res && res.error) || 'Could not load context.');
    })();
  }, []);

  const onSaved = (issueKey, notes) => {
    setContext((prev) => (prev ? { ...prev, notes } : prev));
  };

  return (
    <div className="panel" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <header className="panel-head">
        <strong>{t('panelTitle')}</strong>
        <button className="link" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}>{t('language')}</button>
      </header>
      {error ? <p className="inline-error">{error}</p> : null}
      {context ? (
        <>
          <div className="panel-title" dir="auto">{context.issue.key} - {context.issue.summary}</div>
          <div className="panel-row">
            <span className={`pill pill-${context.bucket}`}>{t(context.bucket)}</span>
            <span className="muted">{context.issue.assignee ? context.issue.assignee.name : t('unassigned')}</span>
            <span className="muted">{context.issue.status}</span>
          </div>
          <Chips reasons={context.reasons} lang={lang} />
          <div className="notes">
            <h4>{t('notes')}</h4>
            {context.notes.length ? (
              <ul>
                {context.notes.map((note, index) => (
                  <li key={index}>
                    <span className="note-text" dir="auto">{note.text}</span>
                    <span className="note-meta">{note.author} - {formatTime(note.at, lang)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">{t('noNotes')}</p>
            )}
            <NoteForm issueKey={context.issue.key} t={t} onSaved={onSaved} compact />
          </div>
        </>
      ) : null}
    </div>
  );
}

export default function App({ mode = 'page' }) {
  if (mode === 'panel') return <PanelView />;
  return <PageView />;
}

function PageView() {
  const [lang, setLang] = useState('en');
  const t = makeT(lang);
  const [boot, setBoot] = useState(null);
  const [projectKey, setProjectKey] = useState('');
  const [shiftHours, setShiftHours] = useState(8);
  const [brief, setBrief] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bucket, setBucket] = useState('all');
  const [expanded, setExpanded] = useState(null);
  const [copyState, setCopyState] = useState('idle');
  const [showSettings, setShowSettings] = useState(false);
  const [staleHours, setStaleHours] = useState(48);
  const [settingsState, setSettingsState] = useState('idle');

  const build = useCallback(async (key, hours) => {
    if (!key) return;
    setLoading(true);
    setError('');
    const res = await invoke('buildBrief', { projectKey: key, shiftHours: hours });
    setLoading(false);
    if (res && res.ok) {
      setBrief(res.data);
      setBucket('all');
      setExpanded(null);
      setStaleHours(res.data.config.staleHours);
    } else {
      setError((res && res.error) || t('error'));
    }
  }, [lang]);

  useEffect(() => {
    (async () => {
      const res = await invoke('bootstrap');
      if (!res || !res.ok) {
        setError((res && res.error) || t('error'));
        return;
      }
      setBoot(res.data);
      const stored = (() => { try { return window.localStorage.getItem('baton.project'); } catch (e) { return null; } })();
      const first = stored && res.data.projects.some((p) => p.key === stored) ? stored : (res.data.projects[0] && res.data.projects[0].key) || '';
      setProjectKey(first);
      if (first) build(first, 8);
    })();
  }, []);

  const onProjectChange = (event) => {
    const key = event.target.value;
    setProjectKey(key);
    try { window.localStorage.setItem('baton.project', key); } catch (e) { /* iframe storage may be blocked */ }
    build(key, shiftHours);
  };

  const onShiftChange = (event) => {
    const hours = Number(event.target.value);
    setShiftHours(hours);
    build(projectKey, hours);
  };

  const onSaved = (issueKey, notes) => {
    setBrief((prev) => (prev ? { ...prev, notes: { ...prev.notes, [issueKey]: notes } } : prev));
  };

  const saveSettings = async () => {
    setSettingsState('saving');
    const res = await invoke('saveConfig', { projectKey, config: { staleHours: Number(staleHours) } });
    setSettingsState('idle');
    if (res && res.ok) {
      setShowSettings(false);
      build(projectKey, shiftHours);
    } else {
      setError((res && res.error) || t('error'));
    }
  };

  const copyBrief = async () => {
    if (!brief) return;
    const text = brief.text[lang] || brief.text.en;
    try {
      await navigator.clipboard.writeText(text);
      setCopyState('copied');
    } catch (e) {
      const area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopyState('copied');
    }
    setTimeout(() => setCopyState('idle'), 1800);
  };

  const counts = brief ? brief.counts : null;
  const visible = useMemo(() => {
    if (!brief) return [];
    const keys = bucket === 'all' ? OPEN_BUCKETS : [bucket];
    return keys.flatMap((key) => brief.buckets[key] || []);
  }, [brief, bucket]);

  return (
    <div className="app" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="9" width="13" height="6" rx="3" fill="#0052CC" />
              <rect x="9" y="9" width="13" height="6" rx="3" fill="#4C9AFF" opacity="0.85" />
            </svg>
          </span>
          <div>
            <h1>{t('brand')}</h1>
            <p>{t('tagline')}</p>
          </div>
        </div>
        <div className="controls">
          <label className="control">
            <span>{t('project')}</span>
            <select value={projectKey} onChange={onProjectChange} disabled={!boot}>
              {(boot ? boot.projects : []).map((project) => (
                <option key={project.key} value={project.key}>{project.key} - {project.name}</option>
              ))}
            </select>
          </label>
          <label className="control control-narrow">
            <span>{t('shift')}</span>
            <select value={shiftHours} onChange={onShiftChange}>
              {[8, 12, 24].map((hours) => (
                <option key={hours} value={hours}>{hours}{t('hours')}</option>
              ))}
            </select>
          </label>
          <button className="btn btn-primary" onClick={() => build(projectKey, shiftHours)} disabled={loading || !projectKey}>
            {loading ? t('building') : t('build')}
          </button>
          <button className="btn" onClick={copyBrief} disabled={!brief}>
            {copyState === 'copied' ? t('copied') : t('copy')}
          </button>
          <button className="link" onClick={() => setShowSettings(!showSettings)}>{t('settings')}</button>
          <button className="link" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}>{t('language')}</button>
        </div>
      </header>

      {showSettings ? (
        <div className="settings-bar">
          <label className="control control-narrow">
            <span>{t('staleHours')}</span>
            <input type="number" min="1" max="720" value={staleHours} onChange={(event) => setStaleHours(event.target.value)} />
          </label>
          <span className="muted">{t('shiftNote')}</span>
          <button className="btn btn-primary" onClick={saveSettings} disabled={settingsState === 'saving'}>
            {settingsState === 'saving' ? t('saving') : t('applySettings')}
          </button>
        </div>
      ) : null}

      <main className="content">
        {!boot && !error ? <div className="skeleton" /> : null}
        {error ? (
          <div className="card card-error">
            <h3>{t('error')}</h3>
            <p dir="auto">{error}</p>
            <button className="btn" onClick={() => build(projectKey, shiftHours)}>{t('retry')}</button>
          </div>
        ) : null}
        {!boot && !error ? <p className="muted">{t('pickProject')}</p> : null}

        {brief ? (
          <>
            <section className="delta">
              <div className="delta-head">
                <strong>{t('sinceLast')}</strong>
                <span className="muted">
                  {brief.delta.firstRun ? '' : formatTime(brief.delta.since, lang)}
                </span>
              </div>
              {brief.delta.firstRun ? (
                <p className="muted">{t('firstRun')}</p>
              ) : (
                <div className="delta-chips">
                  <span className="delta-chip delta-add">+{brief.deltaTotals.added} {t('newItems')}</span>
                  <span className="delta-chip delta-change">{brief.deltaTotals.changed} {t('changed')}</span>
                  <span className="delta-chip delta-close">{brief.deltaTotals.closed} {t('closed')}</span>
                </div>
              )}
            </section>

            <section className="tiles">
              {OPEN_BUCKETS.map((key) => (
                <button
                  key={key}
                  className={`tile tile-${key}${bucket === key ? ' tile-active' : ''}`}
                  onClick={() => setBucket(bucket === key ? 'all' : key)}
                >
                  <span className="tile-count">{counts[key]}</span>
                  <span className="tile-label">{t(key)}</span>
                </button>
              ))}
              <div className="tile tile-done">
                <span className="tile-count">{counts.done}</span>
                <span className="tile-label">{t('done')}</span>
              </div>
            </section>

            <section className="rows">
              {visible.length ? visible.map((issue) => (
                <IssueRow
                  key={issue.key}
                  issue={issue}
                  t={t}
                  lang={lang}
                  notes={brief.notes[issue.key]}
                  expanded={expanded === issue.key}
                  onToggle={() => setExpanded(expanded === issue.key ? null : issue.key)}
                  onSaved={onSaved}
                />
              )) : <p className="empty">{t('none')}</p>}
            </section>

            {brief.history && brief.history.length ? (
              <section className="log">
                <h3>{t('log')}</h3>
                <ul>
                  {brief.history.slice().reverse().map((entry, index) => (
                    <li key={`${entry.at}-${index}`}>
                      <span className="log-time">{formatTime(entry.at, lang)}</span>
                      <span className="log-counts">
                        {entry.counts.atRisk} {t('atRisk')} · {entry.counts.needsAction} {t('needsAction')} · {entry.counts.total} {t('openItems')}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <footer className="foot">
              <span>{t('generatedAt')} {formatTime(brief.generatedAt, lang)} - {brief.projectKey}</span>
              <span className="muted">{t('footer')}</span>
            </footer>
          </>
        ) : null}
      </main>
    </div>
  );
}
