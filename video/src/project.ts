import type {Project} from './types';
const project: Project = {
  name: 'Nikhil',
  theme: {accent: '#d6f55a', hot: '#ffb26b', bg: '#0e0e0e', panel: '#181818', fg: '#f5f5f2', muted: '#9a9a94', ok: '#8fdca8', bad: '#ff8f8f'},
  scenes: [
    {head: 'Tools that answer questions', sub: 'Six projects, six questions.', visual: {kind: 'rows', title: 'questions', focus: 0, rows: [{title: 'What slows me down?', sub: 'CogniOS', chip: 'eased', chipTone: 'hot'}, {title: 'What changed first?', sub: 'DiffKitsune', chip: 'found', chipTone: 'accent'}, {title: 'Which file says that?', sub: 'Findling', chip: 'local', chipTone: 'ok'}, {title: 'How do I send it?', sub: 'BeamShare', chip: 'sent', chipTone: 'ok'}]}},
    {head: 'CogniOS', sub: 'Shows what slows Linux down.', visual: {kind: 'shot', title: 'live telemetry', src: 'cognios-telemetry.png', ratio: 552 / 332}},
    {head: 'FocusOS', sub: 'Eases background apps, then restores them.', visual: {kind: 'bars', title: 'CPU weight under load, example', bars: [{label: 'Your editor', value: 100, tone: 'ok'}, {label: 'Training job', value: 20, tone: 'hot'}, {label: 'Video encode', value: 20, tone: 'hot'}]}},
    {head: 'BeamShare', sub: 'A file to any browser.', visual: {kind: 'rows', title: 'three paths, tried in order', rows: [{title: 'Direct WebRTC', chip: 'first', chipTone: 'ok'}, {title: 'Local network', chip: 'then', chipTone: 'accent'}, {title: 'Encrypted relay', chip: 'last', chipTone: 'hot'}]}},
    {head: 'Findling', sub: 'Search screenshots, privately.', visual: {kind: 'rows', title: 'search: timeout', focus: 0, rows: [{title: 'build error.png', sub: 'match boxed', chip: 'image', chipTone: 'accent'}, {title: 'meeting-notes.md', sub: 'match found', chip: 'text', chipTone: 'ok'}]}},
    {head: 'DiffKitsune', sub: 'Find the first change.', visual: {kind: 'terminal', title: 'diffkitsune diff', lines: [{t: '▶ First mutation  seq 1 → 2', tone: 'hot'}, {t: '  billing_failed  billing.py', tone: 'fg'}, {t: '  ~ /user/role  "admin" → null', tone: 'accent'}]}},
    {head: 'AeroWSE', sub: '12 drones chase one that keeps escaping.', visual: {kind: 'shot', title: 'swarm view, real recording', src: 'aerowse-swarm.mp4', video: true, ratio: 960 / 600}},
    {head: 'Two more builds', sub: 'A debate engine and a home server.', visual: {kind: 'rows', title: 'smaller builds', rows: [{title: 'DebateOS', sub: 'AI agents argue over a claim', chip: '4 agents', chipTone: 'accent'}, {title: 'SPARK', sub: 'self-hosted media and files', chip: 'no open ports', chipTone: 'ok'}]}},
    {head: 'Nikhil', sub: 'IIT Jodhpur. Open to internships.', visual: {kind: 'title', name: 'Nikhil', line: 'github.com/NikhByte'}},
  ],
};
export default project;
