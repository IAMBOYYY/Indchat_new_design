/**
 * IndChat shared waitlist handler and unobtrusive concept switcher.
 */
(function () {
  function bindWaitlistForms() {
    document.querySelectorAll('[data-waitlist-form]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = form.querySelector('input[type="email"]');
        var hp = form.querySelector('.hp-field');
        var note = form.parentElement.querySelector('[data-waitlist-note]');
        var btn = form.querySelector('button[type="submit"]');
        if (!input || !btn) return;
        if (hp && hp.value) return;

        var email = input.value.trim();
        if (!/^\S+@\S+\.\S+$/.test(email)) {
          form.classList.add('is-invalid');
          if (note) note.textContent = 'Please enter a valid work or personal email address.';
          input.focus();
          return;
        }

        form.classList.remove('is-invalid');
        var originalLabel = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Reserving...';

        fetch('/api/waitlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email })
        })
          .then(function (res) {
            if (res.ok) {
              sessionStorage.setItem('indchat_email', email);
              window.location.href = 'reserved.html';
              return;
            }
            return res.json().catch(function () { return {}; }).then(function (data) {
              if (res.status === 400 || res.status === 429) {
                throw new Error(data.error === 'rate_limited'
                  ? 'Too many attempts. Please wait a minute and try again.'
                  : 'Please enter a valid email address.');
              }
              /* Static preview fallback when /api/waitlist backend is not wired yet */
              sessionStorage.setItem('indchat_email', email);
              if (note) {
                note.innerHTML = 'Preview mode: seat queued for <strong>' +
                  email.replace(/[<>&"]/g, '') +
                  '</strong> — <a href="reserved.html" style="text-decoration:underline;color:inherit;">open confirmation view</a>.';
              }
              btn.textContent = 'Seat queued';
              setTimeout(function () {
                btn.disabled = false;
                btn.textContent = originalLabel;
              }, 2600);
            });
          })
          .catch(function (err) {
            if (err && err.message && err.message !== 'Failed to fetch') {
              if (note) note.textContent = err.message;
              btn.disabled = false;
              btn.textContent = originalLabel;
              return;
            }
            sessionStorage.setItem('indchat_email', email);
            if (note) {
              note.innerHTML = 'Preview mode: seat queued for <strong>' +
                email.replace(/[<>&"]/g, '') +
                '</strong> — <a href="reserved.html" style="text-decoration:underline;color:inherit;">open confirmation view</a>.';
            }
            btn.textContent = 'Seat queued';
            setTimeout(function () {
              btn.disabled = false;
              btn.textContent = originalLabel;
            }, 2600);
          });
      });
    });
  }

  function mountDesignSwitcher() {
    var active = document.documentElement.getAttribute('data-design') || '1';
    var items = [
      { id: '1', href: 'index.html', label: '01', title: 'Vercel Precision + 3D GLSL Mesh & Git-DAG' },
      { id: '2', href: 'index2.html', label: '02', title: 'Obsidian Hardware PCB Kernel & Telemetry' },
      { id: '3', href: 'index3.html', label: '03', title: 'Swiss Editorial + 3D Topographic Plates' },
      { id: '4', href: 'index4.html', label: '04', title: 'Spatial Glass OS + 3D Exploded Stack' },
      { id: '5', href: 'index5.html', label: '05', title: 'Cyber-Kinetic Terminal + 3D Particle Field' }
    ];

    var style = document.createElement('style');
    style.textContent = [
      '.ic-switcher{position:fixed;right:16px;bottom:16px;z-index:9999;display:flex;align-items:center;gap:4px;padding:5px 7px;border-radius:999px;background:rgba(17,17,17,0.88);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,0.14);box-shadow:0 10px 30px rgba(0,0,0,0.35);font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,monospace;font-size:11px;line-height:1;color:#a1a1aa;}',
      '.ic-switcher-tag{padding:0 6px 0 4px;letter-spacing:0.06em;text-transform:uppercase;color:#d4d4d8;user-select:none;}',
      '.ic-switcher a{display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:24px;padding:0 7px;border-radius:999px;color:#a1a1aa;text-decoration:none;transition:background 140ms ease,color 140ms ease;}',
      '.ic-switcher a:hover{color:#ffffff;background:rgba(255,255,255,0.12);}',
      '.ic-switcher a.is-active{background:#ffffff;color:#111111;font-weight:600;}',
      '@media (max-width:600px){.ic-switcher{right:10px;bottom:10px;padding:4px 6px;}.ic-switcher-tag{display:none;}}'
    ].join('');
    document.head.appendChild(style);

    var nav = document.createElement('nav');
    nav.className = 'ic-switcher';
    nav.setAttribute('aria-label', 'Landing page concepts');

    var tag = document.createElement('span');
    tag.className = 'ic-switcher-tag';
    tag.textContent = 'Concept';
    nav.appendChild(tag);

    items.forEach(function (item) {
      var a = document.createElement('a');
      a.href = item.href;
      a.textContent = item.label;
      a.title = item.title;
      if (item.id === active) a.className = 'is-active';
      nav.appendChild(a);
    });

    document.body.appendChild(nav);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      bindWaitlistForms();
      mountDesignSwitcher();
    });
  } else {
    bindWaitlistForms();
    mountDesignSwitcher();
  }
})();
