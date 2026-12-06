// Lernpfad A2 → B2. Ein Modul gilt als geschafft, wenn alle Tests (tests) mit mindestens PASS % bestanden sind.
// page: null = Modul ist geplant, aber noch nicht gebaut.
window.PASS = 70;
window.LEVELS = [
  { id: 'a2', name: 'A2+ · Festigen', desc: 'Grundlagen sicher anwenden: über Vergangenheit und Pläne sprechen, Alltag meistern.' },
  { id: 'b1', name: 'B1 · Selbstständig', desc: 'Im Beruf und bei Behörden zurechtkommen, Meinungen begründen, längere Texte verstehen.' },
  { id: 'b2', name: 'B2 · Sicher', desc: 'Diskussionen führen, formell schreiben, Nachrichten und Muttersprachler gut verstehen.' }
];
window.MODULES = [
  { n: 0, level: 'a2', title: 'Einstieg', grammar: 'Grammatik-Begriffe, Denkverben, V2-Regel', theme: 'Alltag und Arbeit',
    goals: ['Grammatik-Begriffe verstehen', 'tro, tycka und tänka richtig einsetzen', 'Wortstellung im Haupt- und Nebensatz'],
    hours: 10, links: [['Grundlagen', 'grundlagen.html'], ['Denkverben', 'denkverben.html'], ['V2-Regel', 'v2-regel.html'], ['Vokabeltest 1', 'vokabeltest-1.html']],
    tests: ['grundlagen', 'denkverben', 'v2', 'vokabel1'] },
  { n: 1, level: 'a2', title: 'Vergangenheit erzählen', grammar: 'Präteritum und Perfekt, Verbgruppen 1–4, Zeitausdrücke', theme: 'Wochenende und Freizeit',
    goals: ['Vom Wochenende erzählen', 'Regelmäßige und unregelmäßige Verben bilden', 'Wissen, wann Perfekt und wann Präteritum'],
    hours: 16, links: [['Modul öffnen', 'modul-01.html']], tests: ['m01'] },
  { n: 2, level: 'a2', title: 'Adjektive richtig beugen', grammar: 'en/ett/Plural, bestimmte Form: den stora bilen', theme: 'Wohnung und Einrichtung',
    goals: ['Wohnung beschreiben', 'Adjektive an Nomen anpassen'], hours: 16, links: null, tests: ['m02'] },
  { n: 3, level: 'a2', title: 'Wem gehört was?', grammar: 'Possessivpronomen, sin/sitt/sina vs. hans/hennes', theme: 'Familie und Freunde',
    goals: ['Über Familie und Freunde sprechen', 'sin und hans unterscheiden'], hours: 14, links: null, tests: ['m03'] },
  { n: 4, level: 'a2', title: 'Zukunft und Pläne', grammar: 'ska, kommer att, tänka + Infinitiv, Zeitangaben', theme: 'Termine und Kalender',
    goals: ['Pläne machen und absagen', 'Termine vereinbaren'], hours: 14, links: null, tests: ['m04'] },
  { n: 5, level: 'a2', title: 'Unterwegs in Göteborg', grammar: 'Präpositionen von Ort und Zeit: i, på, till, om, för … sedan', theme: 'Stadt, Verkehr, Västtrafik',
    goals: ['Wege beschreiben', 'Zeitangaben sicher bilden'], hours: 16, links: null, tests: ['m05'] },
  { n: 'A2', level: 'a2', checkpoint: true, title: 'Checkpoint A2+', grammar: 'Gemischter Test über Modul 1–5', theme: 'Lesen, Schreiben, Grammatik',
    goals: ['Stand prüfen, bevor B1 beginnt'], hours: 4, links: null, tests: ['cp-a2'] },

  { n: 6, level: 'b1', title: 'Nebensätze', grammar: 'att, som, när, om, eftersom, BIFF vertieft', theme: 'Kollegen und Smalltalk',
    goals: ['Smalltalk in der Kaffeepause', 'Gründe und Bedingungen ausdrücken'], hours: 20, links: null, tests: ['m06'] },
  { n: 7, level: 'b1', title: 'Höflich fragen und bitten', grammar: 'Modalverben: skulle kunna, borde, får, måste', theme: 'E-Mails und Anfragen',
    goals: ['Höfliche E-Mails schreiben', 'Um etwas bitten und ablehnen'], hours: 20, links: null, tests: ['m07'] },
  { n: 8, level: 'b1', title: 'Partikelverben', grammar: 'tycka om, komma ihåg, hålla med, ta upp', theme: 'Meetings',
    goals: ['In Meetings mitreden', 'Zustimmen und widersprechen'], hours: 22, links: null, tests: ['m08'] },
  { n: 9, level: 'b1', title: 'Vergleichen', grammar: 'Komparativ und Superlativ, lika … som', theme: 'Einkaufen und Preise',
    goals: ['Produkte und Angebote vergleichen'], hours: 18, links: null, tests: ['m09'] },
  { n: 10, level: 'b1', title: 'Passiv', grammar: 's-Passiv, bli + Partizip', theme: 'Behörden: Skatteverket, Försäkringskassan',
    goals: ['Behördenbriefe verstehen', 'Formulare ausfüllen'], hours: 22, links: null, tests: ['m10'] },
  { n: 11, level: 'b1', title: 'Wiedergeben, was andere sagen', grammar: 'Indirekte Rede und indirekte Fragen', theme: 'Gesundheit: vårdcentral, 1177',
    goals: ['Beim Arzt Beschwerden schildern', 'Gesagtes wiedergeben'], hours: 20, links: null, tests: ['m11'] },
  { n: 'B1', level: 'b1', checkpoint: true, title: 'Checkpoint B1', grammar: 'Test im Stil einer B1-Prüfung', theme: 'Lesen, Hören, Schreiben',
    goals: ['B1 nachweisen'], hours: 6, links: null, tests: ['cp-b1'] },

  { n: 12, level: 'b2', title: 'Kompakt formulieren', grammar: 'Partizipien und Nominalisierung', theme: 'Nachrichten und Gesellschaft',
    goals: ['Nachrichtentexte verstehen', 'Sachlich zusammenfassen'], hours: 28, links: null, tests: ['m12'] },
  { n: 13, level: 'b2', title: 'Was wäre, wenn …', grammar: 'Irrealis: om jag vore, hade jag …', theme: 'Wünsche und Hypothesen',
    goals: ['Hypothetisch sprechen', 'Bedauern ausdrücken'], hours: 26, links: null, tests: ['m13'] },
  { n: 14, level: 'b2', title: 'Argumentieren', grammar: 'Textbindewörter: dessutom, däremot, alltså, trots att', theme: 'Diskussion am Arbeitsplatz',
    goals: ['Eine Meinung strukturiert vertreten'], hours: 28, links: null, tests: ['m14'] },
  { n: 15, level: 'b2', title: 'So reden Schweden', grammar: 'Redewendungen und Umgangssprache', theme: 'Fika, Kultur, Humor',
    goals: ['Idiome verstehen', 'Lockerer und natürlicher klingen'], hours: 24, links: null, tests: ['m15'] },
  { n: 16, level: 'b2', title: 'Formell schreiben', grammar: 'Stil, Register, Textaufbau', theme: 'Bewerbung, Beschwerde, Bericht',
    goals: ['Formelle Texte sicher verfassen'], hours: 28, links: null, tests: ['m16'] },
  { n: 17, level: 'b2', title: 'Hören und Aussprache', grammar: 'Satzmelodie, Akzent 1 und 2, Dialekte', theme: 'Medien: SVT, Sveriges Radio',
    goals: ['Radio und Fernsehen folgen', 'Natürlicher klingen'], hours: 30, links: null, tests: ['m17'] },
  { n: 'B2', level: 'b2', checkpoint: true, title: 'Checkpoint B2', grammar: 'Test im Stil einer B2-Prüfung', theme: 'Alle Fertigkeiten',
    goals: ['B2 nachweisen'], hours: 8, links: null, tests: ['cp-b2'] }
];

// Gemeinsame Helfer für Startseite und Lernpfad
window.bestOf = id => { try { return JSON.parse(localStorage.getItem('best-' + id)); } catch (e) { return null; } };
window.modStatus = m => {
  const sc = m.tests.map(bestOf);
  const done = sc.every(s => s != null && s >= PASS);
  const started = sc.some(s => s != null);
  return { sc, st: done ? 'done' : started ? 'started' : m.links ? 'open' : 'planned' };
};
window.STATUS_LABEL = { done: 'Geschafft', started: 'Begonnen', open: 'Bereit', planned: 'In Vorbereitung' };
window.progress = () => {
  const all = MODULES.map(m => ({ m, ...modStatus(m) }));
  const total = MODULES.reduce((n, m) => n + m.hours, 0);
  const done = all.filter(x => x.st === 'done').reduce((n, x) => n + x.m.hours, 0);
  return { all, total, done, pct: Math.round(done / total * 100), next: all.find(x => x.st !== 'done' && x.m.links), any: all.some(x => x.st !== 'open' && x.st !== 'planned') };
};
