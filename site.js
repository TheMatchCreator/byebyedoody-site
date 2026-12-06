document.addEventListener('DOMContentLoaded',()=>{document.querySelectorAll('[data-year]').forEach(el=>el.textContent=new Date().getFullYear());const toggle=document.querySelector('.menu-toggle');const nav=document.querySelector('.nav');if(toggle&&nav){toggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'✕':'☰';});}document.querySelectorAll('[data-lead-form]').forEach(form=>{form.addEventListener('submit',async event=>{event.preventDefault();const status=form.querySelector('.form-status');const button=form.querySelector('button[type="submit"]');if(!form.reportValidity())return;const data=Object.fromEntries(new FormData(form).entries());if(data.consent!=='yes'){status.textContent='Please check the contact permission box before submitting.';return;}button.disabled=true;button.textContent='Sending…';status.textContent='';try{const response=await fetch('/api/lead',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const result=await response.json().catch(()=>({}));if(!response.ok){const detail=result.deliveryCode?' (Reference: '+String(result.deliveryCode).replace(/[^a-zA-Z0-9_-]/g,'').slice(0,80)+')':'';throw new Error((result.error||'We could not send your request right now.')+detail);}form.reset();status.textContent='Thanks! Your request was submitted. We will follow up using the contact details you provided.';status.style.color='#28623d';}catch(error){status.replaceChildren();const message=document.createElement('p');message.textContent='The automatic email service is unavailable. You can still send your quote request directly using your email app:';status.appendChild(message);const subject='ByeByeDoody website: '+(data.formType||'New inquiry');const fields=[['Form',data.formType],['Name',data.name],['Email',data.email],['Phone',data.phone],['ZIP',data.zip],['Dogs',data.dogs],['Yard size',data.yardSize],['Service',data.service],['Message',data.message]];const body=fields.map(([label,value])=>label+': '+(value||'Not provided')).join('\\n');const link=document.createElement('a');link.href='mailto:byebyedoody123@aol.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);link.textContent='Open email to send your quote request';link.className='button button-dark';link.style.display='inline-block';link.style.marginTop='8px';status.appendChild(link);const note=document.createElement('p');note.textContent='Your request is not sent until you open your email app and press Send.';status.appendChild(note);status.style.color='#a33';}finally{button.disabled=false;const original=form.querySelector('input[name="formType"]')?.value||'';button.textContent=original==='Quote request'?'Send quote request':original==='Marketplace customer service inquiry'?'Send service inquiry':original==='Business partnership'?'Send inquiry':(original==='Work interest'||original==='Independent provider interest')?'Submit interest':'Send message';}});});});
/* Referral links: www.byebyedoody.com/?ref=CODE gives a friend $10 off their first cleanup. */
(function () {
  try {
    var p = new URLSearchParams(location.search), ref = (p.get("ref") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
    if (ref.length >= 4) { localStorage.setItem("bbd_ref", ref); }
    var saved = localStorage.getItem("bbd_ref");
    if (saved && location.pathname.indexOf("/app") !== 0) {
      document.addEventListener("DOMContentLoaded", function () {
        var b = document.createElement("div");
        b.setAttribute("role", "status");
        b.style.cssText = "background:#c9e5a5;color:#173d31;text-align:center;padding:10px 16px;font:700 15px 'DM Sans',Arial,sans-serif";
        b.innerHTML = '🎁 You’ve got $10 off your first cleanup! <a href="/app/" style="color:#173d31;text-decoration:underline">Book now</a>';
        document.body.insertBefore(b, document.body.firstChild);
      });
    }
  } catch (e) {}
})();

// Installable app (2026-12-04): register the service worker and power the "Install the app" button.
(function () {
  try {
    if ("serviceWorker" in navigator && location.protocol === "https:") {
      window.addEventListener("load", function () { navigator.serviceWorker.register("/sw.js").catch(function () {}); });
    }
    var deferred = null;
    var standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
    var isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    function update() {
      var btn = document.querySelector("[data-install-button]");
      var installed = document.querySelector("[data-installed]");
      var status = document.querySelector("[data-install-status]");
      if (installed) installed.hidden = !standalone;
      if (btn) btn.hidden = standalone || !deferred;
      if (status && !standalone && !deferred && isIOS) status.textContent = "On iPhone, follow the 3 quick steps below in Safari.";
      var ios = document.querySelector("[data-ios-steps]"), android = document.querySelector("[data-android-steps]");
      if (ios && android && isIOS && ios.parentNode) ios.parentNode.insertBefore(ios, ios.parentNode.firstChild);
    }
    window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; update(); });
    window.addEventListener("appinstalled", function () { standalone = true; deferred = null; update(); });
    document.addEventListener("click", function (e) {
      var t = e.target && e.target.closest && e.target.closest("[data-install-button]");
      if (!t || !deferred) return;
      deferred.prompt();
      deferred.userChoice.finally(function () { deferred = null; update(); });
    });
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", update); else update();
  } catch (e) {}
})();

// Ads (2026-12-04): Google auto ads load only on the website, never inside the installed app (Play/Home Screen),
// so the store app stays ad-free. Pages opt in with <meta name="bbd-ads">.
(function () {
  try {
    if (!document.querySelector('meta[name="bbd-ads"]')) return;
    if (/[?&]source=app/.test(location.search)) sessionStorage.setItem("bbd_app", "1");
    var inApp = sessionStorage.getItem("bbd_app") === "1" ||
      (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      window.navigator.standalone === true || document.referrer.indexOf("android-app://") === 0;
    if (inApp) return;
    var s = document.createElement("script");
    s.async = true; s.crossOrigin = "anonymous";
    s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9649513249180280";
    document.head.appendChild(s);
  } catch (e) {}
})();

// Google Analytics (2026-12-06): ByeByeDoody GA4 property via Google tag GTM-W9PL42LP. Website visits only —
// skipped inside the installed app (Play Store / Home Screen) so the app's Data safety answers stay accurate.
(function () {
  try {
    if (/[?&]source=app/.test(location.search)) sessionStorage.setItem("bbd_app", "1");
    var inApp = sessionStorage.getItem("bbd_app") === "1" ||
      (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      window.navigator.standalone === true || document.referrer.indexOf("android-app://") === 0;
    if (inApp || window.__bbdGa) return;
    window.__bbdGa = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtm.js?id=GTM-W9PL42LP";
    document.head.appendChild(s);
  } catch (e) {}
})();
