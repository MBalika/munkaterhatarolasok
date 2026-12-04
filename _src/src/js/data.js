// Saját animációs videók (video/NN.html + video/NN.mp3) – a Munkatérhatárolás v2 sorozat.
// A 04–08. és a 10. videó helyett a BME YouTube-videói szerepelnek (lásd YT); a 09. (fa, vasbeton és műanyag szádfal) videót a szerző kérésére töröltük (2026-12-03).
export const VIDEOS = [
  { n: '01', t: 'Munkaárok dúcolása', d: '2:53', g: 'funk', grp: 1, s: 'm₀, állított · utánhajtott · vízszintes · előrevert pallózás, EC7 dúcnyomás, csőfektetés' },
  { n: '02', t: 'Táblás dúcolat', d: '2:36', g: 'tech house', grp: 1, s: 'Előregyártott dúcolótáblák, süllyesztés ásással együtt, csúszósínes rendszer' },
  { n: '03', t: 'A széles munkagödör dúcolása ferde dúcokkal', d: '2:34', g: 'nu-disco', grp: 1, s: 'Kihajlás, több irányú merevítés, ferde dúcok az alaplemezhez, talajpadka' },
  { n: '11', t: 'Talajszegezés', d: '2:43', g: 'breakbeat', grp: 3, s: 'Lépcsős mélyítés, szegek, háló, lőttbeton, kihúzóvizsgálat' },
  { n: '12', t: 'Injektált pászmás talajhorgony', d: '2:53', g: 'deep house', grp: 3, s: 'Acéltest, fúrás, beépítés, injektálás, ellenőrző feszítés, rögzítés a végső horgonyerő 80–90%-án' },
  { n: '13', t: 'Acél csőtámaszok', d: '2:35', g: 'synthwave', grp: 3, s: 'Kihajlás, hőtágulás, mellgerenda, mély városi munkaterek' },
  { n: '14', t: 'Támaszfödém (top-down)', d: '2:48', g: 'trance', grp: 3, s: 'A milánói módszer öt fázisa, talajkiemelés a födém alatt' },
  { n: '15', t: 'Passzív hátrahorgonyzás', d: '2:33', g: 'UK garage', grp: 3, s: 'Horgonyfal a szakadólapon kívül, feszítés nélkül – néhány cm mozgás' },
  { n: '16', t: 'Fagyasztott fal', d: '2:42', g: 'future bass', grp: 4, s: 'Sólé vagy folyékony nitrogén, fagyasztócsövek, összefagyó hengerek' },
  { n: '17', t: 'Gátak élővízben', d: '2:42', g: 'amapiano', grp: 4, s: 'Földgát, szádfalas és cellás gátak, munkatér a folyóban' },
  { n: '18', t: 'Víz alatti alaplemez lehorgonyzással', d: '2:39', g: 'melodic house', grp: 4, s: 'Szádfalas körbezárás, horgonyok, víz alatti betonozás, felúszás ellen' },
  { n: '19', t: 'Záró: mélygarázs munkagödre', d: '2:30', g: 'afro house', grp: 0, s: 'Kvíz: melyik megoldást választanád? Döntési szempontok, ismétlés' },
];
// A Mélyalapozások app animációs videói, amelyek itt is szerepelnek (a 4.8 Résfal azonos a Mélyalapozások 7. fejezetével);
// a lejátszó a Mélyalapozások oldaláról tölti be őket, a videótárban nem szerepelnek.
export const XVIDEOS = [
  { n: 'v3', t: 'Résállékonyság', d: '2:19', g: 'lo-fi', grp: 2, s: 'Zagynyomás, víznyomás és talajnyomás; silóhatás, zagyszint, réstábla-hossz', src: 'https://melyalapozasok.vercel.app/', thumb: 'mp_v3', app: 'Mélyalapozások' },
];
export const VGROUPS = [
  { grp: 1, t: 'Dúcolások', ids: ['01', '02', '03'] },
  { grp: 3, t: 'Megtámasztás és szegezés', ids: ['12', '15', '13', '14', '11'] },
  { grp: 4, t: 'Különleges megoldások', ids: ['16', '17', '18'] },
  { grp: 0, t: 'Összefoglalás', ids: ['19'] },
];

// BME Építőmérnöki Kar – YouTube-videók (img/yt/<id>/: t.jpg indexkép, p1–p4.jpg képkockák, qr.png)
export const YT = {
  "wRRuJb3yTLw": {"title": "Befogott támszerkezetek", "dur": "3:01", "playlist": "Befogott támszerkezetek", "list": "PLiAsGexXzYoLoUK4uIoeIHjowjrmQH1Tc", "caps": ["Cölöpfal építése", "Résfalmarkoló", "Fejgerenda, lőttbeton", "Jet-grouting fal"], "kick": "A befogott támszerkezetek áttekintése", "tech": "Befogott támszerkezetek"},
  "6v1tscw5Y7M": {"title": "Hézagos erősítésű munkatérhatároló falak", "dur": "6:33", "playlist": "Befogott támszerkezetek", "list": "PLiAsGexXzYoLoUK4uIoeIHjowjrmQH1Tc", "caps": ["Berlini dúcolat", "Acéltag a jet-oszlopba", "Önszilárduló zagyfal", "Mélykeverő szárak"], "kick": "A hézagos falak a valóságban", "tech": "Hézagos erősítésű falak"},
  "4IzRHH2GgEM": {"title": "Szádfalazás", "dur": "3:31", "playlist": "Befogott támszerkezetek", "list": "PLiAsGexXzYoLoUK4uIoeIHjowjrmQH1Tc", "caps": ["Vibrátor a pallón", "Palló beemelése", "Lehajtás kotróval", "Vasbeton szádpallók"], "kick": "A szádfalazás a valóságban", "tech": "Szádfal"},
  "QcPETASq0zI": {"title": "Cölöpfalak", "dur": "4:46", "playlist": "Befogott támszerkezetek", "list": "PLiAsGexXzYoLoUK4uIoeIHjowjrmQH1Tc", "caps": ["Cölöpfalas gödör", "Hézagos cölöpfal", "Cölöpfúrás", "Béléscsöves fúrófej"], "kick": "A cölöpfal a valóságban", "tech": "Cölöpfal"},
  "f_41-sJhGK8": {"title": "Résfalazás", "dur": "4:59", "playlist": "Befogott támszerkezetek", "list": "PLiAsGexXzYoLoUK4uIoeIHjowjrmQH1Tc", "caps": ["Résfalas munkaterület", "Réskanál", "Vasalási armatúra", "Betonozás"], "kick": "A résfal a valóságban", "tech": "Résfal"},
  "MPjXIhchN-w": {"title": "Jet-grouting", "dur": "4:27", "playlist": "Talajjavítások", "list": "PLiAsGexXzYoLJnR9HUPPN85cACUQXJhYj", "caps": ["Alapmegerősítés", "Visszafolyó cementhabarcs", "Jet-oszlop készítése", "Feltárt jet-oszlopok"], "kick": "A jet-grouting a valóságban", "tech": "Jet-grouting"},
  "wh31VB1fY_8": {"title": "Mélykeverés", "dur": "5:52", "playlist": "Talajjavítások", "list": "PLiAsGexXzYoLJnR9HUPPN85cACUQXJhYj", "caps": ["Keverés a part mentén", "Kiemelt keverőszár", "Keverőmarós fal", "Tömegstabilizáció"], "kick": "A mélykeverés a valóságban", "tech": "Mélykeverés"},
};
// A videótár BME-szekciói (a lejátszási listák szerint)
export const YT_GROUPS = [
  { t: 'Befogott támszerkezetek lejátszási lista', grp: 2, ids: ['wRRuJb3yTLw', '6v1tscw5Y7M', '4IzRHH2GgEM', 'QcPETASq0zI', 'f_41-sJhGK8'] },
  { t: 'Talajjavítások lejátszási lista', grp: 4, ids: ['MPjXIhchN-w', 'wh31VB1fY_8'] },
];

// Fejezetek a szintléchez (mélység m-ben)
export const CHAPTERS = [
  { id: 'bevezeto', t: 'Bevezető', d: 0, grp: 0 },
  { id: 'alapok', n: '00', t: 'Áttekintés', nav: 'Áttekintés', d: 1, grp: 0, ng: 0 },
  { id: 'rezsu', n: '01', t: 'Rézsűs munkatérhatárolás', nav: 'Rézsű', d: 2.2, grp: 1, ng: 1 },
  { id: 'ducolas', n: '02', t: 'Munkaárok dúcolása', nav: 'Munkaárok', d: 3.5, grp: 1, ng: 1 },
  { id: 'szeles', n: '03', t: 'Széles munkagödör', nav: 'Széles munkagödör', d: 5.5, grp: 1, ng: 1 },
  { id: 'falak', n: '04', t: 'Munkatér-határoló falak (befogott támszerkezetek)', nav: 'Munkatér-határoló falak (befogott támszerkezetek)', d: 7.5, grp: 2, ng: 2 },
  { id: 'megtamasztas', n: '05', t: 'Megtámasztás', nav: 'Támaszok, horgonyok', d: 10, grp: 3, ng: 3 },
  { id: 'szegezes', n: '06', t: 'Talajszegezés', nav: 'Talajszegezés', d: 12.5, grp: 3, ng: 3 },
  { id: 'kulonleges', n: '07', t: 'Különleges', nav: 'Fagy, gát, víz', d: 15, grp: 4, ng: 4 },
  { id: 'tervezo', n: '08', t: '3D gödörtervező', nav: '3D\u00a0tervező', d: 17.5, grp: 0, ng: 5 },
  { id: 'dontes', n: '09', t: 'Melyiket válasszam?', nav: 'Döntés', d: 19.5, grp: 0, ng: 5 },
  { id: 'videotar', n: '10', t: 'Videótár', nav: 'Videótár', d: 21.5, grp: 0, ng: 5 },
  { id: 'teszt', n: '11', t: 'Teszt és fogalomtár', nav: 'Teszt', d: 23.5, grp: 0, ng: 5 },
];
// a fejlécsáv és a fejezetlista csoportjai (ng): felirat + színcsoport
const EN_ = (document.documentElement.lang || '').toLowerCase().startsWith('en');
export const NAVGROUPS = [['Bevezetés', 'grp0'], ['Rézsű, dúcolás', 'grp1'], [EN_ ? 'Wall systems' : 'Falszerkezetek', 'grp2'], ['Megtámasztás, erősítés', 'grp3'], ['Különleges megoldások', 'grp4'], ['Gyakorlás, ismétlés', 'grp5']];
export const MAXDEPTH = 25;
