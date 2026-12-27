/*
  LISTA DE EVENIMENTE - singurul fișier de modificat când adaugi un eveniment.
  Apare automat în română și engleză, în categoria aleasă.

  Copiază exemplul de mai jos între parantezele [ ] și completează-l:

  {
    category: 'ambassadors',            // 'ambassadors', 'schools' sau 'mentoring'
    date: '2026-03-14',                 // an-lună-zi
    place: 'București',
    people: 120,                        // câți oameni au fost influențați
    audience: ['kids', 'teens'],        // 'kids', 'teens', 'adults'
    image: 'nume-poza.jpg',             // poza se pune în images/Events
    featured: true,                     // doar la cele mai mari 2 evenimente din sezon; la restul șterge linia
    title: { ro: 'Titlu', en: 'Title' },
    text:  { ro: 'Una-două fraze.', en: 'One or two sentences.' }
  },

  Cât timp o categorie este goală, pagina ei arată carduri provizorii.
*/

/*
  STATISTICILE de pe Events sunt DOAR pentru sezonul curent. Cele pe toți anii sunt în Our Story.
  Evenimentele și oamenii se numără singuri din listă; dacă scrii un număr în loc de null, apare numărul tău.
  Școlile și voluntarii se scriu de mână.
  La început de sezon nou, schimbă datele de mai jos și anii din cele două pagini Events.html.
*/
window.NEUROBOTIX_SEASON = { start: '2026-09-01', end: '2027-08-31' };
window.NEUROBOTIX_STATS = {
    events: null,       // evenimente organizate
    people: null,       // oameni la care am ajuns
    schools: null,      // școli vizitate
    volunteers: null    // voluntari implicați
};

window.NEUROBOTIX_EVENTS = [

];
