/* Génère age-retraite-annee-de-naissance.html à partir de js/retraite-regles.js (mêmes règles que le test retraite).
   Usage : node outils/genere-age-retraite.js  (à relancer quand une règle change dans js/retraite-regles.js ou quand les dates changent ci-dessous).
   Neutralité : programmes dans l'ordre de RE_PARTIS (alphabétique), même format pour tous, mêmes notes pour la même situation. */
const vm = require('vm'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/retraite-regles.js'), 'utf8') + ';this.RE_PARTIS=RE_PARTIS;this.REGLE_ACTUELLE=REGLE_ACTUELLE;this.RE_EFFET=RE_EFFET;', ctx);
const MAJ_PROG = (fs.readFileSync(path.join(ROOT, 'js/programmes.js'), 'utf8').match(/MAJ_PROGRAMMES="([^"]+)"/) || [])[1];
const VERIF = '7 décembre 2026', VERIF_ISO = '2026-12-07';
const NOMS = { eco: ['Écologistes', 'programme-ecologistes.html'], lfi: ['LFI', 'programme-lfi.html'], ne: ['David Lisnard', 'programme-lisnard.html'], lr: ['LR', 'programme-lr.html'], hor: ['Édouard Philippe', 'programme-philippe.html'], ps: ['PS', 'programme-ps.html'], ctr: ['Renaissance', 'programme-renaissance.html'], rn: ['RN', 'programme-rn.html'] };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const ans = a => { const y = Math.floor(a + 1e-9), m = Math.round((a - y) * 12); return y + ' ans' + (m ? ' et ' + m + ' mois' : ''); };
const ANNEES = [1966, 1967, 1968, 1969, 1970, 1971, 1972, 1973, 1974, 1975, 1980, 1985, 1990, 1995, 2000];

function ligne(P, y) {
  const R = P.regle(y), n = NOMS[P.k];
  const age = R.legalS ? ans(R.legalS(0)) + ' à ' + ans(R.legalS(99)) + ' selon l\'âge de début' : ans(R.legal);
  const D = R.DS ? R.DS(0) + ' à ' + R.DS(99) : String(R.D);
  const notes = [];
  if (P.t === 0 && P.regleRetenue) { const r2 = P.regleRetenue(y); notes.push('Règle classée non tenable par la grille du site : le test retraite calcule ' + ans(r2.legal) + ' et ' + r2.D + ' trimestres.'); }
  const C = ctx.REGLE_ACTUELLE(y), F = P.regle(2010);
  if (/Hypothèse/.test(P.tnote || '') && JSON.stringify([R.legal, R.D]) !== JSON.stringify([C.legal, C.D]) && JSON.stringify([R.legal, R.D]) !== JSON.stringify([F.legal, F.D])) notes.push('Rythme de passage non publié par le parti : hypothèse du site (détail sur la fiche).');
  return { nom: n[0], url: n[1], age, D, auto: ans(R.auto), notes, legalMin: R.legalS ? R.legalS(0) : R.legal, legalMax: R.legalS ? R.legalS(99) : R.legal };
}
function section(y) {
  const C = ctx.REGLE_ACTUELLE(y), L = ctx.RE_PARTIS.map(P => ligne(P, y));
  const rows = '<tr><td><b>Règles actuelles</b></td><td><b>' + ans(C.legal) + '</b></td><td>' + C.D + '</td><td>' + ans(C.auto) + '</td></tr>' +
    L.map(l => '<tr><td><a href="' + l.url + '"><b>' + esc(l.nom) + '</b></a>' + (l.notes.length ? '<small>' + esc(l.notes.join(' ')) + '</small>' : '') + '</td><td>' + esc(l.age) + '</td><td>' + esc(l.D) + '</td><td>' + esc(l.auto) + '</td></tr>').join('');
  const mn = Math.min(...L.map(l => l.legalMin)), mx = Math.max(...L.map(l => l.legalMax));
  const resume = 'Né(e) en ' + y + ' : aujourd\'hui, départ possible à ' + ans(C.legal) + ' avec ' + C.D + ' trimestres pour le taux plein (taux plein sans condition à 67 ans). Selon les programmes 2027, l\'âge minimal irait de ' + ans(mn) + ' à ' + ans(mx) + '.';
  return { y, resume, html: '  <section class="card an" id="ne-en-' + y + '"><h2>Né(e) en ' + y + '</h2>\n    <p class="kv">' + esc(resume) + '</p>\n    <div class="tbl"><table><thead><tr><th>Programme</th><th>Départ dès</th><th>Trimestres</th><th>Taux plein d\'office</th></tr></thead>\n    ' + rows + '\n    </table></div></section>' };
}
const S = ANNEES.map(section);
const FAQ_Y = [1966, 1970, 1975, 1980, 1990];
const faq = FAQ_Y.map(y => { const s = S.find(x => x.y === y); return ['À quel âge partir à la retraite si je suis né en ' + y + ' ?', s.resume + ' Hors carrière longue, réformes supposées appliquées aux départs à partir de ' + ctx.RE_EFFET + '.']; })
  .concat([
    ['À quel âge a-t-on le taux plein sans condition de trimestres ?', 'À 67 ans, quel que soit le nombre de trimestres validés : la décote est alors annulée (Service-Public.fr). Avant 67 ans, il faut le nombre de trimestres requis pour sa génération : 170 pour les personnes nées de 1963 à mars 1965, 171 d\'avril à décembre 1965, 172 à partir de 1966.'],
    ['Et si j\'ai commencé à travailler avant 20 ans ?', 'Le dispositif de carrière longue permet de partir plus tôt. Depuis le 1er septembre 2026, pour un début avant 20 ans, l\'âge est de 60 ans et 9 mois pour les personnes nées en 1966, 61 ans en 1967, 61 ans et 3 mois en 1968, 61 ans et 6 mois en 1969 et 61 ans et 9 mois en 1970 (Service-Public.fr). Le test retraite en tient compte.'],
    ['Le site donne-t-il une consigne de vote ?', 'Non. Les huit programmes sont présentés dans l\'ordre alphabétique, au même format et avec la même date de vérification. Le site est un outil pour aider chacun à comparer selon sa propre situation.']
  ]);
const ld = [
  { '@context': 'https://schema.org', '@type': 'Article', headline: 'Âge de départ à la retraite selon l\'année de naissance : règles actuelles et programmes 2027', inLanguage: 'fr-FR', datePublished: VERIF_ISO, dateModified: VERIF_ISO, url: 'https://vote.wagramconseil.fr/age-retraite-annee-de-naissance.html', image: 'https://vote.wagramconseil.fr/og.png', author: { '@type': 'Organization', name: 'WG Conseil', url: 'https://wagramconseil.fr/' }, publisher: { '@type': 'Organization', name: 'WG Conseil', url: 'https://wagramconseil.fr/' } },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Ce que coûte mon vote', item: 'https://vote.wagramconseil.fr/' }, { '@type': 'ListItem', position: 2, name: 'Ma retraite selon les candidats', item: 'https://vote.wagramconseil.fr/retraite.html' }, { '@type': 'ListItem', position: 3, name: 'Âge de départ selon l\'année de naissance', item: 'https://vote.wagramconseil.fr/age-retraite-annee-de-naissance.html' }] }
];
const titre = 'Âge de départ à la retraite selon l\'année de naissance (1966 à 2000) : règles actuelles et programmes 2027';
const desc = 'Né en 1966, 1970, 1975, 1980 ou 1990 ? L\'âge légal et les trimestres pour le taux plein selon les règles en vigueur (Service-Public.fr) et selon chacun des 8 programmes 2027. Neutre, sans consigne de vote.';
const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<!-- Page GÉNÉRÉE par outils/genere-age-retraite.js à partir de js/retraite-regles.js : ne pas modifier à la main, relancer le script. -->
<title>${esc(titre)}</title>
<link rel="canonical" href="https://vote.wagramconseil.fr/age-retraite-annee-de-naissance.html">
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Ce que coûte mon vote">
<meta property="og:title" content="Âge de départ à la retraite selon ton année de naissance">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="https://vote.wagramconseil.fr/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:url" content="https://vote.wagramconseil.fr/age-retraite-annee-de-naissance.html">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@700;800&family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600&display=swap">
<link rel="stylesheet" href="site.css">
<style>
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--f-body);font-size:16px;line-height:1.6}
.wrap{max-width:860px;margin:0 auto;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));padding-block:24px 64px;display:flex;flex-direction:column;gap:22px}
h1,h2,h3{font-family:var(--f-display);text-wrap:balance;margin:0;line-height:1.15}
h1{font-size:clamp(30px,6vw,46px);font-weight:800;letter-spacing:-.01em}
h2{font-size:24px;font-weight:800}
p{margin:0}
a{color:var(--accent)}
.eyebrow{font-family:var(--f-num);font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}
.lede{color:var(--muted);max-width:64ch;margin-top:12px}
.topnav{display:flex;justify-content:space-between;gap:12px;font-size:14px;flex-wrap:wrap}
.topnav a{color:var(--muted);font-weight:600;text-decoration:none}
.card{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:22px;display:flex;flex-direction:column;gap:10px}
.an{scroll-margin-top:12px}
.kv{font-size:15px}
.toc{font-size:15px;line-height:2}
.btn{display:inline-flex;align-items:center;justify-content:center;font:700 16px var(--f-body);padding:13px 22px;border-radius:12px;border:1.5px solid var(--accent);background:var(--accent);color:var(--accent-ink);text-decoration:none;cursor:pointer}
table{width:100%;border-collapse:collapse;font-size:15px}
th,td{text-align:left;padding:9px 8px;border-bottom:1px solid var(--line);vertical-align:top}
td small{display:block;color:var(--muted);font-size:12.5px;font-weight:400;margin-top:2px}
thead th{font:600 12px var(--f-num);text-transform:uppercase;letter-spacing:.05em;color:var(--muted)}
.tbl{overflow-x:auto}
.form{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.form input{font:600 20px var(--f-num);width:120px;padding:10px 12px;border:1.5px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink)}
.faq{display:flex;flex-direction:column;gap:10px}
details{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:14px 18px}
summary{font-weight:700;cursor:pointer}
details p{color:var(--muted);margin-top:8px;font-size:15px}
footer{font-size:13px;color:var(--muted);text-align:center;display:flex;flex-direction:column;gap:6px}
footer a{color:inherit}
@media (max-width:520px){table{font-size:14px}th,td{padding:8px 5px}}
</style>
<script type="application/ld+json">
${JSON.stringify(ld, null, 1)}
</script>
</head>
<body>
<div class="wrap">
  <nav class="topnav"><a href="index.html">← Ce que coûte mon vote</a><a href="retraite.html">Le test retraite</a></nav>
  <header>
    <span class="eyebrow">Règles vérifiées le ${VERIF} · programmes vérifiés le ${MAJ_PROG}</span>
    <h1 style="margin-top:10px">Âge de départ à la retraite selon ton année de naissance</h1>
    <p class="lede">L'âge minimal de départ et le nombre de trimestres pour le taux plein, génération par génération : avec les règles en vigueur, puis selon chacun des huit principaux programmes de la présidentielle 2027, présentés dans l'ordre alphabétique et au même format. Le but : t'aider à voir ce qui change pour toi, sans consigne de vote.</p>
  </header>
  <section class="card">
    <h2>Ton année de naissance</h2>
    <form class="form" id="f-annee"><label for="annee" class="kv">Je suis né(e) en</label><input id="annee" type="number" inputmode="numeric" min="1960" max="2006" placeholder="1975"><button class="btn" type="submit">Voir mon âge de départ</button></form>
    <p class="kv" id="annee-res" aria-live="polite"></p>
  </section>
  <section class="card" id="regles-actuelles">
    <h2>Les règles en vigueur aujourd'hui</h2>
    <p class="kv">Depuis la suspension de la réforme de 2023 (loi de financement de la Sécurité sociale pour 2026, en vigueur le 1er septembre 2026). Source : Service-Public.fr, vérifié le ${VERIF}.</p>
    <div class="tbl"><table><thead><tr><th>Date de naissance</th><th>Âge minimal de départ</th><th>Trimestres pour le taux plein</th></tr></thead>
    <tr><td>1958 à 1960</td><td>62 ans</td><td>167</td></tr>
    <tr><td>Janvier à août 1961</td><td>62 ans</td><td>168</td></tr>
    <tr><td>Septembre à décembre 1961</td><td>62 ans et 3 mois</td><td>169</td></tr>
    <tr><td>1962</td><td>62 ans et 6 mois</td><td>169</td></tr>
    <tr><td>1963 à mars 1965</td><td>62 ans et 9 mois</td><td>170</td></tr>
    <tr><td>Avril à décembre 1965</td><td>63 ans</td><td>171</td></tr>
    <tr><td>1966</td><td>63 ans et 3 mois</td><td>172</td></tr>
    <tr><td>1967</td><td>63 ans et 6 mois</td><td>172</td></tr>
    <tr><td>1968</td><td>63 ans et 9 mois</td><td>172</td></tr>
    <tr><td>1969 et après</td><td>64 ans</td><td>172</td></tr>
    </table></div>
    <p class="kv">À 67 ans, le taux plein est acquis quel que soit le nombre de trimestres. Les carrières longues (début avant 16, 18, 20 ou 21 ans) peuvent partir plus tôt.</p>
  </section>
  <section class="card">
    <h2>Selon les programmes 2027</h2>
    <p class="kv">Pour chaque génération, hors carrière longue : « départ dès », l'âge minimal de départ ; « trimestres », le nombre de trimestres pour le taux plein ; « taux plein d'office », l'âge où la décote disparaît quel que soit le nombre de trimestres. Les réformes sont supposées s'appliquer aux départs à partir de ${ctx.RE_EFFET} : avant cette date, ce sont les règles actuelles. Pour ton âge de départ réel et ta pension, avec ton âge de début et tes années sans trimestres, fais le test retraite.</p>
    <p class="toc">Aller à : ${ANNEES.map(y => '<a href="#ne-en-' + y + '">' + y + '</a>').join(' · ')}</p>
  </section>
${S.map(s => s.html).join('\n')}
  <div class="card"><p><b>Ton âge de début, tes enfants, tes années sans emploi ?</b> Le test gratuit calcule ton âge de départ et ta pension avec chaque programme, en 2 minutes.</p><a class="btn" href="retraite.html" id="cta-test">Faire le test retraite</a></div>
  <section style="display:flex;flex-direction:column;gap:12px"><h2>Questions fréquentes</h2><div class="faq">
${faq.map(([q, a]) => '    <details><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>').join('\n')}
  </div></section>
  <p style="font-size:14px;color:var(--muted)">Sources : règles actuelles, <a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F14043">Service-Public.fr, âge de départ</a>, <a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F35063">trimestres pour le taux plein</a> et <a href="https://www.service-public.gouv.fr/particuliers/actualites/A18997">carrières longues après la suspension de la réforme</a>, consultés le ${VERIF} ; simulateur officiel de tous les régimes : <a href="https://www.info-retraite.fr/">info-retraite.fr</a>. Programmes : documents publiés par les partis, détaillés sur les fiches ${ctx.RE_PARTIS.map(P => '<a href="' + NOMS[P.k][1] + '">' + esc(NOMS[P.k][0]) + '</a>').join(' · ')}. À lire aussi : <a href="retraite-profils-2027.html">7 profils types avec la pension</a>.</p>
  <footer><p>© 2026 WG Conseil · <a href="index.html">Ce que coûte mon vote</a> · simulation indicative et non partisane · <a href="legal.html">Mentions légales, CGV, confidentialité</a></p><p>Nos autres simulateurs : <a href="https://freelance.wagramconseil.fr/">Combien je garde ? (freelance)</a> · <a href="https://freelance.wagramconseil.fr/sasu-ou-micro-entreprise.html">SASU ou micro-entreprise</a> · <a href="https://frais.wagramconseil.fr/">Ce que me coûtent mes frais</a></p></footer>
</div>
<script src="reglages.js"></script>
<script src="stats.js"></script>
<script>
/* Année saisie : on montre le bloc de sa génération, puis le bouton ouvre le test retraite à la question 2 (même mécanisme que l'accueil, clé re-answers). */
(function(){
  var f=document.getElementById('f-annee'), v=document.getElementById('annee'), r=document.getElementById('annee-res'), A=${JSON.stringify(ANNEES)};
  f.addEventListener('submit',function(e){ e.preventDefault(); var y=Math.round(+v.value||0); if(y<1960||y>2006){ r.textContent='Indique une année entre 1960 et 2006.'; return; }
    var near=A.reduce(function(b,x){return Math.abs(x-y)<Math.abs(b-y)?x:b;},A[0]), el=document.getElementById('ne-en-'+near);
    try{ if(window.track) track('age-annee-saisie'); }catch(x){}
    r.innerHTML=(y<1966?'Pour ta génération, les règles actuelles s\\'appliquent très probablement à ton départ (voir le tableau ci-dessous). ':(near===y?'':'Génération la plus proche affichée : '+near+'. '))+'<a href="retraite.html?suite=1" id="go-test">Calculer mon âge exact et ma pension avec chaque programme</a>';
    try{ var done=JSON.parse(localStorage.getItem('re-done')||'false')===true, Q=JSON.parse(localStorage.getItem('re-answers')||'{}')||{}; if(!done){ Q.y=y; localStorage.setItem('re-answers',JSON.stringify(Q)); } }catch(x){}
    document.getElementById('go-test').addEventListener('click',function(){ try{ if(window.track) track('age-clic-test'); }catch(x){} });
    if(y>=1966&&el) el.scrollIntoView({behavior:'smooth',block:'start'}); else document.getElementById('regles-actuelles').scrollIntoView({behavior:'smooth',block:'start'});
  });
  document.getElementById('cta-test').addEventListener('click',function(){ try{ if(window.track) track('age-clic-test-bas'); }catch(x){} });
})();
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(ROOT, 'age-retraite-annee-de-naissance.html'), html);
console.log('Page générée : ' + S.length + ' générations, programmes vérifiés le ' + MAJ_PROG + '.');
