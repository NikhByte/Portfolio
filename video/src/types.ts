export type Tone = 'dim' | 'accent' | 'hot' | 'ok' | 'bad' | 'fg';
export type Line = {t: string; tone?: Tone; type?: boolean};
export type Row = {title: string; sub?: string; value?: string; chip?: string; chipTone?: Tone};
export type Visual =
  | {kind: 'terminal'; title: string; lines: Line[]; light?: boolean}
  | {kind: 'rows'; title: string; rows: Row[]; focus?: number}
  | {kind: 'flow'; nodes: {label: string; sub?: string}[]; note?: string}
  | {kind: 'bars'; title: string; bars: {label: string; value: number; tone?: Tone}[]; unit?: string}
  | {kind: 'columns'; cols: {title: string; lines: Line[]}[]}
  | {kind: 'morph'; from: string; to: string; label?: string; tone?: Tone}
  | {kind: 'wave'; label: string; sub?: string}
  | {kind: 'tiles'; title: string; tiles: {label: string; tag?: string}[]}
  | {kind: 'shot'; title: string; src: string; video?: boolean; ratio: number}
  | {kind: 'title'; name: string; line: string};
export type Scene = {head: string; sub: string; visual: Visual};
export type Theme = {accent: string; hot: string; bg: string; panel: string; fg: string; muted: string; ok: string; bad: string};
export type Project = {name: string; theme: Theme; scenes: Scene[]};
