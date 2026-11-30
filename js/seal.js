(function() {
  var container = document.querySelector('.goshuin-visual');
  if (!container) return;

  var walkData = {
    route: [
      {lat:42.8782,lon:-8.5448,alt:280},{lat:42.8810,lon:-8.5405,alt:310},
      {lat:42.8835,lon:-8.5380,alt:340},{lat:42.8860,lon:-8.5355,alt:370},
      {lat:42.8880,lon:-8.5330,alt:395},{lat:42.8895,lon:-8.5300,alt:410},
      {lat:42.8910,lon:-8.5270,alt:390},{lat:42.8930,lon:-8.5240,alt:365},
      {lat:42.8950,lon:-8.5210,alt:345},{lat:42.8970,lon:-8.5185,alt:330},
      {lat:42.8985,lon:-8.5160,alt:310},{lat:42.8806,lon:-8.5446,alt:235}
    ],
    distance: 8200,
    activeDuration: 6300,
    meditateDuration: 900,
    talkDuration: 480,
    startDate: '2026-03-20T07:00:00Z',
    mark: 'peaceful'
  };

  async function computeHash(data) {
    var encoded = new TextEncoder().encode(window.SealCore.hashInput(data));
    var hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
    var hashArray = new Uint8Array(hashBuffer);
    return Array.from(hashArray).map(function(b) { return b.toString(16).padStart(2,'0'); }).join('');
  }

  async function renderSeal() {
    var hash = await computeHash(walkData);
    var shadow = getComputedStyle(document.body).getPropertyValue('--parchment-secondary').trim() || '#EDE6D8';
    var moon = (window.Moon && typeof window.Moon.getMoonPhase === 'function')
      ? { phase: window.Moon.getMoonPhase(new Date()), shadow: shadow } : null;
    var svg = window.SealCore.svg(walkData, hash, { idPrefix: 'seal', moon: moon });
    container.innerHTML = svg + '<p class="seal-hash"><span class="seal-hash-label">SHA-256</span> <span class="seal-hash-value">'+hash+'</span></p>';

    var svgEl = container.querySelector('.seal-svg');
    var strokes = svgEl.querySelectorAll('circle[stroke], line, polygon');
    var dots = svgEl.querySelectorAll('circle[fill]:not([stroke])');

    strokes.forEach(function(el, i) {
      var len = el.tagName === 'circle' ? 2 * Math.PI * parseFloat(el.getAttribute('r')) :
                el.tagName === 'line' ? Math.hypot(
                  parseFloat(el.getAttribute('x2')) - parseFloat(el.getAttribute('x1')),
                  parseFloat(el.getAttribute('y2')) - parseFloat(el.getAttribute('y1'))
                ) : 800;
      el.style.strokeDasharray = len;
      el.style.strokeDashoffset = len;
      el.style.transition = 'stroke-dashoffset ' + (1.2 + i * 0.15) + 's ease ' + (i * 0.18) + 's';
    });

    dots.forEach(function(el, i) {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.8s ease ' + (strokes.length * 0.18 + i * 0.12) + 's';
    });

    var hashEl = container.querySelector('.seal-hash');
    if (hashEl) {
      hashEl.style.opacity = '0';
      hashEl.style.transition = 'opacity 1s ease ' + (strokes.length * 0.18 + dots.length * 0.12) + 's';
    }

    var observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          strokes.forEach(function(el) { el.style.strokeDashoffset = '0'; });
          dots.forEach(function(el) { el.style.opacity = el.getAttribute('opacity') || '0.35'; });
          if (hashEl) hashEl.style.opacity = '1';
          observer.disconnect();
        }
      });
    }, { threshold: 0.3 });
    observer.observe(svgEl);

    var tip = document.createElement('div');
    tip.className = 'seal-tooltip';
    container.style.position = 'relative';
    container.appendChild(tip);

    svgEl.querySelectorAll('.seal-el').forEach(function(el) {
      el.style.cursor = 'pointer';
      el.style.pointerEvents = 'stroke';
      el.addEventListener('mouseenter', function(e) {
        tip.textContent = el.getAttribute('data-seal-tip');
        tip.classList.add('visible');
      });
      el.addEventListener('mouseleave', function() {
        tip.classList.remove('visible');
      });
    });
  }

  renderSeal();
})();
