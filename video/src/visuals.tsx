import React, {createContext, useContext} from 'react';
import {Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import type {Theme, Tone, Visual, Line} from './types';

export const ThemeCtx = createContext<Theme>({accent: '#8ee6b8', hot: '#ffb48f', bg: '#0b0f0e', panel: '#121a17', fg: '#f2f5f3', muted: '#8d9a94', ok: '#8fdca8', bad: '#ff8f8f'});
const useT = () => useContext(ThemeCtx);
const FONT_MONO = "ui-monospace, 'SFMono-Regular', Menlo, Consolas, 'DejaVu Sans Mono', monospace";
const FONT = "'Inter', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
export {FONT, FONT_MONO};

const toneColor = (t: Theme, tone?: Tone) => ({dim: t.muted, accent: t.accent, hot: t.hot, ok: t.ok, bad: t.bad, fg: t.fg}[tone ?? 'fg']);

const useIn = (delay = 0, damping = 18) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: f - delay, fps, config: {damping, stiffness: 120}});
};

const Panel: React.FC<{title?: string; children: React.ReactNode; scale: number; pad?: number}> = ({title, children, scale, pad = 36}) => {
  const t = useT();
  const p = useIn(0);
  return (
    <div style={{width: '100%', height: '100%', background: t.panel, border: `2px solid ${t.accent}33`, borderRadius: 28, overflow: 'hidden', opacity: p, transform: `translateY(${(1 - p) * 40}px) scale(${0.96 + 0.04 * p})`, boxShadow: `0 30px 90px ${t.accent}14`, display: 'flex', flexDirection: 'column'}}>
      {title !== undefined && (
        <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: `${20 * scale}px ${28 * scale}px`, borderBottom: `2px solid ${t.accent}22`, color: t.muted, fontFamily: FONT_MONO, fontSize: 26 * scale}}>
          <span style={{display: 'flex', gap: 10}}>{[0, 1, 2].map((i) => <i key={i} style={{width: 16 * scale, height: 16 * scale, borderRadius: 99, background: '#ffffff22'}} />)}</span>
          {title}
        </div>
      )}
      <div style={{padding: pad * scale, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>{children}</div>
    </div>
  );
};

const LineView: React.FC<{l: Line; i: number; scale: number; start: number}> = ({l, i, scale, start}) => {
  const t = useT();
  const f = useCurrentFrame();
  const at = start + i * 9;
  const vis = interpolate(f, [at, at + 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const chars = l.type ? Math.floor(interpolate(f, [at, at + 22], [0, l.t.length], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})) : l.t.length;
  return <div style={{opacity: vis, color: toneColor(t, l.tone), fontFamily: FONT_MONO, fontSize: 34 * scale, lineHeight: 1.5, whiteSpace: 'pre-wrap', minHeight: l.t === "" ? 34 * scale : undefined}}>{l.t.slice(0, chars)}</div>;
};

const Terminal: React.FC<{v: Extract<Visual, {kind: 'terminal'}>; scale: number}> = ({v, scale}) => (
  <Panel title={v.title} scale={scale}>
    <div>{v.lines.map((l, i) => <LineView key={i} l={l} i={i} scale={scale} start={10} />)}</div>
  </Panel>
);

const Rows: React.FC<{v: Extract<Visual, {kind: 'rows'}>; scale: number}> = ({v, scale}) => {
  const t = useT();
  const f = useCurrentFrame();
  return (
    <Panel title={v.title} scale={scale} pad={24}>
      <div style={{display: 'flex', flexDirection: 'column', gap: 16 * scale}}>
        {v.rows.map((r, i) => {
          const p = interpolate(f, [8 + i * 7, 20 + i * 7], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
          const focus = v.focus === i;
          const glow = focus ? 0.5 + 0.5 * Math.sin(f / 6) : 0;
          return (
            <div key={i} style={{display: 'flex', alignItems: 'center', gap: 22 * scale, padding: `${20 * scale}px ${26 * scale}px`, borderRadius: 20, background: focus ? `${t.accent}1c` : '#ffffff08', border: `2px solid ${focus ? t.accent : '#ffffff10'}`, boxShadow: focus ? `0 0 ${30 * glow}px ${t.accent}55` : 'none', opacity: p, transform: `translateX(${(1 - p) * 60}px)`}}>
              <div style={{flex: 1, minWidth: 0}}>
                <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 34 * scale, color: t.fg, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{r.title}</div>
                {r.sub && <div style={{fontFamily: FONT_MONO, fontSize: 24 * scale, color: t.muted, marginTop: 4}}>{r.sub}</div>}
              </div>
              {r.value && <div style={{fontFamily: FONT_MONO, fontSize: 30 * scale, color: t.fg}}>{r.value}</div>}
              {r.chip && <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 24 * scale, padding: `${6 * scale}px ${16 * scale}px`, borderRadius: 99, background: `${toneColor(t, r.chipTone ?? 'accent')}26`, color: toneColor(t, r.chipTone ?? 'accent')}}>{r.chip}</div>}
            </div>
          );
        })}
      </div>
    </Panel>
  );
};

const Flow: React.FC<{v: Extract<Visual, {kind: 'flow'}>; scale: number; portrait: boolean}> = ({v, scale, portrait}) => {
  const t = useT();
  const f = useCurrentFrame();
  return (
    <div style={{width: '100%', height: '100%', display: 'flex', flexDirection: portrait ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: 0}}>
      {v.nodes.map((n, i) => {
        const p = interpolate(f, [6 + i * 10, 22 + i * 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.6))});
        const dot = ((f - 20) / 38 - i * 0.5) % 1;
        return (
          <React.Fragment key={i}>
            <div style={{opacity: p, transform: `scale(${0.6 + 0.4 * p})`, background: t.panel, border: `3px solid ${t.accent}`, borderRadius: 26, padding: `${24 * scale}px ${22 * scale}px`, minWidth: 180 * scale, textAlign: 'center', boxShadow: `0 0 50px ${t.accent}22`}}>
              <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 34 * scale, color: t.fg}}>{n.label}</div>
              {n.sub && <div style={{fontFamily: FONT_MONO, fontSize: 24 * scale, color: t.muted, marginTop: 6}}>{n.sub}</div>}
            </div>
            {i < v.nodes.length - 1 && (
              <div style={{position: 'relative', [portrait ? "height" : "width"]: 70 * scale, [portrait ? 'width' : 'height']: 4, background: `${t.accent}44`, opacity: p}}>
                {f > 22 + i * 10 && <div style={{position: 'absolute', width: 18, height: 18, borderRadius: 99, background: t.accent, top: portrait ? `${Math.max(0, Math.min(1, dot)) * 100}%` : -7, left: portrait ? -7 : `${Math.max(0, Math.min(1, dot)) * 100}%`, boxShadow: `0 0 18px ${t.accent}`}} />}
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

const Bars: React.FC<{v: Extract<Visual, {kind: 'bars'}>; scale: number}> = ({v, scale}) => {
  const t = useT();
  const f = useCurrentFrame();
  const max = Math.max(...v.bars.map((b) => b.value));
  return (
    <Panel title={v.title} scale={scale}>
      <div style={{display: 'flex', flexDirection: 'column', gap: 26 * scale}}>
        {v.bars.map((b, i) => {
          const p = interpolate(f, [8 + i * 8, 40 + i * 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
          return (
            <div key={i}>
              <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: FONT, fontWeight: 700, fontSize: 32 * scale, color: t.fg, marginBottom: 10}}><span>{b.label}</span><span style={{fontFamily: FONT_MONO, color: toneColor(t, b.tone ?? 'accent')}}>{Math.round(b.value * p)}{v.unit ?? ''}</span></div>
              <div style={{height: 26 * scale, background: '#ffffff12', borderRadius: 99}}><div style={{width: `${(b.value / max) * 100 * p}%`, height: '100%', borderRadius: 99, background: toneColor(t, b.tone ?? 'accent')}} /></div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
};

const Columns: React.FC<{v: Extract<Visual, {kind: 'columns'}>; scale: number; portrait: boolean}> = ({v, scale, portrait}) => {
  const t = useT();
  return (
    <div style={{width: '100%', height: '100%', display: 'flex', flexDirection: portrait ? 'column' : 'row', gap: 28}}>
      {v.cols.map((c, ci) => (
        <div key={ci} style={{flex: 1}}>
          <Panel title={c.title} scale={scale * 0.85} pad={28}>
            <div>{c.lines.map((l, i) => <LineView key={i} l={l} i={i} scale={scale * 0.85} start={10 + ci * 12} />)}</div>
          </Panel>
        </div>
      ))}
    </div>
  );
};

const Morph: React.FC<{v: Extract<Visual, {kind: 'morph'}>; scale: number}> = ({v, scale}) => {
  const t = useT();
  const f = useCurrentFrame();
  const sw = interpolate(f, [34, 48], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const p = useIn(0);
  return (
    <Panel scale={scale}>
      <div style={{textAlign: 'center', opacity: p}}>
        {v.label && <div style={{fontFamily: FONT_MONO, fontSize: 30 * scale, color: t.muted, marginBottom: 28}}>{v.label}</div>}
        <div style={{position: 'relative', height: 120 * scale}}>
          <div style={{position: 'absolute', inset: 0, fontFamily: FONT_MONO, fontWeight: 700, fontSize: 80 * scale, color: t.fg, opacity: 1 - sw, transform: `translateY(${-sw * 30}px)`}}>{v.from}</div>
          <div style={{position: 'absolute', inset: 0, fontFamily: FONT_MONO, fontWeight: 700, fontSize: 80 * scale, color: toneColor(t, v.tone ?? 'accent'), opacity: sw, transform: `translateY(${(1 - sw) * 30}px)`}}>{v.to}</div>
        </div>
      </div>
    </Panel>
  );
};

const Wave: React.FC<{v: Extract<Visual, {kind: 'wave'}>; scale: number}> = ({v, scale}) => {
  const t = useT();
  const f = useCurrentFrame();
  const n = 28;
  return (
    <Panel scale={scale}>
      <div style={{textAlign: 'center'}}>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 * scale, height: 260 * scale}}>
          {Array.from({length: n}).map((_, i) => {
            const h = 30 + 200 * Math.abs(Math.sin(f / 7 + i * 0.55) * Math.cos(f / 13 + i * 0.3));
            return <div key={i} style={{width: 14 * scale, height: h * scale, borderRadius: 99, background: i % 5 === 0 ? t.hot : t.accent}} />;
          })}
        </div>
        <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 44 * scale, color: t.fg, marginTop: 30}}>{v.label}</div>
        {v.sub && <div style={{fontFamily: FONT_MONO, fontSize: 28 * scale, color: t.muted, marginTop: 8}}>{v.sub}</div>}
      </div>
    </Panel>
  );
};

const Tiles: React.FC<{v: Extract<Visual, {kind: 'tiles'}>; scale: number}> = ({v, scale}) => {
  const t = useT();
  const f = useCurrentFrame();
  return (
    <Panel title={v.title} scale={scale} pad={24}>
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 20 * scale}}>
        {v.tiles.map((x, i) => {
          const p = interpolate(f, [6 + i * 6, 20 + i * 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.4))});
          return (
            <div key={i} style={{opacity: p, transform: `scale(${0.7 + 0.3 * p})`, height: 150 * scale, borderRadius: 20, background: `linear-gradient(135deg, ${t.accent}30, ${t.hot}22)`, border: `2px solid ${t.accent}33`, padding: 20 * scale, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end'}}>
              <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 32 * scale, color: t.fg}}>{x.label}</div>
              {x.tag && <div style={{fontFamily: FONT_MONO, fontSize: 22 * scale, color: t.muted}}>{x.tag}</div>}
            </div>
          );
        })}
      </div>
    </Panel>
  );
};

// A real screenshot or recording from the project, in the same window frame as the drawn panels
const Shot: React.FC<{v: Extract<Visual, {kind: 'shot'}>; scale: number}> = ({v, scale}) => {
  const media: React.CSSProperties = {display: 'block', width: '100%', aspectRatio: String(v.ratio), objectFit: 'cover'};
  return (
    <div style={{width: '100%', height: '100%', display: 'flex', alignItems: 'center'}}>
      <div style={{width: '100%'}}>
        <Panel title={v.title} scale={scale} pad={0}>
          {v.video ? <OffthreadVideo muted src={staticFile(v.src)} style={media} /> : <Img src={staticFile(v.src)} style={media} />}
        </Panel>
      </div>
    </div>
  );
};

const TitleCard: React.FC<{v: Extract<Visual, {kind: 'title'}>; scale: number}> = ({v, scale}) => {
  const t = useT();
  const p = useIn(0, 14);
  return (
    <div style={{width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 30, opacity: p, transform: `scale(${0.8 + 0.2 * p})`}}>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 130 * scale, color: t.accent, letterSpacing: -3}}>{v.name}</div>
      <div style={{fontFamily: FONT_MONO, fontSize: 26 * scale, color: t.fg, background: t.panel, border: `2px solid ${t.accent}44`, padding: `${18 * scale}px ${30 * scale}px`, borderRadius: 18, maxWidth: '92%', whiteSpace: 'pre-line', textAlign: 'center'}}>{v.line}</div>
    </div>
  );
};

export const VisualView: React.FC<{v: Visual; portrait: boolean}> = ({v, portrait}) => {
  const scale = portrait ? 1.18 : 1;
  switch (v.kind) {
    case 'terminal': return <Terminal v={v} scale={scale} />;
    case 'rows': return <Rows v={v} scale={scale} />;
    case 'flow': return <Flow v={v} scale={scale} portrait={portrait} />;
    case 'bars': return <Bars v={v} scale={scale} />;
    case 'columns': return <Columns v={v} scale={scale} portrait={portrait} />;
    case 'morph': return <Morph v={v} scale={scale} />;
    case 'wave': return <Wave v={v} scale={scale} />;
    case 'tiles': return <Tiles v={v} scale={scale} />;
    case 'shot': return <Shot v={v} scale={scale} />;
    case 'title': return <TitleCard v={v} scale={scale} />;
  }
};
