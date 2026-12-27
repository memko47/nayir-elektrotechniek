const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── Nummer en adres staan alleen in de HTML ── */
const WA = $('#contact a[href^="https://wa.me/"]').href;
const MAIL = $('#contact a[href^="mailto:"]').href;
const appLink = tekst => `${WA}?text=${encodeURIComponent(tekst)}`;

/* ── Groepenkast ── */
const hero = $('.hero');
const knop = n => $(`.automaat[data-groep="${n}"]`);
const staatAan = n => knop(n).getAttribute('aria-pressed') === 'true';

function zet(n, aan) {
  knop(n).setAttribute('aria-pressed', aan);
  if (n === 0) hero.classList.toggle('stroom', aan);
  else $$(`.huis [data-groep="${n}"]`).forEach(g => g.classList.toggle('aan', aan));
}

const UITLEG = {
  1: ['Licht en stopcontacten', 'Een stopcontact erbij, nieuwe schakelaars, spots of buitenlicht.'],
  2: ['Keuken en inductie', 'Kookplaat, oven en vaatwasser elk op de juiste groep.'],
  3: ['Groepenkast', 'Vervangen, uitbreiden of een groep erbij.'],
  4: ['Laadpaal', 'Thuis laden, afgestemd op wat je aansluiting aankan.'],
  5: ['Zon en batterij', 'Zonnepanelen aansluiten en meer van je eigen stroom gebruiken.'],
  6: ['Verbouwing', 'Van leidingen in de ruwbouw tot de laatste afdekplaat.'],
};

function leguit(kop, tekst, link, href) {
  $('.uitleg-kop').textContent = kop;
  $('.uitleg-tekst').textContent = tekst;
  const a = $('.uitleg-link');
  a.textContent = link;
  a.href = href;
}

function storing() {
  zet(7, true);
  hero.classList.add('fout');
  setTimeout(() => { zet(7, false); hero.classList.remove('fout'); }, rustig ? 250 : 750);
  leguit('Groep 7 klapt eruit', 'Gebeurt dit bij jou ook steeds? Dan zit er een fout in die groep. Laat hem uit staan en loop het stappenplan na.', 'Naar het stappenplan', '#storing');
}

$('.rail').addEventListener('click', e => {
  const b = e.target.closest('.automaat');
  if (!b) return;
  clearTimeout(opstart);
  volgorde.splice(0).forEach(g => zet(g, true));
  const n = +b.dataset.groep;
  if (n === 0) {
    zet(0, !staatAan(0));
    return staatAan(0)
      ? leguit('Hoofdschakelaar aan', 'Alles heeft weer stroom.', 'Bekijk alle groepen', '#diensten')
      : leguit('Hoofdschakelaar uit', 'Het hele huis zit zonder stroom. Dit doe je ook bij brandlucht of een hete kast.', 'Wat te doen bij een storing', '#storing');
  }
  if (!staatAan(0)) {
    return leguit('De hoofdschakelaar staat uit', 'Zet die eerst om, dan doen de groepen het weer.', 'Bekijk alle groepen', '#diensten');
  }
  if (n === 7) return storing();
  zet(n, !staatAan(n));
  leguit(UITLEG[n][0], UITLEG[n][1], `Lees meer bij groep ${n}`, `#groep-${n}`);
});

// Eén keer bij het laden: het huis komt groep voor groep onder stroom.
let opstart;
const volgorde = rustig ? [] : [3, 1, 2, 6, 5, 4];
if (!rustig) {
  volgorde.forEach(n => zet(n, false));
  const volgende = () => {
    if (!volgorde.length) return;
    zet(volgorde.shift(), true);
    opstart = setTimeout(volgende, 260);
  };
  opstart = setTimeout(volgende, 700);
}

/* ── Links naar een groep klappen die groep open ── */
function openGroep() {
  const d = /^#groep-\d$/.test(location.hash) && $(location.hash);
  if (d) { d.open = true; d.scrollIntoView(); }
}
addEventListener('hashchange', openGroep);
openGroep();

$('#menu').addEventListener('click', e => e.target.closest('a') && $('#menu').matches(':popover-open') && $('#menu').hidePopover());

/* ── Aansluitcheck ── */
const check = $('#check');
const kw = w => (w / 1000).toLocaleString('nl-NL', { maximumFractionDigits: 1 });

function reken() {
  const net = $('[name=aansluiting]:checked', check);
  const cap = +net.value;
  // De laadpaal achteraan in de balk: dat is het deel dat kan wachten.
  const gekozen = $$('[type=checkbox]:checked', check).sort((a, b) => ('laadpaal' in a.dataset) - ('laadpaal' in b.dataset));
  const som = gekozen.reduce((s, i) => s + +i.value, 0);
  const laadpaal = +(gekozen.find(i => 'laadpaal' in i.dataset)?.value ?? 0);
  const uitslag = pastHet(cap, som, laadpaal);

  $('#balk').replaceChildren(...gekozen.map(i => {
    const el = document.createElement('span');
    el.textContent = i.dataset.naam;
    el.style.setProperty('--w', i.value);
    return el;
  }));
  $('.meter').style.setProperty('--cap', cap);
  $('.meter').style.setProperty('--som', som);
  $$('.streep').forEach(s => s.classList.toggle('actief', s.style.getPropertyValue('--p') === net.value));

  const samen = `Samen ${kw(som)} kW, en je aansluiting levert ${kw(cap)} kW.`;
  const [kop, tekst] = !som
    ? ['Kies wat je wilt gebruiken', 'Vink aan wat er bij jou tegelijk aan kan staan. De balk laat zien of het past.']
    : {
        past: ['Dit past', `${samen} Alles mag tegelijk aan.`],
        slim: ['Dit past, met slim laden', `${samen} Met load balancing wacht de auto even als jij kookt of wast. Een zwaardere aansluiting is daar niet voor nodig.`],
        krap: ['Dit wordt te krap', `${samen} We meten dan eerst wat je echt tegelijk gebruikt. Komt dat niet uit, dan vraag je bij Stedin een zwaardere aansluiting aan.`],
      }[uitslag];
  $('#uitslag-kop').textContent = kop;
  $('#uitslag-tekst').textContent = tekst;
  $('#uitslag-app').href = appLink(
    `Hallo, ik heb de aansluitcheck gedaan.\nAansluiting: ${net.dataset.naam}\nIk wil gebruiken: ${gekozen.map(i => i.dataset.naam).join(', ') || 'nog niets gekozen'}\nUitslag: ${kop}\nMijn vraag: `);
}
check.addEventListener('change', e => {
  // Eén warmtepomp tegelijk: hybride of volledig elektrisch.
  if ('pomp' in e.target.dataset && e.target.checked) $$('[data-pomp]', check).forEach(p => { p.checked = p === e.target; });
  reken();
});
check.addEventListener('submit', e => e.preventDefault());
reken();

/* ── Contactformulier: zet het bericht klaar in WhatsApp of mail ── */
$('#contactformulier').addEventListener('submit', e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const tekst = `Hallo, mijn naam is ${f.naam} uit ${f.plaats}.\nHet gaat over: ${f.onderwerp}\n\n${f.bericht}`;
  const status = $('.form-status');
  if (e.submitter?.value === 'mail') {
    location.href = `${MAIL}?subject=${encodeURIComponent(`${f.onderwerp}, ${f.plaats}`)}&body=${encodeURIComponent(tekst)}`;
    status.textContent = 'Je bericht staat klaar in je mailprogramma. Druk daar op verzenden. Gebeurt er niets? Stuur dan een WhatsApp of bel.';
  } else {
    open(appLink(tekst), '_blank', 'noopener');
    status.textContent = 'Je bericht staat klaar in WhatsApp. Voeg daar een foto toe en druk op verzenden.';
  }
});
