import React from 'react';
import {AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import project from './project';
import {ThemeCtx, VisualView, FONT, FONT_MONO} from './visuals';

export const FPS = 30;
export const SCENE = 105;
export const totalFrames = () => project.scenes.length * SCENE;

const SceneView: React.FC<{i: number; portrait: boolean}> = ({i, portrait}) => {
  const s = project.scenes[i];
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = project.theme;
  const h = spring({frame: f, fps, config: {damping: 16, stiffness: 110}});
  const sub = spring({frame: f - 9, fps, config: {damping: 20}});
  const out = interpolate(f, [SCENE - 9, SCENE], [1, 0], {extrapolateLeft: 'clamp'});
  const isTitle = s.visual.kind === 'title';
  return (
    <AbsoluteFill style={{opacity: out}}>
      <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: portrait ? 'column' : 'row', padding: portrait ? '120px 70px 110px' : '110px 120px 120px', gap: portrait ? 60 : 90}}>
        {!isTitle && (
          <div style={{flex: portrait ? '0 0 auto' : '0 0 760px', display: 'flex', flexDirection: 'column', justifyContent: portrait ? 'flex-start' : 'center'}}>
            <div style={{fontFamily: FONT_MONO, fontSize: 30, color: t.accent, marginBottom: 22, opacity: h}}>{String(i + 1).padStart(2, '0')} / {String(project.scenes.length).padStart(2, '0')}</div>
            <div style={{fontFamily: FONT, fontWeight: 900, fontSize: portrait ? 118 : 112, lineHeight: 1.02, letterSpacing: -2, color: t.fg, opacity: h, transform: `translateY(${(1 - h) * 50}px)`}}>{s.head}</div>
            <div style={{fontFamily: FONT, fontWeight: 500, fontSize: portrait ? 50 : 46, lineHeight: 1.25, color: t.muted, marginTop: 28, opacity: sub, transform: `translateY(${(1 - sub) * 24}px)`}}>{s.sub}</div>
          </div>
        )}
        <div style={{flex: 1, minHeight: 0, minWidth: 0}}>
          <VisualView v={s.visual} portrait={portrait} />
        </div>
      </div>
      {isTitle && (
        <div style={{position: 'absolute', bottom: portrait ? 140 : 110, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 600, fontSize: portrait ? 40 : 46, padding: '0 40px', color: t.fg, opacity: sub}}>{s.head} · {s.sub}</div>
      )}
    </AbsoluteFill>
  );
};

export const Showcase: React.FC<{portrait: boolean}> = ({portrait}) => {
  const f = useCurrentFrame();
  const t = project.theme;
  const total = totalFrames();
  const drift = Math.sin(f / 90) * 40;
  return (
    <ThemeCtx.Provider value={t}>
      <AbsoluteFill style={{background: t.bg}}>
        <div style={{position: 'absolute', width: 1100, height: 1100, borderRadius: 9999, left: portrait ? -300 + drift : 900 + drift, top: portrait ? 900 : -400, background: `radial-gradient(circle, ${t.accent}22, transparent 65%)`}} />
        {project.scenes.map((_, i) => (
          <Sequence key={i} from={i * SCENE} durationInFrames={SCENE}>
            <SceneView i={i} portrait={portrait} />
          </Sequence>
        ))}
        <div style={{position: 'absolute', left: 0, bottom: 0, height: 10, width: `${(f / total) * 100}%`, background: t.accent}} />
      </AbsoluteFill>
    </ThemeCtx.Provider>
  );
};
