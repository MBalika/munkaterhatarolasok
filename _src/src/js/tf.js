// 11. fejezet – Teszt és fogalomtár: rendezőjáték (vízzáró vagy nem), 40 igaz/hamis állítás, kereshető, szűrhető fogalomtár
import { register, h, clear, EN, $, $$, shell } from './core.js';
import { defineTF } from './ui.js';

defineTF([
  { s: 'A munkaárok olyan keskeny munkagödör, amelynek szélessége jellemzően legfeljebb 1–3 m, és többnyire vonalas létesítményekhez (pl. közművekhez) készül.', v: true, e: 'Ideiglenes: a közmű elkészülte után visszatemetik.' },
  { s: 'Durvaszemcsés, kohézió nélküli talajban a függőleges talajfal ideiglenesen 1–2 m mélységig megtámasztás nélkül is megáll.', v: false, e: 'Durvaszemcsés talajban (látszólagos kohézió nélkül) m₀ = 0 – ezért ott előrevert (acél) pallózás kell.' },
  { s: 'Kohéziómentes szemcsés talajban a rézsű hajlásszöge nem lehet nagyobb a talaj belső súrlódási szögénél.', v: true, e: 'Magasabb (3–5 m feletti) rézsűnél padka beépítése is célszerű.' },
  { s: 'A rézsű fölött, a szakadólapon belül nyugodtan deponálhatjuk a kiemelt talajt, hiszen a méretezésben úgyis 10 kPa felszíni terhet veszünk fel.', v: false, e: 'Célszerű előírni, hogy a szakadólapon belül ne történjen deponálás; a min. 10 kPa teher csak a szokásos esetleges terhet fedi le.' },
  { s: 'A dúcolás „szembetámaszt” jelent: a két szemközti talajfal nyomását nyomott dúcok veszik fel.', v: true, e: 'Ezért szélesedő gödörnél a dúcok kihajlási hossza – és a kihajlás veszélye – nő.' },
  { s: 'A hagyományos fa dúcolatnál a dúcok jellemzően 30–40 cm átmérőjű gömbfák voltak.', v: false, e: 'A dúcok 12–16 cm átmérőjű gömbfák, a pallók 2 colos (48 mm) vastagok, a hevederek 12–24 cm oldalhosszú gerendák voltak.' },
  { s: 'Kemény agyagban munkavédelmi okból már 0,5 m mélységtől dúcolni kell.', v: false, e: 'Finomhomokban H > 0,5 m, átmeneti talajban H > 1,0 m, kemény agyagban H > 2,0 m esetén kell dúcolni.' },
  { s: 'Ha m₀ > H, állított pallózás alkalmazható: a gödröt teljes mélységig kiemelik, majd a falakat beterítik és kidúcolják.', v: true, e: 'Ha H > m₀: utánhajtott pallózás; ha H ≫ m₀: vízszintes pallózás lépcsős mélyítéssel; ha m₀ = 0: előrevert pallózás.' },
  { s: 'Előrevert pallózásnál fa pallókat is lehet használni, hiszen azokat a kiemelés előtt leverik.', v: false, e: 'Előrevert pallózás kizárólag acélból készül – a pallókat leverik, levibrálják, csak utána emelik ki a talajt.' },
  { s: 'A vízszintes pallózás előnye, hogy a pallók hossza nincs korlátozva, és beépítéskor nem rongálódnak, mert nem kell verni őket.', v: true, e: 'Akkor alkalmazzák, ha H ≫ m₀, és m₀ csak deciméteres nagyságrendű.' },
  { s: 'A keskeny munkaárokban kialakuló talajboltozódás miatt a talajnyomás a számításban külön igazolás nélkül csökkenthető.', v: false, e: 'A keskeny árok geometriája önmagában nem jogosít fel a talajnyomás csökkentésére: a boltozódás kedvező hatása csak megfelelően alátámasztott számítási modellel vehető figyelembe.' },
  { s: 'Kb. 3 m-nél szélesebb munkagödörnél már a dúcok kihajlásával is számolni kell.', v: true, e: 'Ilyenkor több irányú merevítés, ferde dúcok, vagy nagy átmérőjű acél csőtámaszok kellenek.' },
  { s: 'Két közbenső oszloppal és összekötéssel a széles gödör hosszú dúcának kritikus ereje megháromszorozódik.', v: false, e: 'Kilencszeresére nő: a kihajlási hossz mindkét síkban L/3 lesz, a kritikus erő pedig a hossz négyzetével fordítottan arányos.' },
  { s: 'Széles munkagödörben a ferde dúcokat az alaplemez előre elkészített belső részéhez is lehet támasztani.', v: true, e: 'A szélén ilyenkor rézsűs talajtámaszt (talajpadkát) hagynak, amit később szakaszosan bontanak.' },
  { s: 'A berlini dúcolat vízzáró, ezért magas talajvíz esetén is gazdaságos megoldás.', v: false, e: 'Talajvízmentes, száraz munkagödrök megoldása: a pallók között átszivárog a víz.' },
  { s: 'A berlini dúcolat acéltartóit jellemzően 4–6 m-es osztásban helyezik el.', v: false, e: 'Sűrűn, 1,5–2,5 m-enként helyezik el őket; sűrűbb kiosztást nagyobb terhek indokolhatnak.' },
  { s: 'Ha a jet-oszlopok osztástávolsága 10–20 cm-rel kisebb az átmérőnél, a fal kvázi vízzáró lehet.', v: true, e: 'Ez a nagy előnye a hagyományos berlini dúcolattal szemben.' },
  { s: 'Jet-grouting falnál az acéltag mérete a jet-oszlop átmérőjével arányosan tetszőlegesen növelhető.', v: false, e: 'A friss jetelt talaj sűrű folyadék: csak a fúrószárral átjárt függély és kb. 15–20 cm-es környezete fogadja be az acéltagot.' },
  { s: 'Az erősített önszilárduló zagyfalban a markolás és az acélgerendák elhelyezése után betont juttatnak a zagy helyére.', v: false, e: 'Nem kerül beton a zagy helyére: a cementtartalmú zagy maga szilárdul meg, és adja a fal vízzárását.' },
  { s: 'Az önszilárduló zagy 28 napos nyomószilárdsága jellemzően 0,5–1,4 MPa.', v: true, e: 'A terhet az 1–2 m-enként elhelyezett acélszelvények viszik; a zagy boltozódva adja át rájuk a talaj- és víznyomást.' },
  { s: 'Az acél szádpallók hornyos kapcsolata miatt vízzáró fal készíthető, és ideiglenes falnál a pallók visszahúzhatók.', v: true, e: 'A szádfal tartós és ideiglenes szerkezet is lehet; tartós felhasználásnál korrózióvédelem kell: vastagabb keresztmetszet és tűzihorganyzás.' },
  { s: 'A szádpallók lehajtásakor keletkező rezgések csak 2–3 m-re hatnak el, ezért beépített területen nem kell velük foglalkozni.', v: false, e: 'A rezgések 20–30 m-re is elhathatnak – meg kell vizsgálni, nem okoznak-e kárt a környező épületekben.' },
  { s: 'A vasbeton szádfalat elsősorban ideiglenes munkagödrökhöz használják, mert könnyen visszahúzható.', v: false, e: 'Tartós felhasználásra, élővizek mellett, partfalként használják. Nehéz, rosszul zár és nehezen verhető be: diesel verővel hajtják le, vízöblítéssel segítve.' },
  { s: 'Hézagos cölöpfalnál a cölöpköz jellemzően 20–60 cm, de legfeljebb a cölöp átmérőjének megfelelő méretű.', v: true, e: 'A vállalható hézag a talaj állékonyságától, átboltozódási képességétől függ.' },
  { s: 'Összemetsző cölöpfalnál minden cölöp vasalt, és a vasalt cölöpök készülnek elsőként.', v: false, e: 'Csak minden második cölöp vasalt. Előbb a nem vasalt (primer) cölöpök készülnek, majd közéjük kb. 10–12 cm átfúrással a vasaltak.' },
  { s: 'Hazánkban a cölöpfalak elsősorban talajvízszint feletti, nem vízzáró munkatér-határoló falként népszerűek.', v: true, e: 'Leggyakrabban CFA-technológiával készülnek; hazánkban főleg a hézagos kialakítás terjedt el.' },
  { s: 'A konzolos (egyéb megtámasztás nélküli) munkatér-határoló szerkezetek jellemzően csak kb. 4–6 m kiemelési mélységig állékonyak.', v: true, e: 'És csak akkor, ha közvetlenül mellettük nincs építmény. Mélyebb gödörnél egy vagy több szinten meg kell támasztani őket.' },
  { s: 'A talajhorgony a talajszeghez hasonlóan a teljes hosszán adja át az erőt a talajnak.', v: false, e: 'A horgony csak a befogott (injektált) szakaszon ad át erőt; a szabad szakasz csak közvetít a fej és a befogott szakasz között.' },
  { s: 'Helyszíni szereléssel állandó (tartós) talajhorgony is készíthető.', v: false, e: 'Helyszínen szerelve csak ideiglenes horgony készülhet; az állandó horgony üzemben készített gyártmány, teljes hosszán bordás védőcsőben.' },
  { s: 'A mechanikus („esernyős”) és az expandált testű horgonyt a passzív talajellenállás tartja, nem a köpenymenti nyírás.', v: true, e: 'Az injektált szakasszal befogott horgony viszont köpenymenti nyírással adja át az erőt – tömör szemcsés talajban és kemény agyagban ez a kedvező.' },
  { s: 'A kábelhorgony általában nagyobb erő felvételére készül, mint a rúdhorgony.', v: true, e: 'A feszítőkábeles (pászmás) horgony az általános, nagy erőre való megoldás; a csavarbordás magrúd kisebb erőre alkalmas.' },
  { s: 'A talajhorgony befogott szakaszának túl kell nyúlnia az aktív csúszólapon.', v: true, e: 'Különben a horgony a megcsúszó talajtömeggel együtt mozogna.' },
  { s: 'Hazánkban a fúrt, injektált talajhorgonyok jellemzően végleges, az építmény élettartamára szóló szerkezetek.', v: false, e: 'Szinte mindig ideiglenesek, legfeljebb 2 éves élettartamra. Az állandó horgony szigorúbb korrózióvédelmet, ellenőrizhetőséget és utánfeszíthetőséget kíván.' },
  { s: 'A legrövidebb talajhorgony kb. 8 m hosszú, mert a szabad és a befogott szakasz is legalább 4 m.', v: true, e: 'Jellemző hajlás 15–30°, hossz legfeljebb 25–30 m, befogási hossz 4–9 m, 3–7 pászma.' },
  { s: 'A horgonyokat a szilárdulás után a tervezett igénybevétel 120–130%-ára feszítik elő.', v: false, e: 'Szilárdulás (8–12 nap) után a tervezett igénybevétel 80–90%-ára feszítik elő, és minden horgonyról próbaterhelési jegyzőkönyv készül.' },
  { s: 'Passzív hátrahorgonyzásnál a feszítőerő hiánya miatt a fal mozgásai nagyobbak, jellemzően néhány centiméteresek.', v: true, e: 'A falat egy, a megtámasztott talajtömeg mögött kellő távolságban lévő szerkezethez (falhoz, cölöpsorhoz) kötik.' },
  { s: '10–15 m-nél hosszabb acél csőtámaszoknál a hőtágulásból eredő tengelyirányú nyomóerők már meghatározók.', v: true, e: 'A dúcelemet ezekre is méretezni kell; a csövek jellemzően S235–S355 acélból, 30–150 cm átmérővel készülnek.' },
  { s: 'Top-down építésnél a talajkiemelés a már elkészült támaszfödém felett, szabad ég alatt történik.', v: false, e: 'A kiemelés a támaszfödém alatt, szűk térben folyik – a szellőzést és a világítást biztosítani kell.' },
  { s: 'A top-down (milánói) módszernél a födémek zsaluállványzat nélkül, a talajra fektetve épülhetnek.', v: true, e: 'További előny a födémtámaszok nagy merevsége és a rövidebb építési idő.' },
  { s: 'A talajszegek szükséges hossza jellemzően a gödörmélység 0,1–0,3-szorosa.', v: false, e: 'A H mélységű gödörnél a szegek hossza a talajtól függően 0,6–1,2·H; a raszter jellemzően 0,5–1,0 (1,5) m.' },
  { s: 'Talajszegezésnél a gödröt a talaj állékonyságától függően 90–180 cm-es függőleges szakaszokban mélyítik.', v: true, e: 'Minden lépcsőben: szegek, betonacél háló, lőttbeton – majd a következő szakasz kiemelése.' },
  { s: 'A talajszegezés puha, plasztikus agyagban és szerves talajban is jól alkalmazható.', v: false, e: 'Nem alkalmazható puha, plasztikus agyagban, szerves talajban, törmelékes feltöltésben és görgeteges talajban.' },
  { s: 'A fagyasztott fal folyékony nitrogénnel gyorsabban elkészül, mint sólés hűtéssel.', v: true, e: 'Nitrogénnel (−196 °C) kb. 1–3 hét, sólével (kb. −30 °C) kb. 4–8 hét – a nitrogén viszont drága, ezért gyakran sólével tartják fenn a falat.' },
]);

const GL_TOPICS = [['t1', 'Áttekintés, rézsű'], ['t2', 'Dúcolás'], ['t3', EN ? 'Walls' : 'Falak'], ['t4', 'Megtámasztás'], ['t5', 'Talajszegezés'], ['t6', 'Különleges']];
// [fogalom, meghatározás, cél-horgony, témakör]; a lista betűrendben jelenik meg
const GLOSS = [
  ['palló', 'A talajfalat beterítő (függőleges vagy vízszintes) elem – régen 48 mm-es fa, ma többnyire acél csatornapalló.', '#ducolas', 't2'],
  [EN ? 'wale' : 'heveder', 'A pallókat összefogó, rájuk merőleges gerenda (fa vagy I/U acélszelvény); erre támaszkodnak a dúcok.', '#ducolas', 't2'],
  ['dúc', 'Nyomott elem, amely a szemközti talajfalakat egymásnak támasztja (gömbfa, I-tartó, cső, csavaros acéldúc).', '#ducolas', 't2'],
  ['m₀ (megtámasztás nélküli mélység)', 'Az a mélység, ameddig a függőleges talajfal talajvíz felett ideiglenesen megtámasztás nélkül megáll: m₀ = 4c/(nγ)·tg(45°+φ/2) − p/γ.', '#m0', 't2'],
  ['csatornapalló (Pátria, Union)', 'Vékony falú, profilos acél szádlemez árkok beterítésére – nem vízzáró kapcsolatú.', '#ducolas', 't2'],
  ['állított, utánhajtott, vízszintes, előrevert pallózás', 'A pallózás négy módja az m₀ és a H viszonya szerint.', '#pallozas', 't2'],
  ['dúcnyomás', 'A dúcolatra ható vízszintes talaj- és víznyomás. Az EC7 szerint p = K·σ′ + u, ahol K a fal mozgási állapotától függ (befeszített dúcolatnál nyugalmi vagy közbenső); a dúcerő a tervezési nyomás, a dúcok távolsága és a tehermagasság szorzata.', '#ducnyomas', 't2'],
  ['táblás dúcolat', 'Előregyártott, merevített acéltáblákból és állítható dúcokból álló, sokszor felhasználható dúcolókeret.', '#tablas', 't2'],
  ['ferde dúc', 'Széles munkagödörben a falat a gödör aljához vagy az alaplemezhez támasztó ferde elem; függőleges egyensúlyát is ellenőrizni kell.', '#ferde-duc', 't2'],
  [EN ? 'soil berm' : 'talajpadka', 'A fal mellett hagyott talajtámasz, amely a ferde dúcok beépítéséig a passzív ellenállásával tartja a falat.', '#ferde-duc', 't2'],
  ['berlini (Siemens) dúcolat', 'Sűrűn, 1,5–2,5 m-enként a talajba juttatott acél I, H vagy összekapcsolt U szelvények; közöttük a kiemeléssel lépést tartva fa- vagy betonpallók, illetve acélhálóval erősített lőttbeton.', '#berlini', 't3'],
  [EN ? 'jet-grout column' : 'jet-oszlop', 'Nagy nyomású (350–400 bar) cementhabarcs-sugárral felaprózott és kötőanyaggal kevert talajbeton oszlop (szimpla jettel 50–100 cm, dupla jettel kb. 120 cm); a jet-grouting fal eleme.', '#jetfal', 't3'],
  [EN ? 'soil concrete' : 'talajbeton', 'Helyben, kötőanyaggal összekevert talajból megszilárduló anyag: jet-groutinggal vagy mélykeveréssel előállított oszlop, tábla (panel), fal.', '#jetfal', 't3'],
  ['önszilárduló zagy', 'Bentonitzagy + cement: a rést megtámasztja, majd maga szilárdul meg (0,5–1,4 MPa).', '#zagyfal', 't3'],
  ['CSM / trenchmix / colmix', 'Nedves mélykeverési eljárások: marókerekes tábla (CSM, Cutter Soil Mixing), láncos keverő (folyamatos árok), illetve oszlopszerű keverés egymásba metsző oszlopokkal.', '#dsmfal', 't3'],
  ['szádpalló', 'Hornyos zárakkal egymáshoz kapcsolt, a talajba vert/vibrált/sajtolt elem (főleg acél: Larssen, Hoesch).', '#szadfal', 't3'],
  ['zár (horony)', 'A szádpallók kapcsolata; ez teszi a falat folytonossá és vízzáróvá.', '#szadfal', 't3'],
  ['hézagos / érintkező / összemetsző cölöpfal', 'Cölöpfal-kialakítások: résekkel, egymást érintő, illetve egymásba fúrt cölöpökkel (ez utóbbi vízzáró).', '#colopfal', 't3'],
  ['primer / szekunder cölöp', 'Összemetsző falnál előbb a vasalatlan (primer) cölöpök, majd közéjük, átfúrással a vasalt (szekunder) cölöpök készülnek.', '#colopfal', 't3'],
  [EN ? 'capping beam' : 'fejgerenda', 'A cölöpök (falelemek) felső síkját összefogó vasbeton gerenda – a megtámasztások ide is kapcsolódhatnak.', '#colopfal', 't3'],
  [EN ? 'waling beam' : 'mellgerenda', 'Mélyebb szinten a fal oldalára rögzített teherelosztó gerenda, amelyhez horgonyok vagy csőtámaszok kapcsolódnak.', '#csotamasz', 't4'],
  ['résvezető gerenda', 'A rés két oldalán készülő, 1,0–1,5 m magas vasbeton gerendapár: vezeti a réskanalat, megtámasztja a felső laza talajt, és ez a kitűzési alapbázis.', '#resfal', 't3'],
  ['bentonitos résiszap', 'Víz és benne diszpergált bentonit (ρ = 1,03–1,12 g/cm³): megakadályozza a talajvíz beáramlását, és ellensúlyozza a rés falára ható víz- és talajnyomást.', '#resfal', 't3'],
  ['hydrofraise (réshasító)', 'Marókerekes résfalgép: a felaprózott talajt a bentonitos zaggyal együtt szivattyúzza ki; a telepen a talajt leválasztják, a megtisztított zagy visszakerül a résbe.', '#resfal', 't3'],
  ['szakaszoló palló', 'A réstábla végére beemelt elem; a belefűzött vízzáró duzzadószalag zárja a táblák közti hézagot.', '#resfal', 't3'],
  [EN ? 'soil nail' : 'talajszeg', 'A talajfalba vert (injektálás nélküli) vagy fúrt és injektált, jellemzően 20–28 mm-es betonacél; a teljes hosszán dolgozik.', '#szegezes', 't5'],
  ['lőttbeton', 'Felületre lőtt beton (szegezésnél 8–15 (20) cm, betonacél hálóval).', '#szegezes', 't5'],
  [EN ? 'anchor head' : 'horgonyfej', 'A horgonyerőt a falra átadó szerkezet: alátét, lehorgonyzó elem (ék, anya).', '#horgony', 't4'],
  [EN ? 'strand anchor' : 'kábelhorgony (pászmás horgony)', 'Feszítőkábelekből (pászmákból) álló, injektált szakasszal befogott horgony: általános, nagy erőre; a fejben kúpos ékek rögzítik.', '#horgonyfajtak', 't4'],
  [EN ? 'bar anchor' : 'rúdhorgony', 'Csavarbordás acél magrúddal készülő injektált horgony: kisebb erőre; a fejben alátét és anya rögzíti.', '#horgonyfajtak', 't4'],
  [EN ? 'removable anchor' : 'visszabontható horgony', 'Olyan ideiglenes kábelhorgony, amelynek kábelei a munka végén egyenként kihúzhatók a befogott szakaszból.', '#horgonyfajtak', 't4'],
  [EN ? 'expander body anchor' : 'expandált testű horgony', 'A furatba helyezett acéltestet cementhabarccsal „felfújják”; a horgonyt a passzív talajellenállás tartja – puha agyagban kedvező.', '#horgonyfajtak', 't4'],
  [EN ? 'permanent anchor' : 'állandó (tartós) horgony', 'A szerkezet élettartamára készülő horgony: teljes hosszán bordás védőcsőben van, belül is habarccsal feltöltve; ellenőrizhető és utánfeszíthető.', '#horgonyfajtak', 't4'],
  ['szabad szakasz', 'A horgony fej és befogott szakasz közötti része – védőcsőben csúszik, nem ad át erőt a talajnak.', '#horgony', 't4'],
  ['befogott szakasz', 'A horgony injektált teste (jellemzően 4–9 m), amely az aktív csúszólapon túl adja át az erőt a talajnak.', '#horgony', 't4'],
  ['pászma', 'Nagy szilárdságú acél sodrony; egy horgonyban jellemzően 3–7 db.', '#horgony', 't4'],
  ['előfeszítés', 'A horgony megfeszítése szilárdulás után a tervezett igénybevétel 80–90%-ára, majd rögzítése a fejen.', '#horgony', 't4'],
  ['aktív csúszólap (szakadólap)', 'A fal mögötti megcsúszni hajlamos talajék határa; a horgonyok befogott szakasza és a depóniák ezen kívül legyenek.', '#horgony', 't4'],
  ['acél csőtámasz', 'Nagy átmérőjű (30–150 cm) acélcső, amely a szemközti falakat támasztja össze – hőtágulásra is méretezni kell.', '#csotamasz', 't4'],
  ['top-down (milánói) módszer', 'Előbb a munkatér-határoló falak és a felső födém készül, a kiemelés a födémek alatt halad lefelé.', '#topdown', 't4'],
  ['passzív horgony', 'Feszítés nélküli kikötés egy hátrébb, a szakadólapon kívül lévő falhoz vagy cölöpsorhoz.', '#passziv', 't4'],
  ['fagyasztócső', 'Zárt végű külső cső benne ejtőcsővel; a hűtőközeg (sólé vagy folyékony nitrogén) ebben kering.', '#fagyasztas', 't6'],
  ['sólé', 'Kalcium-klorid-oldat, amelyet hűtőgép kb. −25…−40 °C-ra hűt, és zárt körben áramoltat a fagyasztócsövekben.', '#fagyasztas', 't6'],
  ['cellás gát', 'Homokkal töltött, egyenes gerincű szádpallókból álló acélcellák – önálló gravitációs szerkezet élővízben.', '#gat', 't6'],
  ['kontraktor eljárás', 'Víz alatti betonozás csövön át úgy, hogy a cső vége végig a friss betonban marad.', '#gat', 't6'],
  ['felúszás', 'A víznyomás felfelé emelő hatása a munkagödör alján; ellene súly és/vagy húzott cölöpök (horgonyok) tartanak.', '#vizalatti', 't6'],
  ['munkagödör, munkaárok', 'Egy egész építmény számára kiemelt gödör; a munkaárok keskeny, jellemzően legfeljebb 1–3 m széles munkagödör vonalas létesítményekhez (közművekhez), amelyet a munka végén visszatemetnek.', '#fogalmak', 't1'],
  ['rézsűs kiemelés', 'Szerkezet nélküli munkatérhatárolás: sok helyet és nagy talajkiemelést igényel; kohéziómentes talajban β ≤ φ, a 3–5 m-nél magasabb rézsűbe padka kerül, és a szakadólapon belül nem deponálunk.', '#rezsu', 't1'],
  ['ideiglenes és végleges határolás', 'Az ideiglenes határolás szerepe a felszín alatti építmény elkészültével megszűnik; a végleges az építmény része lesz (mélygarázs, aluljáró, alagút).', '#egyensuly', 't1'],
  ['kihajlás', 'A karcsú, nyomott dúc oldalirányú kitérése a teherbírás kimerülése előtt; a kritikus erő a dúchossz négyzetével csökken: N<sub>cr</sub> = π²·E·I/L².', '#kihajlas', 't2'],
  ['nyugalmi talajnyomás (K<sub>0</sub>)', 'Befeszített, merev dúcolatnál, ha a fal alig mozdulhat el: K<sub>0</sub> = 1 − sin φ′ (Jáky József képlete); a kohézió itt nem csökkenti a nyomást.', '#ducnyomas', 't2'],
  ['összetámasztás', 'Széles gödörben a hosszú dúcokat közbenső oszlopok és összekötések fogják meg; két oszloppal a kihajlási hossz L/3, a kritikus erő mindkét irányban kilencszeres.', '#osszetamasztas', 't2'],
  ['befogott támszerkezet', 'A munkatér feneke alá nyúló fal, amelyet részben vagy egészben a gödörfenék alatti befogás tart; négy csoportja a hézagos erősítésű fal, a szádfal, a cölöpfal és a résfal.', '#falak', 't3'],
  [EN ? 'ground anchor' : 'talajhorgony', 'Előfeszített, fúrt, injektált húzott elem: a fal erejét a befogott szakaszon, az aktív csúszólapon túl adja át a talajnak; 15–30°-os hajlású, legfeljebb 25–30 m hosszú.', '#horgony', 't4'],
  ['fogás (talajszegezésnél)', 'Egy-egy 0,9–1,8 m-es kiemelési lépcső; a következő csak akkor jöhet, ha a lőttbeton legalább 72 órás, vagy elérte a kb. 10,5 MPa szilárdságot.', '#szegezes-epites', 't5'],
  ['kihúzó próba', 'A szeget üreges sajtó húzza ki a falból: előbb próbaszegeken, majd szúrópróbaszerűen a beépített szegeken (a német gyakorlatban legalább 3 %-on).', '#szegezes-reszletek', 't5'],
  ['fagyemelés', 'A víz fagyáskor kb. 9 %-kal tágul: a fagyasztott fal környezetében a talaj megemelkedhet, felengedéskor pedig olvadási süllyedés jöhet.', '#fagyasztas', 't6'],
  ['szabadmagasság', 'Amennyivel a gát koronája a mértékadó vízszint fölé ér – legalább kb. 0,9 m, illetve a várható hullámmagasságnál több.', '#gat', 't6'],
  ['víz alatti betonlemez', 'A víz alatt kiemelt gödör 1–1,5 m vastag, víz alatt betonozott alja, amelyet 2,5–3,5 m-es rácsban húzott cölöpök tartanak lent a felhajtóerő ellen.', '#vizalatti', 't6'],
];

register('glossary', (root) => {
  const LOC = EN ? 'en' : 'hu';
  const plain = (s) => s.replace(/<[^>]+>/g, '');
  const norm = (s) => plain(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  // betűrend: HTML és a névelő nélkül (angolul a „the”, „a”, „an” sem számít)
  const skey = (s) => plain(s).replace(/^(the|an|az|a)\s+/i, '');
  const GL = GLOSS.slice().sort((p, q) => skey(p[0]).localeCompare(skey(q[0]), LOC));
  const TN = Object.fromEntries(GL_TOPICS);
  const inp = h('input', { type: 'search', class: 'tz-in', placeholder: 'Keresés a fogalmak között… (pl. horgony, palló, zagy)', 'aria-label': 'Keresés a fogalomtárban' });
  const cnt = h('span', { class: 'tz-cnt' });
  let topic = 'all';
  const chips = h('div', { class: 'tz-chips', role: 'group', 'aria-label': 'Szűrés témakörre' });
  const mk = (k, t) => { const b = h('button', { type: 'button', class: k === topic ? 'on' : '' }, t); b.addEventListener('click', () => { topic = k; [...chips.children].forEach((x) => x.classList.toggle('on', x === b)); render(); }); return b; };
  chips.append(mk('all', 'Mind'), ...GL_TOPICS.map(([k, t]) => mk(k, t)));
  const list = h('dl', { class: 'tz-list' });
  root.append(h('div', { class: 'tz-bar' }, inp, cnt), chips, list);
  const render = () => {
    const q = norm(inp.value.trim());
    clear(list);
    let n = 0;
    for (const [t, d, href, tp] of GL) {
      if (topic !== 'all' && tp !== topic) continue;
      if (q && !norm(t + ' ' + d).includes(q)) continue;
      n++;
      list.append(h('div', { class: 'tz-gi', 'data-t': tp }, h('span', { class: 'tz-tp' }, TN[tp]), h('dt', { html: t }), h('dd', {}, h('span', { html: d }), h('a', { href }, 'Ugrás a fejezethez →'))));
    }
    cnt.textContent = `${n} / ${GLOSS.length} fogalom`;
    if (!n) list.append(h('p', { class: 'muted' }, 'Nincs találat – próbálj rövidebb szórészletet.'));
  };
  inp.addEventListener('input', render);
  render();
});

/* ---------------------------------------------------------------- 11.1 rendezőjáték: vízzáró vagy nem vízzáró? */
const SRT = [
  { t: 'Acél szádfal', k: 'v', e: 'A hornyos zárak teszik a falat folytonossá és vízzáróvá; ideiglenes falként a pallók visszahúzhatók.' },
  { t: 'Összemetsző cölöpfal', k: 'v', e: 'A vasalt cölöpök 10–12 cm-t fúrnak a szomszédos, vasalatlan cölöpökbe: vízzáró fal készíthető vele, de a résfalnál ritkábban gazdaságos.' },
  { t: 'Résfal', k: 'v', e: 'Zagy alatt betonozott táblákból áll; a vízzáró agyagba kötve a talajvizet is kizárja – mint a MOL Campus 16 m mély gödrénél.' },
  { t: 'Jet-grouting fal sűrű osztással', k: 'v', e: 'Ha az oszlopok osztása 10–20 cm-rel kisebb az átmérőnél, a fal kvázi vízzáró – ez a nagy előnye a berlini dúcolattal szemben.' },
  { t: 'Erősített önszilárduló zagyfal', k: 'v', e: 'A megszilárdult zagy vízáteresztése ≈ 10<sup>−9</sup> m/s, mint egy agyagrétegé: kvázi vízzáró határolásra ez az optimális technológia.' },
  { t: 'Erősített mélykevert fal (CSM)', k: 'v', e: 'Ideiglenes munkatér-határoló és szivárgásgátló fal; a talajbeton vízáteresztése ≈ 10<sup>−8</sup> m/s.' },
  { t: 'Fagyasztott fal', k: 'v', e: 'A megfagyott pórusvíz összeragasztja a szemcséket: a fal egyszerre vízzáró és teherbíró – az áramló talajvíz viszont meghiúsíthatja a záródást.' },
  { t: 'Berlini dúcolat', k: 'n', e: 'A pallók között átszivárog a víz: csak ideiglenes munkatérhatárolásként, talajvíz felett alkalmazható.' },
  { t: 'Hézagos cölöpfal', k: 'n', e: 'A cölöpök között a talaj átboltozódik: talajvíz felett vagy csak szezonális rétegvizekkel érintett kiemelésnél használják.' },
  { t: 'Érintkező cölöpfal', k: 'n', e: 'A cölöpök hézag nélkül, egymás mellé kerülnek – mégsem vízzáró. Akkor választják, ha a talaj nem állékony, de vízzárás nem kell.' },
  { t: EN ? 'Soil-nailed wall' : 'Talajszegezett fal', k: 'n', e: 'Magas és áramló talajvíz esetén csak folyamatos víztelenítés mellett alkalmazható; a rétegvizet felületszivárgó vagy dréncső vezeti át a falon.' },
  { t: 'Csatornapallós dúcolat (Pátria, Union)', k: 'n', e: 'A vékony szádlemezek kapcsolata nem vízzáró: csak dúcolásra valók, víztelenítésre nem.' },
  { t: 'Cölöpfal jet-oszlopos hézagokkal', k: 'n', e: 'Nem vízzáró, de vízteleníthető munkateret ad – kisebb technológiai erőfeszítéssel, mint az összemetsző cölöpfal.' },
  { t: 'Vasbeton szádfal', k: 'n', e: 'Nehéz, nehezen verhető elemek, amelyek rosszul zárnak – tartós partfalként, kikötőknél használják.' },
];
register('mt-rendezo', (root) => {
  const { viz } = shell(root, { layout: 'wide', out: false });
  const pool = h('div', { class: 'rsz-pool', 'aria-label': 'Besorolásra váró megoldások' });
  const bin = (k, t, sub) => h('div', { class: 'rsz-bin', 'data-k': k, tabindex: 0, role: 'button' }, h('div', { class: 'rsz-bin-h' }, h('b', {}, t), h('small', {}, sub)), h('div', { class: 'rsz-bin-l' }));
  const binV = bin('v', 'Vízzáró', 'a kvázi vízzáró is');
  const binN = bin('n', 'Nem vízzáró', 'talajvíz felett vagy víztelenítéssel');
  const fb = h('div', { class: 'verdict rsz-fb', 'aria-live': 'polite' });
  const score = h('span', { class: 'rsz-score' });
  const bSol = h('button', { type: 'button', class: 'btn btn-line btn-sm' }, 'Megoldás');
  const bRe = h('button', { type: 'button', class: 'btn btn-line btn-sm' }, 'Újrakezdés');
  viz.append(h('div', { class: 'rsz-gbar' }, score, h('span', { style: { flex: 1 } }), bSol, bRe), pool, h('div', { class: 'rsz-bins' }, binV, binN), fb);
  const bins = [binV, binN];
  let st, sel = null;
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const upd = () => { score.innerHTML = `Besorolva: <b>${st.done}/${SRT.length}</b> · elsőre jó: <b>${st.first}</b>`; };
  const select = (i) => { sel = i; $$('.rsz-chip', pool).forEach((c) => c.classList.toggle('sel', +c.dataset.i === i)); bins.forEach((b) => b.classList.toggle('armed', i !== null)); };
  const binAt = (x, y) => bins.find((b) => { const r = b.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }) || null;
  function place(i, k, quiet) {
    const it = SRT[i], c = $(`.rsz-chip[data-i="${i}"]`, pool); if (!c) return;
    if (it.k === k) {
      if (!st.tried.has(i) && !quiet) st.first++;
      st.done++; c.classList.remove('sel'); c.classList.add('placed', 'ok');
      $('.rsz-bin-l', k === 'v' ? binV : binN).append(c);
      if (!quiet) { fb.dataset.s = 'ok'; fb.innerHTML = `<b>✓ ${it.t}</b>${it.e}`; }
    } else {
      st.tried.add(i); c.classList.remove('bad'); void c.offsetWidth; c.classList.add('bad');
      fb.dataset.s = 'bad'; fb.innerHTML = `<b>✗ Nem egészen – ${it.t}</b>${it.e}`;
    }
    select(null); upd();
    if (st.done === SRT.length && !quiet) { fb.dataset.s = 'ok'; fb.innerHTML = `<b>Kész!</b>Mind a ${SRT.length} megoldást besoroltad, ebből ${st.first} elsőre sikerült. Ne feledd: a vízzáró fal is csak akkor ér valamit, ha a vízzáró rétegbe köt – vagy ha a gödör alját is lezárjuk.`; }
  }
  function chip(i) {
    const c = h('button', { type: 'button', class: 'rsz-chip', 'data-i': i }, SRT[i].t);
    let drag = null;
    c.addEventListener('pointerdown', (e) => { if (c.classList.contains('placed')) return; drag = { x: e.clientX, y: e.clientY, on: false }; try { c.setPointerCapture(e.pointerId); } catch (x) { } });
    c.addEventListener('pointermove', (e) => {
      if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on && Math.hypot(dx, dy) > 6) { drag.on = true; c.classList.add('drag'); select(null); }
      if (drag.on) { c.style.transform = `translate(${dx}px, ${dy}px)`; const b = binAt(e.clientX, e.clientY); bins.forEach((x) => x.classList.toggle('hover', x === b)); }
    });
    c.addEventListener('pointerup', (e) => {
      if (!drag) return; const was = drag.on; drag = null; c.classList.remove('drag'); c.style.transform = ''; bins.forEach((x) => x.classList.remove('hover'));
      if (c.classList.contains('placed')) return;
      if (was) { const b = binAt(e.clientX, e.clientY); if (b) place(i, b.dataset.k); } else select(sel === i ? null : i);
    });
    c.addEventListener('pointercancel', () => { drag = null; c.classList.remove('drag'); c.style.transform = ''; });
    return c;
  }
  bins.forEach((b) => {
    b.addEventListener('click', () => { if (sel !== null) place(sel, b.dataset.k); });
    b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && sel !== null) { e.preventDefault(); place(sel, b.dataset.k); } });
  });
  function reset() {
    st = { first: 0, done: 0, tried: new Set() }; sel = null;
    clear(pool); bins.forEach((b) => { clear($('.rsz-bin-l', b)); b.classList.remove('armed'); });
    shuffle(SRT.map((x, i) => i)).forEach((i) => pool.append(chip(i)));
    fb.dataset.s = ''; fb.innerHTML = '<b>Kezdd el!</b>Húzd a megoldásokat a megfelelő dobozba – vagy koppints egy kártyára, majd a dobozra.';
    upd();
  }
  bRe.addEventListener('click', reset);
  bSol.addEventListener('click', () => {
    SRT.forEach((it, i) => place(i, it.k, true));
    fb.dataset.s = ''; fb.innerHTML = '<b>Megoldás</b>Minden megoldás a helyére került. Az Újrakezdés gombbal újra próbálhatod.';
  });
  reset();
});
