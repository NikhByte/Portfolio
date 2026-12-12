(function() {
  'use strict';

  var motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  var prefersReduced = motionPreference.matches;
  motionPreference.addEventListener('change', function(e) { prefersReduced = e.matches; });

  // ── 1. ACTIVE NAV SPY (IntersectionObserver) ────────────────────
  (function() {
    var sections = document.querySelectorAll('section[id]');
    var navLinks = document.querySelectorAll('.nav-links a');
    if (!sections.length || !navLinks.length) return;

    var spyFrame;
    function updateSpy() {
      spyFrame = null;
      var activeId = '';
      sections.forEach(function(section) {
        if (section.getBoundingClientRect().top <= window.innerHeight * 0.3) activeId = section.id;
      });
      navLinks.forEach(function(link) {
        var active = link.getAttribute('href') === '#' + activeId;
        link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
    function scheduleSpy() {
      if (!spyFrame) spyFrame = requestAnimationFrame(updateSpy);
    }
    window.addEventListener('scroll', scheduleSpy, { passive: true });
    window.addEventListener('resize', scheduleSpy, { passive: true });
    updateSpy();
  })();

  function setDialogBackground(dialog, locked) {
    Array.from(document.body.children).forEach(function(el) {
      if (el === dialog || el.tagName === 'SCRIPT') return;
      if (locked) {
        if (!el.inert) { el.inert = true; el.dataset.dialogInert = 'true'; }
      } else if (el.dataset.dialogInert) {
        el.inert = false;
        delete el.dataset.dialogInert;
      }
    });
  }

  document.addEventListener('keydown', function(e) {
    if (e.key !== 'Tab') return;
    var dialog = document.querySelector('[role="dialog"].open');
    if (!dialog) return;
    var items = Array.from(dialog.querySelectorAll('a[href], button:not([disabled]), input, textarea, [tabindex="0"]'))
      .filter(function(el) { return el.getClientRects().length > 0; });
    var first = items[0], last = items[items.length - 1];
    if (!first) return;
    if (e.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
      e.preventDefault(); first.focus();
    }
  });

  // ── 3. MOBILE FULLSCREEN MENU ───────────────────────────────────
  (function() {
    var toggleBtn = document.getElementById('nav-toggle');
    var mobileMenu = document.getElementById('mobile-menu');
    var closeBtn = document.getElementById('mobile-menu-close');
    var mobileLinks = document.querySelectorAll('.mobile-nav-link');
    if (!mobileMenu) return;

    var initiallyOpen = mobileMenu.classList.contains('open');
    mobileMenu.inert = !initiallyOpen;
    if (initiallyOpen) {
      mobileMenu.removeAttribute('inert');
      mobileMenu.setAttribute('aria-hidden', 'false');
    } else {
      mobileMenu.setAttribute('inert', '');
      mobileMenu.setAttribute('aria-hidden', 'true');
    }

    if (!toggleBtn) return;

    function openMobileMenu() {
      mobileMenu.classList.add('open');
      mobileMenu.inert = false;
      mobileMenu.removeAttribute('inert');
      mobileMenu.setAttribute('aria-hidden', 'false');
      toggleBtn.setAttribute('aria-expanded', 'true');
      setDialogBackground(mobileMenu, true);
      if (closeBtn) closeBtn.focus();
      document.body.style.overflow = 'hidden';
    }

    function closeMobileMenu(restoreFocus) {
      mobileMenu.classList.remove('open');
      toggleBtn.setAttribute('aria-expanded', 'false');
      setDialogBackground(mobileMenu, false);
      if (restoreFocus !== false) toggleBtn.focus();
      if (mobileMenu.contains(document.activeElement)) document.activeElement.blur();
      mobileMenu.setAttribute('aria-hidden', 'true');
      mobileMenu.inert = true;
      mobileMenu.setAttribute('inert', '');
      document.body.style.overflow = '';
    }

    toggleBtn.addEventListener('click', function() {
      if (mobileMenu.classList.contains('open')) closeMobileMenu(true);
      else openMobileMenu();
    });

    if (closeBtn) closeBtn.addEventListener('click', function() { closeMobileMenu(true); });

    mobileLinks.forEach(function(link) {
      link.addEventListener('click', function() {
        var target = document.querySelector(link.getAttribute('href'));
        closeMobileMenu(!target);
        if (target) { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
      });
    });

    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && mobileMenu.classList.contains('open')) {
        e.stopImmediatePropagation();
        closeMobileMenu(true);
      }
    });
  })();


  // ── 4. HERO PARTICLE FIELD ──────────────────────────────────────
  // The page's one effect: a field of points in three depths behind the hero, over a fine dot grid.
  // It drifts for 4 seconds after load, then rests; moving the pointer over the hero wakes it for another
  // 4 seconds. Near the pointer the grid lights up, nearby points lean toward it and link to it, and the
  // depths shift slightly against each other. It never runs while the hero is off screen, the tab is
  // hidden or motion is reduced.
  (function() {
    var canvas = document.getElementById('particle-canvas');
    if (!canvas) return;
    var hero = document.getElementById('hero');
    var ctx = canvas.getContext('2d');
    var W, H, nodes, animationFrame, resizeFrame;
    var mouse = { x: -9999, y: -9999, on: false };
    var tilt = { x: 0, y: 0, tx: 0, ty: 0 };   // eased pointer offset for the depth shift
    var heroVisible = true;
    var RUN_MS = 4000;
    var awakeUntil = performance.now() + RUN_MS;
    var CONNECT_DIST = 140;
    var REACH = 190;        // how far the pointer reaches points
    var LIGHT = 170;        // radius of the lit grid around the pointer
    var MAX_SPEED = 0.34;
    var DEPTH_SHIFT = 18;   // px the nearest depth moves at the hero's edge

    function accentRGB() {
      var v = getComputedStyle(document.documentElement).getPropertyValue('--p-accent').trim();
      var m = /^#?([0-9a-f]{6})$/i.exec(v);
      if (!m) return '218,250,156';
      var n = parseInt(m[1], 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(',');
    }
    var COLOR = accentRGB();

    function resize() {
      var oldW = W, oldH = H;
      // The buffer keeps the viewport's size; the canvas box starts under the nav and ends with the hero,
      // so the drawing is squeezed to that box and never runs past the hero.
      W = window.innerWidth;
      H = window.innerHeight;
      var scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * scale);
      canvas.height = Math.round(H * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      if (nodes && oldW && oldH) nodes.forEach(function(n) {
        n.x *= W / oldW;
        n.y *= H / oldH;
      });
    }

    function createNode() {
      var z = 0.35 + Math.random() * 0.65;            // depth: 1 is nearest
      var angle = Math.random() * Math.PI * 2;
      var speed = (Math.random() * 0.5 + 0.5) * MAX_SPEED * 0.7 * z;
      return { x: Math.random() * W, y: Math.random() * H, z: z, r: 0.8 + z * 1.9,
               vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, glow: 0 };
    }

    function initNodes() {
      var count = window.innerWidth < 768 ? 56 : 128;
      nodes = [];
      for (var i = 0; i < count; i++) nodes.push(createNode());
    }

    function px(n) { return n.x + tilt.x * n.z; }
    function py(n) { return n.y + tilt.y * n.z; }

    function drawGrid() {
      var step = W < 768 ? 22 : 26;
      for (var gy = step / 2; gy < H; gy += step) {
        for (var gx = step / 2; gx < W; gx += step) {
          var a = 0.11, s = 2;
          if (mouse.on) {
            var dx = gx - mouse.x, dy = gy - mouse.y;
            var d2 = dx * dx + dy * dy;
            if (d2 < LIGHT * LIGHT) {
              var t = 1 - Math.sqrt(d2) / LIGHT;
              t = t * t * (3 - 2 * t);
              a += t * 0.6;
              s += t * 1.2;
            }
          }
          ctx.fillStyle = 'rgba(' + COLOR + ',' + a.toFixed(3) + ')';
          ctx.fillRect(gx - s / 2, gy - s / 2, s, s);
        }
      }
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      drawGrid();
      ctx.lineWidth = 0.7;
      for (var i = 0; i < nodes.length; i++) {
        var a = nodes[i], ax = px(a), ay = py(a);
        for (var j = i + 1; j < nodes.length; j++) {
          var b = nodes[j];
          if (Math.abs(a.z - b.z) > 0.35) continue;   // only points of a similar depth link up
          var dx = ax - px(b), dy = ay - py(b);
          if (Math.abs(dx) > CONNECT_DIST || Math.abs(dy) > CONNECT_DIST) continue;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < CONNECT_DIST) {
            var al = (1 - d / CONNECT_DIST) * 0.34 * Math.min(a.z, b.z) + 0.25 * Math.max(a.glow, b.glow) * (1 - d / CONNECT_DIST);
            ctx.strokeStyle = 'rgba(' + COLOR + ',' + al.toFixed(3) + ')';
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(px(b), py(b));
            ctx.stroke();
          }
        }
      }
      if (mouse.on) {
        for (var m = 0; m < nodes.length; m++) {
          var n = nodes[m];
          if (n.glow < 0.05) continue;
          ctx.strokeStyle = 'rgba(' + COLOR + ',' + (n.glow * 0.55).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(px(n), py(n));
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
      for (var k = 0; k < nodes.length; k++) {
        var p = nodes[k];
        ctx.beginPath();
        ctx.arc(px(p), py(p), p.r * (1 + p.glow * 0.6), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + COLOR + ',' + Math.min(1, 0.3 + p.z * 0.55 + p.glow * 0.4).toFixed(3) + ')';
        ctx.fill();
      }
    }

    function step() {
      tilt.x += (tilt.tx - tilt.x) * 0.06;
      tilt.y += (tilt.ty - tilt.y) * 0.06;
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var target = 0;
        if (mouse.on) {
          var dx = mouse.x - px(n), dy = mouse.y - py(n);
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < REACH && dist > 0) {
            var t = 1 - dist / REACH;
            target = t;
            // lean in and circle the pointer; push back gently when very close so points never clump
            var pull = dist > 46 ? 0.012 * t * n.z : -0.05 * n.z;
            n.vx += (dx / dist) * pull - (dy / dist) * 0.008 * t;
            n.vy += (dy / dist) * pull + (dx / dist) * 0.008 * t;
          }
        }
        n.glow += (target - n.glow) * 0.12;
        n.vx *= 0.985;
        n.vy *= 0.985;
        var max = MAX_SPEED * (0.6 + n.z * 0.8);
        var spd = Math.sqrt(n.vx * n.vx + n.vy * n.vy);
        if (spd > max) { n.vx = (n.vx / spd) * max; n.vy = (n.vy / spd) * max; }
        if (spd < max * 0.15) { n.vx *= 1.05; n.vy *= 1.05; }
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < -20) n.x += W + 40;
        if (n.x > W + 20) n.x -= W + 40;
        if (n.y < -20) n.y += H + 40;
        if (n.y > H + 20) n.y -= H + 40;
      }
    }

    function running() { return !document.hidden && !prefersReduced && heroVisible && performance.now() < awakeUntil; }

    function tick() {
      if (!running()) { animationFrame = null; return; }
      step();
      draw();
      animationFrame = requestAnimationFrame(tick);
    }

    function updateAnimation() {
      cancelAnimationFrame(animationFrame);
      animationFrame = null;
      if (running()) animationFrame = requestAnimationFrame(tick);
    }

    if (hero) hero.addEventListener('pointermove', function(e) {
      if (e.pointerType === 'touch') return;
      var rect = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - rect.left) * (W / (rect.width || W));
      mouse.y = (e.clientY - rect.top) * (H / (rect.height || H));
      mouse.on = true;
      tilt.tx = -((mouse.x / W) - 0.5) * 2 * DEPTH_SHIFT;
      tilt.ty = -((mouse.y / H) - 0.5) * 2 * DEPTH_SHIFT;
      var wasRunning = animationFrame != null;
      awakeUntil = performance.now() + RUN_MS;
      if (!wasRunning) updateAnimation();
    }, { passive: true });
    if (hero) hero.addEventListener('pointerleave', function() {
      mouse.on = false; mouse.x = -9999; mouse.y = -9999; tilt.tx = 0; tilt.ty = 0;
      awakeUntil = performance.now() + 1200;   // let the glow and shift settle, then rest
      updateAnimation();
    });

    if (hero && 'IntersectionObserver' in window) {
      new IntersectionObserver(function(entries) {
        heroVisible = entries[0].isIntersecting;
        updateAnimation();
      }).observe(hero);
    }

    var prevWidth = window.innerWidth;
    window.addEventListener('resize', function() {
      if (resizeFrame) return;
      resizeFrame = requestAnimationFrame(function() {
        resizeFrame = null;
        resize();
        if (window.innerWidth !== prevWidth) { initNodes(); prevWidth = window.innerWidth; }
        draw();
      });
    }, { passive: true });

    resize();
    initNodes();
    draw();
    document.addEventListener('visibilitychange', updateAnimation);
    motionPreference.addEventListener('change', updateAnimation);
    updateAnimation();
  })();

  // ── 5. DYNAMIC FOOTER YEAR ──────────────────────────────────────
  (function() {
    var el = document.getElementById('footer-year-line');
    if (el) {
      var yr = new Date().getFullYear();
      el.textContent = 'Nikhil · IIT Jodhpur · ' + yr;
    }
  })();


  // ── 6. WRITING POSTS ACCORDION ──────────────────────────────────
  (function() {
    // Expand / collapse writing posts
    document.querySelectorAll('.writing-post-header').forEach(function(header) {
      function toggle() {
        var post = header.closest('.writing-post');
        if (!post) return;
        var isOpen = post.classList.contains('open');

        document.querySelectorAll('.writing-post.open').forEach(function(p) {
          if (p !== post) {
            p.classList.remove('open');
            var h = p.querySelector('.writing-post-header');
            if (h) h.setAttribute('aria-expanded', 'false');
            var b = p.querySelector('.writing-post-body');
            if (b) b.hidden = true;
          }
        });

        post.classList.toggle('open', !isOpen);
        header.setAttribute('aria-expanded', !isOpen ? 'true' : 'false');
        var body = post.querySelector('.writing-post-body');
        if (body) body.hidden = isOpen;
      }

      header.addEventListener('click', toggle);
    });
  })();

  // ── 7. PROJECT CASE STUDY DIALOG ────────────────────
  var PROJECTS = {
    'cognios': {
      name: 'CogniOS',
      sub: 'Linux workload detector · DevLUP Labs SoC · In progress',
      overview: 'CogniOS reads Linux process data from /proc and psutil, then uses an XGBoost model to classify a workload as compute-bound, memory-bound, I/O-bound, or idle. It runs in userspace, so it does not need kernel patches or root access. I also added an Isolation Forest for unusual behavior, a rolling crash log, and a simulator for trying scheduler ideas against recorded traces.',
      timeline: [
        { date: 'Apr 2025', event: 'I joined DevLUP Labs SoC and sketched the first version: workload detection in userspace, with no kernel changes.', milestone: true },
        { date: 'May 2025', event: 'I wrote the /proc and psutil collectors for CPU, memory, I/O, and context-switch data.' },
        { date: 'Jun 2025', event: 'I built a synthetic-data generator and produced about 50,000 labeled samples across four workload classes.' },
        { date: 'Jul 2025', event: 'I trained the XGBoost model, tracked runs in MLflow, and brought inference below 2 ms in my tests.', milestone: true },
        { date: 'Aug 2025', event: 'I added an Isolation Forest and started saving anomaly events in the rolling recorder.' },
        { date: 'Ongoing', event: 'I am building a simulator to compare CFS, EDF, and PPO policies on recorded workloads.', milestone: true },
      ],
      stats: [
        { n: 18, label: 'signals per process' },
        { n: 50000, label: 'generated training samples', approx: true },
        { n: 1.4, dec: 1, label: 'ms per prediction (my tests)' },
      ],
      stack: [
        { label: 'CORE', tags: ['Python', 'C', 'psutil', 'SQLite WAL'] },
        { label: 'ML', tags: ['XGBoost', 'Isolation Forest', 'scikit-learn', 'MLflow'] },
        { label: 'OS', tags: ['Linux', '/proc Telemetry', 'cgroups', 'Docker'] },
        { label: 'LLM', tags: ['Gemma LLM', 'Ollama'] },
      ],
      hurdles: [
        { title: 'Working without root', before: 'Counters that need root', after: '18 signals from /proc and psutil', desc: 'Many useful hardware counters need root access. I limited the model to 18 signals available through /proc and psutil, then smoothed the differences between samples to cut down noise.' },
        { title: 'Keeping inference cheap', before: 'Heavy features, slow prediction', after: 'About 1.4 ms per prediction', desc: 'The detector should not become part of the problem. Trimming features, reusing NumPy arrays, and loading the native XGBoost model brought prediction time to about 1.4 ms in my tests.' },
        { title: 'Making synthetic data less tidy', before: 'Traces too uniform', after: 'Bursts and uneven timing', desc: 'My first generated traces were too uniform, so the model learned patterns that did not look much like real workloads. I added bursts and uneven timing to make the samples less predictable.' },
        { title: 'Keeping crash data readable', desc: 'The recorder writes through a two-file WAL setup, so the last saved state can still be read if the process dies midway through a write.' },
      ],
      links: [
        { label: '↗ GitHub Repo', href: 'https://github.com/NikhByte/CogniOS' },
      ],
    },

    'beamshare': {
      name: 'BeamShare',
      sub: 'File transfer from the terminal to any browser · Personal project · In progress',
      overview: 'BeamShare moves a file from a laptop to any browser that has nothing installed. The sender runs a Go CLI, beam, which embeds a web receiver called Gaze and prints a link and a QR code. The file travels over a direct WebRTC channel when the network allows it, over the local network when both devices share one, and through an encrypted relay when neither works. Large files are written to disk by the browser instead of being held in memory.',
      stats: [
        { n: 3, label: 'transfer paths: WebRTC, LAN, relay' },
        { n: 20.9, dec: 1, label: 'MB idle, measured on loopback' },
        { n: 50, label: 'concurrent downloads in that test' },
      ],
      timeline: [
        { date: 'Jul 2026', event: 'I started the project: a Go CLI that embeds a web receiver, serves the download and shows a QR code in the terminal.', milestone: true },
        { date: 'Jul 2026', event: 'I added resumable transfers, browser storage through OPFS for large files, a browser sender and a local-network fallback.' },
        { date: 'Sep 2026', event: 'I added the relay server with live piping, plus Docker and Vercel deployment.', milestone: true },
        { date: 'Oct 2026', event: 'I hardened it: filename sanitising, frame size limits, key validation, and a QR code drawn in the browser with no third-party calls.' },
        { date: 'Nov 2026', event: 'I added a random session token on every API call, with strict CORS and private-network headers.' },
        { date: 'Dec 2026', event: 'I restored Firefox WebRTC, rate-limited relay registrations, and narrowed the supported scope to sending a file from the CLI to a browser.', milestone: true },
      ],
      stack: [
        { label: 'CORE', tags: ['Go', 'WebRTC (pion)', 'mDNS', 'AES-256-GCM'] },
        { label: 'WEB', tags: ['JavaScript', 'Service Worker', 'OPFS'] },
        { label: 'TEST', tags: ['go test -race', 'Playwright', 'GitHub Actions'] },
        { label: 'DEPLOY', tags: ['Docker', 'Vercel', 'Render'] },
      ],
      hurdles: [
        { title: 'Moving big files without filling memory', desc: 'The receiver streams a download into the browser’s Origin Private File System or through a Service Worker instead of buffering it. Measured on loopback, the CLI used 20.9 MB idle and 20.6 MB after 50 concurrent 1 MB downloads.' },
        { title: 'Getting through locked-down networks', desc: 'Campus and office Wi-Fi often block direct connections, so there are three paths: WebRTC, the local network and the relay. Right now almost every network is reported as NAT, so the CLI picks the relay even when a direct path would work.' },
        { title: 'Keeping the key away from servers', desc: 'The share key travels in the URL fragment, which browsers do not send to a server. Every API call also needs a random 256-bit session token. The local HTTP path is still plain text on the LAN.' },
        { title: 'Proving it on real networks', desc: 'Every test so far runs on loopback: Go race tests, 86 web unit tests and 12 Playwright tests in Chromium. A transfer between two real devices on two real networks is the release gate, and it is still to do.' },
      ],
      links: [
        { label: '↗ GitHub Repo', href: 'https://github.com/NikhByte/BeamShare' },
      ],
    },

    'fate': {
      name: 'FATE',
      sub: 'Full Attention Telemetry Engine · Insomniac Hackathon · Runner-Up · 24 hrs',
      overview: 'FATE is a mobile app our team built in 24 hours at the Insomniac Hackathon. It combines motion, location, ambient sound, communication frequency, app usage, and screen time into a Contextual Attention Score. The app uses Flutter and Android sensors, with a FastAPI backend. We finished as runners-up.',
      timeline: [
        { date: 'Day 1, 8:00 PM', event: 'We formed the team and cut the idea down to phone-only attention tracking with no wearable.', milestone: true },
        { date: 'Day 1, 10:00 PM', event: 'We started the Flutter app and FastAPI backend, then agreed on the request and response shapes.' },
        { date: 'Day 1, 11:30 PM', event: 'We wrote the first weighted version of the attention score.' },
        { date: 'Day 2, 3:00 AM', event: 'I connected the Android sensor layer through Flutter platform channels and started collecting GPS, motion, and usage data.' },
        { date: 'Day 2, 9:00 AM', event: 'The backend was working, and we added short coaching suggestions with Gemini CLI.', milestone: true },
        { date: 'Day 2, 6:00 PM', event: 'We fixed the demo path, recorded the submission, and sent it in before the deadline.', milestone: true },
        { date: 'Day 2, 8:00 PM', event: 'The hackathon ended. FATE placed second.', milestone: false },
      ],
      stack: [
        { label: 'MOBILE', tags: ['Flutter', 'Dart', 'Android'] },
        { label: 'NATIVE', tags: ['Java', 'Platform Channels', 'Android Sensors API'] },
        { label: 'BACK', tags: ['Python', 'FastAPI', 'uvicorn'] },
        { label: 'AI', tags: ['Gemini CLI'] },
      ],
      hurdles: [
        { title: 'Sensors arrive at different speeds', desc: 'Accelerometer data arrived far more often than GPS and app-usage updates. We moved collection into a background isolate and grouped readings into time windows.' },
        { title: 'No time to train a model', desc: 'With only 24 hours, we used a weighted rule-based score instead of pretending we had enough data for a useful model.' },
        { title: 'Android background permissions', desc: 'Android 12 makes background access easy to get wrong. We added a short guide that takes people to the right system settings.' },
      ],
      links: [
        { label: '↗ GitHub Repo', href: 'https://github.com/NikhByte/FATE' },
      ],
    },

    'spark': {
      name: 'SPARK',
      sub: 'Self-hosted Personal Access Remote Kit · DevLUP Labs WoC · 2025',
      overview: 'SPARK is my small homelab on a repurposed Ubuntu machine. CasaOS manages Docker containers for Jellyfin, Nextcloud, and Vaultwarden. The campus network blocks incoming ports, so I use an outbound Cloudflare Tunnel to reach the services remotely.',
      timeline: [
        { date: 'Jan 2025', event: 'I installed Ubuntu Server 24.04, set a local address, added SSH keys, and tightened the firewall.', milestone: true },
        { date: 'Feb 2025', event: 'I added CasaOS and Docker containers for Nextcloud and Jellyfin, with data stored outside the containers.' },
        { date: 'Mar 2025', event: 'I set up cloudflared so I could reach the server through campus NAT without opening ports.', milestone: true },
        { date: 'Apr 2025', event: 'I added Vaultwarden, Prometheus, and Grafana for passwords and basic machine health.' },
        { date: 'Ongoing', event: 'I am adding an Ollama container for local inference on the same machine.', milestone: true },
      ],
      stack: [
        { label: 'HOST', tags: ['Ubuntu Server', 'Linux', 'systemd'] },
        { label: 'ORCH', tags: ['Docker', 'CasaOS', 'Portainer'] },
        { label: 'NET', tags: ['Cloudflare Tunnel', 'Nginx', 'Tailscale'] },
        { label: 'OBS', tags: ['Prometheus', 'Grafana'] },
      ],
      hurdles: [
        { title: 'The campus network blocks incoming ports', desc: 'Port forwarding was not an option, so the server opens its own Cloudflare Tunnel and exposes no inbound port.' },
        { title: 'The local address keeps changing', desc: 'A small systemd script checks the active subnet at boot and updates the Docker bridge when DHCP moves the machine.' },
        { title: 'The hardware runs hot', desc: 'A temperature monitor slows non-essential containers above 80°C, and the CPU governor keeps the old laptop from sitting at full power all day.' },
      ],
      links: [
        { label: '↗ GitHub Repo', href: 'https://github.com/NikhByte/SPARK' },
      ],
    },

    'debateos': {
      name: 'DebateOS',
      sub: 'Three-agent debate demo · Cerebras Hackathon · 24 hrs',
      overview: 'DebateOS puts two Llama 3 70B agents on opposite sides of a motion and gives a third agent the judge role. LangGraph keeps track of turns and context, while Cerebras serves the model at roughly 800 tokens per second. The judge checks the arguments against a simple rubric and picks a winner.',
      timeline: [
        { date: 'Hour 0–3', event: 'I split the graph into three roles: one agent for each side and one judge.', milestone: true },
        { date: 'Hour 3–8', event: 'I connected Llama 3 70B through Cerebras and checked how quickly streamed responses arrived.' },
        { date: 'Hour 8–14', event: 'I built the turn loop in LangGraph and passed the previous arguments into each new response.' },
        { date: 'Hour 14–20', event: 'The agents kept agreeing with each other, so I tightened their prompts and wrote a two-step judging rubric.', milestone: true },
        { date: 'Hour 20–24', event: 'I built the web interface, tested long debates, and submitted the demo.', milestone: true },
      ],
      stack: [
        { label: 'AGENT', tags: ['LangGraph', 'LangChain'] },
        { label: 'LLM', tags: ['Llama 3 70B', 'Cerebras API'] },
        { label: 'BACK', tags: ['Node.js', 'Express'] },
        { label: 'UI', tags: ['HTML5', 'CSS3', 'Vanilla JS'] },
      ],
      hurdles: [
        { title: 'The debaters kept agreeing', desc: 'The base model often softened its position after a rebuttal. I made each role more explicit and penalized unsupported concessions in the prompt.' },
        { title: 'The judge kept calling it a draw', desc: 'A single scoring prompt produced almost identical scores. I split judging into two passes: find weaknesses first, then apply the weighted rubric.' },
        { title: 'Long debates filled the context window', desc: 'I kept the opening claims and latest rebuttals, then summarized the middle rounds once the transcript grew too large.' },
      ],
      links: [
        { label: '↗ GitHub Repo', href: 'https://github.com/NikhByte/DebateOS' },
      ],
    },

    'aerowse': {
      name: 'AeroWSE',
      sub: '3D drone-swarm demo · Cerebras Hackathon · 24 hrs',
      overview: 'AeroWSE is a Three.js drone-swarm demo I built during the Cerebras Hackathon. More than 50 drones follow a Boids simulation, while Gemma 4 31B turns plain-language commands into target positions. The demo supports four commands: Patrol, Intercept, Scatter, and Regroup.',
      timeline: [
        { date: 'Hour 0–4', event: 'I set up the Three.js scene, made a low-poly drone, and added the camera controls.', milestone: true },
        { date: 'Hour 4–10', event: 'I wrote the separation, alignment, and cohesion rules, then tuned the weights until the swarm stopped looking random.' },
        { date: 'Hour 10–16', event: 'I connected Gemma 4 31B through Cerebras and converted its command output into target vectors.', milestone: true },
        { date: 'Hour 16–21', event: 'Rendering each drone separately dropped the frame rate, so I moved the swarm to one InstancedMesh draw call.' },
        { date: 'Hour 21–24', event: 'I added Patrol, Intercept, Scatter, and Regroup, recorded the demo, and submitted it.', milestone: true },
      ],
      stack: [
        { label: '3D', tags: ['Three.js', 'WebGL', 'GLSL'] },
        { label: 'AI', tags: ['Gemma 4 31B', 'Cerebras API'] },
        { label: 'BACK', tags: ['Node.js', 'Express'] },
        { label: 'ALGO', tags: ['Boids Simulation', 'Vector Math'] },
      ],
      hurdles: [
        { title: 'Fifty separate meshes were too slow', desc: 'The first version fell to about 12 fps. InstancedMesh let me update all drone matrices while drawing the swarm in one call, which brought it back to 60 fps.' },
        { title: 'The model returns words, not vectors', desc: 'The physics loop needs coordinates and force weights. I constrained the response to JSON and kept a fallback target for malformed output.' },
        { title: 'Commands take time to parse', desc: 'The swarm enters a simple waiting state as soon as a command arrives, then switches to the new target when the model response is ready.' },
      ],
      links: [
        { label: '↗ GitHub Repo', href: 'https://github.com/NikhByte/AeroWSE' },
      ],
    },

    'credo': {
      name: 'Credo',
      sub: 'Task manager · Bootup Hackathon · Top 5 Finalist',
      overview: 'Credo is a task manager our team built at the Bootup Hackathon, where we reached the top five. It has a Node.js backend, SQLite storage, category filters, and keyboard navigation. We used generated interface fragments early on, then rewrote the layout and styles into one consistent system.',
      timeline: [
        { date: 'Day 1, morning', event: 'We formed Team Elite Coders and agreed to focus on fast task entry, categories, and reliable storage.', milestone: true },
        { date: 'Day 1, afternoon', event: 'We started the Node.js backend and designed the SQLite tables.' },
        { date: 'Day 1, evening', event: 'We pulled the early generated UI fragments into one layout and one set of CSS tokens.' },
        { date: 'Day 2, morning', event: 'We added keyboard navigation, category filters, and a queue for SQLite writes.', milestone: true },
        { date: 'Day 2, afternoon', event: 'We fixed the demo, presented it, and finished in the top five.', milestone: true },
      ],
      stack: [
        { label: 'FRONT', tags: ['HTML5', 'CSS3', 'JavaScript'] },
        { label: 'BACK', tags: ['Node.js', 'Express', 'SQLite'] },
        { label: 'PROCESS', tags: ['Generated prototype', 'CSS cleanup'] },
      ],
      hurdles: [
        { title: 'The early UI did not fit together', desc: 'Generated components came with different spacing and styling. We kept the useful pieces and moved everything onto the same CSS variables.' },
        { title: 'SQLite locked under quick repeated writes', desc: 'Several asynchronous requests could write at once. We added a small queue and ran the better-sqlite3 transactions one at a time.' },
        { title: 'We had more ideas than time', desc: 'On the second morning we dropped the calendar work and spent the remaining hours making the main task flow dependable.' },
      ],
      links: [
        { label: '↗ GitHub Repo', href: 'https://github.com/NikhByte/Credo' },
      ],
    },
  };

  var overlay = document.getElementById('proj-overlay');
  var overlayBody = document.getElementById('proj-overlay-body');
  var overlayTitle = document.getElementById('proj-overlay-title');
  var overlaySub = document.getElementById('proj-overlay-sub');
  var closeBtn = document.getElementById('proj-overlay-close');
  var lastFocus = null;

  function renderStack(groups) {
    return '<div class="proj-stack-groups">' + groups.map(function(g) {
      return '<div class="proj-stack-row">' +
        '<h4 class="proj-stack-label">' + g.label + '</h4>' +
        '<div class="tag-list">' + g.tags.map(function(t) {
          return '<span class="tag">' + t + '</span>';
        }).join('') + '</div>' +
      '</div>';
    }).join('') + '</div>';
  }

  function renderTimeline(items) {
    return '<div class="proj-timeline" data-timeline>' + items.map(function(item) {
      return '<div class="proj-timeline-item' + (item.milestone ? ' milestone' : '') + '">' +
        '<p class="proj-tl-date">' + item.date + '</p>' +
        '<p class="proj-tl-event">' + item.event + '</p>' +
      '</div>';
    }).join('') + '</div>';
  }

  function renderHurdles(hurdles) {
    return '<div class="proj-hurdle-list">' + hurdles.map(function(h, i) {
      var id = 'hurdle-' + i;
      return '<div class="proj-hurdle' + (i === 0 ? ' open' : '') + '">' +
        '<button type="button" class="proj-hurdle-head" aria-expanded="' + (i === 0) + '" aria-controls="' + id + '">' +
          '<span class="proj-hurdle-title">' + h.title + '</span><span class="proj-hurdle-x" aria-hidden="true">+</span></button>' +
        '<div class="proj-hurdle-body" id="' + id + '"><div>' +
          (h.before ? '<div class="proj-vs"><span class="bad">Before: ' + h.before + '</span><span class="good">After: ' + h.after + '</span></div>' : '') +
          '<p class="proj-hurdle-desc">' + h.desc + '</p>' +
        '</div></div>' +
      '</div>';
    }).join('') + '</div>';
  }

  function renderStats(stats) {
    if (!stats) return '';
    return '<div class="proj-stats">' + stats.map(function(x) {
      return '<div class="proj-stat"><strong data-n="' + x.n + '" data-dec="' + (x.dec || 0) + '">' + (x.approx ? '~' : '') + x.n.toLocaleString('en-US') + '</strong><span>' + x.label + '</span></div>';
    }).join('') + '</div>';
  }

  var dialogTriggers = document.querySelectorAll('.case-study-trigger');
  dialogTriggers.forEach(function(trigger) {
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', 'proj-overlay');
    trigger.setAttribute('aria-expanded', 'false');
  });

  var csCleanup = null;
  function wireCaseStudy() {
    if (csCleanup) csCleanup();
    var calm = motionPreference.matches;
    var header = overlay.querySelector('.proj-overlay-header');
    overlayBody.style.setProperty('--hdr', (header ? header.offsetHeight : 140) + 'px');
    var links = overlayBody.querySelectorAll('.proj-cs-link');
    var tl = overlayBody.querySelector('[data-timeline]');
    var items = tl ? Array.prototype.slice.call(tl.children) : [];
    var stats = overlayBody.querySelectorAll('.proj-stat strong');
    var counted = false;
    function count() {
      if (counted) return; counted = true;
      stats.forEach(function(el) {
        var t = +el.dataset.n, d = +el.dataset.dec, pre = el.textContent.charAt(0) === '~' ? '~' : '', st = performance.now();
        (function f(now) {
          var k = Math.min(1, (now - st) / 1400), v = t * (1 - Math.pow(1 - k, 4));
          el.textContent = pre + (d ? v.toFixed(d) : Math.round(v).toLocaleString('en-US'));
          if (k < 1) requestAnimationFrame(f);
        })(st);
      });
    }
    function spy() {
      var vis = overlay.clientHeight, cur = 0;
      links.forEach(function(l, i) {
        var sec = overlayBody.querySelector('#' + l.dataset.to);
        if (sec && sec.getBoundingClientRect().top < vis * 0.45) cur = i;
      });
      links.forEach(function(l, i) { l.classList.toggle('on', i === cur); });
      var bar = overlayBody.querySelector('.proj-cs-prog b');
      var max = overlay.scrollHeight - overlay.clientHeight;
      if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, overlay.scrollTop / max) : 0) + ')';
      if (tl) {
        var r = tl.getBoundingClientRect(), p = Math.min(1, Math.max(0, (vis * 0.7 - r.top) / r.height));
        tl.style.setProperty('--tl', p.toFixed(3));
        items.forEach(function(it, i) { it.classList.toggle('on', p >= i / items.length + 0.03); });
      }
      var st = overlayBody.querySelector('.proj-stats');
      if (st && st.getBoundingClientRect().top < vis * 0.9) count();
    }
    if (calm) { items.forEach(function(it) { it.classList.add('on'); }); if (tl) tl.style.setProperty('--tl', '1'); counted = true; }
    var ticking = false;
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(function() { ticking = false; spy(); }); } }
    overlay.addEventListener('scroll', onScroll, { passive: true });
    links.forEach(function(l) {
      l.addEventListener('click', function() {
        var sec = overlayBody.querySelector('#' + l.dataset.to);
        if (sec) overlay.scrollTo({ top: sec.offsetTop - (header ? header.offsetHeight : 0) + overlayBody.offsetTop - 8, behavior: calm ? 'auto' : 'smooth' });
      });
    });
    overlayBody.querySelectorAll('.proj-hurdle-head').forEach(function(b) {
      b.addEventListener('click', function() {
        var o = b.parentElement.classList.toggle('open');
        b.setAttribute('aria-expanded', String(o));
      });
    });
    csCleanup = function() { overlay.removeEventListener('scroll', onScroll); csCleanup = null; };
    spy();
  }

  function openOverlay(projectId) {
    var p = PROJECTS[projectId];
    if (!p || !overlay) return;

    lastFocus = document.activeElement;
    dialogTriggers.forEach(function(trigger) {
      trigger.setAttribute('aria-expanded', String(trigger === lastFocus || trigger.contains(lastFocus)));
    });
    if (overlayTitle) overlayTitle.textContent = p.name;
    if (overlaySub) overlaySub.textContent = p.sub;

    if (overlayBody) {
      var sections = [
        ['short', 'The short version', '<p class="proj-overview">' + p.overview + '</p>' + renderStats(p.stats)],
        ['build', 'Build notes', renderTimeline(p.timeline)],
        ['stack', 'Tools and structure', renderStack(p.stack)],
        ['problems', 'Problems I worked through', renderHurdles(p.hurdles)],
        ['links', 'Links', '<div class="proj-link-row">' + p.links.map(function(l) {
          return '<a href="' + l.href + '" class="proj-ext-link" target="_blank" rel="noopener noreferrer">' + l.label + '</a>';
        }).join('') + '</div>']
      ];
      overlayBody.innerHTML =
        '<nav class="proj-cs-nav" aria-label="Case study sections"><div class="proj-cs-prog"><b></b></div>' +
          sections.map(function(x, i) { return '<button type="button" class="proj-cs-link' + (i === 0 ? ' on' : '') + '" data-to="cs-' + x[0] + '">' + x[1] + '</button>'; }).join('') +
        '</nav>' +
        '<div class="proj-cs-main">' + sections.map(function(x) {
          return '<div class="proj-section" id="cs-' + x[0] + '"><h3 class="proj-section-label">' + x[1] + '</h3>' + x[2] + '</div>';
        }).join('') + '</div>';
      overlay.scrollTop = 0;
      wireCaseStudy();
    }

    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    overlay.inert = false;
    setDialogBackground(overlay, true);
    document.body.style.overflow = 'hidden';
    if (closeBtn) closeBtn.focus();
  }

  function closeOverlay() {
    if (!overlay) return;
    overlay.classList.remove('open');
    dialogTriggers.forEach(function(trigger) { trigger.setAttribute('aria-expanded', 'false'); });
    overlay.setAttribute('aria-hidden', 'true');
    overlay.inert = true;
    setDialogBackground(overlay, false);
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  if (closeBtn) closeBtn.addEventListener('click', closeOverlay);

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && overlay && overlay.classList.contains('open')) {
      e.stopImmediatePropagation();
      closeOverlay();
    }
  });

  if (overlay) {
    overlay.addEventListener('click', function(e) {
      if (e.target === overlay) closeOverlay();
    });
  }

  // Prevent project link clicks from opening the modal
  document.querySelectorAll('.project-links a').forEach(function(el) {
    el.addEventListener('click', function(e) {
      e.stopPropagation();
    });
  });

  document.querySelectorAll('.case-study-trigger').forEach(function(button) {
    button.addEventListener('click', function() {
      openOverlay(button.closest('[data-pid]').getAttribute('data-pid'));
    });
  });


  // ── 8. CLOSING CTA CTA SMOOTH SCROLL & FORM FOCUS ───────────────
  (function() {
    var oppBtn = document.getElementById('opportunity-cta');
    var form = document.getElementById('contact-form');
    var nameInput = document.getElementById('cf-name');
    if (!oppBtn || !form) return;

    oppBtn.addEventListener('click', function(e) {
      e.preventDefault();
      var formCard = form.closest('.contact-form-card');
      if (formCard) {
        formCard.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'center' });
        formCard.style.boxShadow = '0 0 0 2px var(--accent)';
        setTimeout(function() {
          formCard.style.boxShadow = '';
        }, 1200);
      }
      if (nameInput) {
        setTimeout(function() { nameInput.focus(); }, 400);
      }
    });
  })();

  // ── 9. CONTACT FORM (Formspree AJAX) ────────────────────────────
  (function() {
    var form    = document.getElementById('contact-form');
    var btn     = document.getElementById('cf-submit');
    var btnLbl  = document.getElementById('cf-btn-label');
    var status  = document.getElementById('cf-status');
    if (!form) return;
    var fields = Array.from(form.querySelectorAll('.form-input'));

    var ENDPOINT = 'https://formspree.io/f/xeajzddb';

    function fieldLabel(input) {
      var label = form.querySelector('label[for="' + input.id + '"]');
      return label ? label.textContent.replace('*', '').trim() : 'This field';
    }

    function setFieldError(input, message) {
      var error = document.getElementById(input.id + '-error');
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
      if (error) error.textContent = message || '';
    }

    function validationMessage(input) {
      if (!input.value.trim()) return fieldLabel(input) + ' is required.';
      if (input.validity.typeMismatch) return 'Enter a valid email address.';
      return '';
    }

    fields.forEach(function(input) {
      input.addEventListener('invalid', function(e) {
        e.preventDefault();
        var isFirstInvalid = !form.querySelector('.form-input[aria-invalid="true"]');
        setFieldError(input, validationMessage(input));
        if (status) {
          status.className = 'form-status error';
          status.textContent = 'Please correct the highlighted fields.';
        }
        if (isFirstInvalid) setTimeout(function() { input.focus(); }, 0);
      });
      input.addEventListener('input', function() {
        if (input.getAttribute('aria-invalid') === 'true') {
          setFieldError(input, validationMessage(input));
          if (!form.querySelector('.form-input[aria-invalid="true"]') && status) {
            status.className = 'form-status';
            status.textContent = '';
          }
        }
      });
    });

    function setState(state) {
      if (btn) btn.disabled = (state === 'loading');
      if (status) status.className = 'form-status ' + state;
      if (state === 'loading') {
        if (btnLbl) btnLbl.textContent = 'Sending…';
        if (status) status.textContent = '';
      } else if (state === 'success') {
        if (btnLbl) btnLbl.textContent = 'Send message';
        if (status) status.textContent = 'Message sent. Thanks for getting in touch.';
        form.reset();
        fields.forEach(function(input) { setFieldError(input, ''); });
      } else if (state === 'error') {
        if (btnLbl) btnLbl.textContent = 'Send message';
        if (status) status.textContent = 'Message could not be sent. Please try again or email nikhil010407@gmail.com.';
      } else {
        if (btnLbl) btnLbl.textContent = 'Send message';
        if (status) status.textContent = '';
      }
    }

    form.addEventListener('submit', function(e) {
      e.preventDefault();

      var nameInput = form.querySelector('#cf-name');
      var emailInput = form.querySelector('#cf-email');
      var msgInput = form.querySelector('#cf-message');

      var name  = nameInput ? nameInput.value.trim() : '';
      var email = emailInput ? emailInput.value.trim() : '';
      var msg   = msgInput ? msgInput.value.trim() : '';

      if (!name || !email || !msg) {
        fields.forEach(function(input) { setFieldError(input, validationMessage(input)); });
        if (status) {
          status.className = 'form-status error';
          status.textContent = 'Please correct the highlighted fields.';
        }
        if (!name && nameInput) nameInput.focus();
        else if (!email && emailInput) emailInput.focus();
        else if (!msg && msgInput) msgInput.focus();
        return;
      }

      if (!form.reportValidity() || btn.disabled) return;
      setState('loading');

      fetch(ENDPOINT, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name: name, email: email, message: msg })
      })
      .then(function(res) {
        if (res.ok) {
          setState('success');
        } else {
          setState('error');
        }
      })
      .catch(function() {
        setState('error');
      });
    });
  })();

  /* Shared project motion: one layer for every project story and card.
     1. rail: a hairline beside the pinned story fills as you scroll through #projects
     2. reveal: each project block eases in once, the first time it is on screen
     3. scrub: moving the pointer across a project's window scrubs its animation
     Nothing runs under reduced motion, and without script everything simply shows. */
  (function projectMotion() {
    if (motionPreference.matches || !('IntersectionObserver' in window)) return;
    var root = document.documentElement;

    // 1. rail
    var pinned = document.querySelector('#projects[data-moment="pinned-chapters"]');
    if (pinned) {
      var ticking = false;
      var update = function () {
        ticking = false;
        var r = pinned.getBoundingClientRect();
        var span = Math.max(1, r.height - innerHeight);
        var p = Math.min(1, Math.max(0, -r.top / span));
        pinned.style.setProperty('--rail', p.toFixed(3));
      };
      addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
      addEventListener('resize', update);
      update();
    }

    // 2. reveal once
    var targets = document.querySelectorAll('#beamshare .beam-copy, #beamshare .beam-visual, #builds .project-card');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        io.unobserve(el);
        requestAnimationFrame(function () { el.classList.add('is-in'); });
        setTimeout(function () { el.classList.remove('pm-reveal', 'is-in'); el.style.removeProperty('--pm-i'); }, 1400);
      });
    }, { threshold: 0.15 });
    targets.forEach(function (el, i) {
      var r = el.getBoundingClientRect();
      if (r.top < innerHeight * 0.9 && r.bottom > 0) return;   // already on screen: leave it
      el.style.setProperty('--pm-i', String(i % 3));
      el.classList.add('pm-reveal');
      io.observe(el);
    });

    // A + C: story visuals play when they come into view (the pinned step opening, or the rest layout on screen)
    function countUp(el, ms) {
      var m = el.textContent.match(/^([\d.]+)(.*)$/);
      if (!m) return;
      var t = parseFloat(m[1]), dec = (m[1].split('.')[1] || '').length, suf = m[2], st = performance.now();
      (function f(now) {
        var k = Math.min(1, (now - st) / ms);
        el.textContent = (t * (1 - Math.pow(1 - k, 3))).toFixed(dec) + suf;
        if (k < 1) requestAnimationFrame(f);
      })(st);
    }
    function play(vis) {
      vis.querySelectorAll('.story-row .num').forEach(function (n, i) { setTimeout(function () { countUp(n, 900); }, i * 180); });
      vis.querySelectorAll('.story-class em').forEach(function (n) { countUp(n, 1100); });
      var rows = vis.querySelector('.story-rows');
      if (rows) { rows.classList.remove('is-scanning'); void rows.offsetWidth; rows.classList.add('is-scanning'); }
    }
    var seen = new WeakSet();
    var playIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && (!v.classList.contains('mo-pc__visual') || v.classList.contains('is-on')) && !v.classList.contains('is-played')) {
          v.classList.add('is-played'); play(v);
        }
        if ((!e.isIntersecting || (v.classList.contains('mo-pc__visual') && !v.classList.contains('is-on'))) && v.classList.contains('is-played')) v.classList.remove('is-played');
      });
    }, { threshold: 0.5 });
    document.querySelectorAll('.story-visual').forEach(function (v) {
      playIO.observe(v);
      new MutationObserver(function () {
        if (v.classList.contains('is-on') && !v.classList.contains('is-played')) { v.classList.add('is-played'); play(v); }
        else if (!v.classList.contains('is-on') && v.classList.contains('mo-pc__visual') && v.classList.contains('is-played')) v.classList.remove('is-played');
      }).observe(v, { attributes: true, attributeFilter: ['class'] });
      // C: hover a process to read the raw fields it came from
      var rowsEl = v.querySelectorAll('.story-row');
      if (rowsEl.length) {
        var tip = document.createElement('div');
        tip.className = 'story-raw'; tip.setAttribute('aria-hidden', 'true');
        v.append(tip);
        rowsEl.forEach(function (row) {
          row.addEventListener('pointerenter', function () {
            var name = row.querySelector('b').textContent, pid = row.querySelector('small').textContent.replace('pid ', ''), cpu = row.querySelector('.num').textContent;
            tip.innerHTML = '<b>/proc/' + pid + '/stat</b><br>comm ' + name + '<br>cpu ' + cpu;
            tip.classList.add('show');
          });
          row.addEventListener('pointermove', function (e) {
            var r = v.getBoundingClientRect();
            tip.style.left = Math.min(r.width - 190, e.clientX - r.left + 14) + 'px';
            tip.style.top = (e.clientY - r.top + 14) + 'px';
          });
          row.addEventListener('pointerleave', function () { tip.classList.remove('show'); });
        });
      }
      // E: depth: the window leans toward the pointer, its body a layer above
      v.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var r = v.getBoundingClientRect();
        v.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 10).toFixed(2) + 'deg');
        v.style.setProperty('--rx', ((0.5 - (e.clientY - r.top) / r.height) * 8).toFixed(2) + 'deg');
      });
      v.addEventListener('pointerleave', function () { v.style.removeProperty('--ry'); v.style.removeProperty('--rx'); });
    });

    // 3. scrub
    document.querySelectorAll('.story-visual, .beam-visual').forEach(function (el) {
      el.querySelectorAll('.story-bars i').forEach(function (b, i) { b.style.setProperty('--i', String(i)); });
      el.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var r = el.getBoundingClientRect();
        var x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        el.style.setProperty('--scrub', x.toFixed(3));
        el.classList.add('is-scrub');
      });
      el.addEventListener('pointerleave', function () { el.classList.remove('is-scrub'); el.style.removeProperty('--scrub'); });
    });
  })();

})();
