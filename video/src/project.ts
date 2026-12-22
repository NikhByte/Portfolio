import type {Project} from './types';
const project: Project = {
  name: 'Nikhil',
  theme: {accent: '#d6f55a', hot: '#ffb26b', bg: '#0e0e0e', panel: '#181818', fg: '#f5f5f2', muted: '#9a9a94', ok: '#8fdca8', bad: '#ff8f8f'},
  scenes: [
    {head: 'Tools that answer questions', sub: 'Six projects, six questions.', visual: {kind: 'rows', title: 'questions', focus: 0, rows: [{title: 'What is this process?', sub: 'CogniOS', chip: 'compute', chipTone: 'hot'}, {title: 'What changed first?', sub: 'DiffKitsune', chip: 'found', chipTone: 'accent'}, {title: 'Which file says that?', sub: 'Findling', chip: 'local', chipTone: 'ok'}, {title: 'How do I send it?', sub: 'BeamShare', chip: 'sent', chipTone: 'ok'}]}},
    {head: 'CogniOS', sub: 'Follow one process through it.', visual: {kind: 'flow', nodes: [{label: 'Collect'}, {label: 'Features'}, {label: 'Classify'}, {label: 'Crash log'}]}},
    {head: 'BeamShare', sub: 'A file to any browser.', visual: {kind: 'bars', title: 'three paths at once', unit: ' %', bars: [{label: 'Direct WebRTC', value: 100, tone: 'ok'}, {label: 'Local network', value: 80, tone: 'accent'}, {label: 'Encrypted relay', value: 60, tone: 'hot'}]}},
    {head: 'Findling', sub: 'Search screenshots, privately.', visual: {kind: 'rows', title: 'search: timeout', focus: 0, rows: [{title: 'build error.png', sub: 'match boxed', chip: 'image', chipTone: 'accent'}, {title: 'meeting-notes.md', sub: 'match found', chip: 'text', chipTone: 'ok'}]}},
    {head: 'DiffKitsune', sub: 'Find the first change.', visual: {kind: 'terminal', title: 'diffkitsune diff', lines: [{t: '▶ First mutation  seq 1 → 2', tone: 'hot'}, {t: '  billing_failed  billing.py', tone: 'fg'}, {t: '  ~ /user/role  "admin" → null', tone: 'accent'}]}},
    {head: 'AeroWSE', sub: 'Command a drone swarm.', visual: {kind: 'terminal', title: 'AeroWSE', lines: [{t: '> intercept', tone: 'fg', type: true}, {t: 'target set, swarm turning', tone: 'accent'}, {t: '50+ drones · 60 fps', tone: 'ok'}]}},
    {head: 'Case studies', sub: 'Timelines, stacks and hurdles.', visual: {kind: 'rows', title: 'smaller builds', rows: [{title: 'DebateOS', chip: 'case study', chipTone: 'accent'}, {title: 'FATE', chip: 'case study', chipTone: 'accent'}, {title: 'SPARK', chip: 'case study', chipTone: 'accent'}]}},
    {head: 'Nikhil', sub: 'IIT Jodhpur. Open to internships.', visual: {kind: 'title', name: 'Nikhil', line: 'github.com/NikhByte'}},
  ],
};
export default project;
