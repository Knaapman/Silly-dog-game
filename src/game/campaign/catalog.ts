// Coordinates are local to the district, heights are relative to the park floor.
// This data also supplies the offline statistics allowlist. Keep it free of runtime imports.
export type Action = 'call' | 'carry' | 'jump' | 'build' | 'catch' | 'play' | 'run' | 'race' | 'surf' | 'ride' | 'toss' | 'story' | 'lights' | 'music' | 'fireworks';
export type Step = { area:number; x:number; z:number; y:number; action:Action; icon:string; hint:string };
export type ActivityDefinition = {
  id:string; area:number; title:string; icon:string; kind:'local'|'finale'|'extra'; steps:Step[];
};
export const chapters = [[-1,-5,-7],[-3,-9],[-4,-6],[-8],[-2]];
export const names = ['Welkom thuis','Samen bouwen','Op ontdekking','De grote opening','De laatste droom','Samen op avontuur'];
export const finales = ['bear','kite','chick','lights','feast'];
export const activities:ActivityDefinition[] = [];
const s = (area:number,x:number,z:number,action:Action,icon:string,hint:string,y=0):Step => ({area,x,z,action,icon,hint,y});
function quest(id:string, title:string, icon:string,...steps:Step[]) {
  const kind = finales.includes(id) ? 'finale' : steps.length === 9 ? 'extra' : 'local';
  activities.push({ id,title,icon,area:steps[0].area,steps,kind });
}
const here = (area:number) => (x:number,z:number,action:Action,icon:string,hint:string,y=0) => s(area,x,z,action,icon,hint,y);
const v=here(-1), f=here(-5), b=here(-7), w=here(-3), t=here(-9), d=here(-4), i=here(-6), k=here(-8), m=here(-2);

// Keep the stage, replay pads and the last stops of the quests together.
export const stage = {x:-37, z:24};
export const buttonX = (i:number) => (i-1)*4;
export const dinoGarden = {x:-48, z:23.5};
export const nursery = {x:30, z:14};
export const pirateBay = {x:24, z:37};

quest('post','De eerste uitnodiging','💌',
  v(5,13,'carry','💌','Pak de feestbrief'), v(9,34,'build','📮','Zet de brievenbus recht'),
  v(-9,34,'call','🧑‍🍳','Nodig de kok uit'));
quest('cart','Opa’s kar','🛞',
  v(-14,12,'catch','🛞','Vang het rollende wiel'),v(22,34,'build','🔧','Zet het wiel op de kar'),
  v(6,-3,'ride','🛒','Stap in en rijd een stukje met de kar'),v(-12,10,'call','👴','Roep opa'));
quest('fire','De kleine brandweer','🚒',
  v(20,-12,'carry','🪣','Neem een emmer mee'),v(5,-5,'catch','💧','Vang drie druppels'),
  v(16,9,'ride','🚒','Stap in en roep om te spuiten'),v(-18,-10,'call','🐈','Roep de kat uit de boom'));
quest('cook','Pannenkoekenfeest','🥞',
  v(-23,41,'carry','🥚','Haal eieren bij de winkel'),v(-14,36,'catch','🥛','Vang de melk'),
  v(-9,34,'play','🥣','Roer mee met het ritme'),v(-6,40,'jump','🥞','Gooi de pannenkoek omhoog'));
quest('vet','Een zere poot','🩹',
  v(-18,17,'carry','🐶','Neem de puppy mee'),v(-22,34,'build','🩹','Wikkel het verband om zijn poot'),
  v(-28,29,'run','🐾','Loop samen een proefrondje'),v(-22,34,'play','💗','Luister naar zijn hartje'));

quest('lambs','Lammetjes in het gras','🐑',
  f(5,11,'catch','🐑','Vang de lammetjes'),f(21,15,'carry','🌿','Neem vers gras mee'),
  f(26,7,'run','🐾','Leid de kudde naar het hek'),f(14,-6,'call','🐑','Roep moeder schaap'));
quest('chicks','Kuikens op een rij','🐥',
  f(-17,9,'carry','🌽','Haal maïs voor de kuikens'),f(-7.5,.5,'race','🐥','Speel de Hooibaalsprint'),
  f(-14,-15,'build','🪹','Maak een warm nest'));
quest('harvest','De reuzenoogst','🥕',
  f(14,24,'build','🌱','Plant de zaadjes'),f(22,29,'catch','💧','Geef de plantjes water'),
  f(9,22,'jump','🥕','Trek de wortels uit de grond'),f(-12,21,'carry','🧺','Vul de oogstmand'));
quest('tractor','Tractorpech','🚜',
  f(-22,14,'carry','🔧','Haal de sleutel'),f(-25,22,'build','🚜','Repareer de motor'),
  f(4,1,'ride','🚜','Stap in en rijd met de tractor'),f(4,17,'call','📯','Toeter bij de schuur'));
quest('apples','De boomgaard','🍎',
  f(25,-17,'jump','🌳','Schud de appelboom'),f(27,-24,'catch','🍎','Vang de appels'),
  f(19,-28,'build','🧃','Bouw de fruitpers'),f(8,-21,'play','🍏','Pers op de maat'));

quest('surf','Kampioen van de golven','🏄',
  b(17,12,'carry','🏄','Kies een plank'),b(53.8,32,'surf','🌊','Surf naar de overkant'),
  b(36,15,'jump','🐬','Spring met de dolfijnen'),b(22,14,'play','🐚','Speel het schelpenlied'));
quest('tower','Licht in de mist','🔦',
  b(11,-9,'carry','💡','Neem de lamp mee'),b(8,2,'race','🗼','Speel de Vuurtorensprint'),
  b(40.5,-22.67,'build','🔆','Herstel het licht',6.25));
quest('castle','Het zandpaleis','🏰',
  b(-10,14,'carry','🪣','Vul je emmer'),b(-15,23,'build','🏰','Stapel de torens'),
  b(-24,17,'catch','🐚','Vang de schelpen'),b(-15,23,'jump','🚩','Plant de vlag'));
quest('dive','Het verdwenen rif','🐠',
  b(11,-23,'carry','🤿','Neem de duikbril mee'),b(21,-33,'catch','🐠','Red de verdwaalde vissen'),
  b(31,-36,'build','🪸','Plant nieuw koraal'),b(10,-29,'call','🐡','Roep de vissen naar het aquarium'));
quest('boat','Naar Pirateneiland','⛵',
  b(-16,5,'build','⛵','Hijs het zeil'),b(-21,9,'ride','⛵','Vaar met het rode vlot naar het eiland'),
  b(-43,25,'play','🔐','Speel de code van de grot'),b(-36,21,'jump','🪙','Spring op de schatkist'));

quest('crane','Hoog in de kraan','🏗️',
  w(-9,9,'carry','🪝','Haal de haak'),w(-18,18,'catch','📦','Vang de slingerende vracht'),
  w(-25,14,'build','🏗️','Zet de toren recht'));
quest('robot','Mijn dansrobot','🤖',
  w(17,14,'carry','🔋','Neem de batterij mee'),w(8,5,'race','🤖','Kies de blokken van je robot'),
  w(16,-9,'play','🎵','Leer de robot dansen'));
quest('truck','Bijzondere vracht','🚚',
  w(20,25,'build','📦','Stapel de dozen'),w(5,0,'ride','🚚','Stap in en rijd met de vrachtwagen'),
  w(-13,22,'catch','🧱','Los de stenen'),w(-20,25,'call','📣','Roep de bouwers'));
quest('blocks','De kleurentrap','🧱',
  w(-22,-14,'carry','🟨','Pak het gele blok'),w(-12,-19,'build','🧱','Bouw de trap'),
  w(-3,-25,'jump','⬆️','Spring naar de vlag'));
quest('bridge','De wiebelbrug','🌉',
  w(12,-21,'catch','🪵','Vang de planken'),w(25,-17,'carry','🔨','Haal de hamer'),
  w(34,-8,'build','🌉','Leg het brugdek'),w(35,4,'run','🐾','Probeer de brug uit'));

quest('owl','Uiltje zoekt een nest','🦉',
  t(11,14,'catch','🪶','Vang zachte veren'),t(19,22,'carry','🦉','Neem het uiltje mee'),
  t(-11,8,'build','🪹','Maak een nest'),t(-13,-18,'call','🦉','Roep de uilenfamilie',6));
quest('notes','Zingende paddenstoelen','🍄',
  t(-8,18,'jump','🍄','Maak de paddenstoel wakker'),t(5,24,'play','🎵','Speel de lage tonen'),
  t(17,16,'play','🎶','Speel de hoge tonen'),t(9,8,'call','🐿️','Roep het boskoor'));
quest('zip','De boomtoppenlijn','🪢',
  t(-18,5,'carry','🪢','Pak het touw'),t(-13,-18,'build','⚙️','Span de kabel',6),
  t(-38,9,'call','🔔','Zoef omlaag en luid de bel'));
quest('cave','De echogrot','🔦',
  t(-26,12,'carry','🔦','Haal een zaklamp'),t(-33,17,'play','🦇','Speel de echo terug'),
  t(-21,16,'catch','✨','Vang de vuurvliegjes'),t(-30,20,'call','💎','Laat de grot oplichten'));
quest('treehouse','Een huis in de boom','🛖',
  t(-17,30,'catch','🪵','Verzamel de balken'),t(-26,34,'build','🪜','Maak een ladder'),
  t(-26,23,'build','🛖','Leg het dak erop',4),t(-26,23,'jump','🚩','Hijs de vlag',4));

quest('eggs','De verloren eieren','🥚',
  d(13,15,'carry','🪹','Breng een mandje'),d(9,3,'race','🥚','Speel de Vulkaansprong'),
  d(nursery.x,nursery.z,'call','🦕','Roep de kleintjes naar huis'));
quest('saddle','Mijn eerste zadel','🦖',
  d(-18,8,'catch','🍎','Vang appels'),d(-27,13,'build','🧵','Maak het zadel'),
  d(-16,20,'run','🐾','Loop een proefrit'));
quest('safari','Op reuzensafari','🔎',
  d(7,21,'carry','🔎','Haal het vergrootglas'),d(16,28,'run','🐾','Volg de grote poten'),
  d(32,21,'play','🥁','Stamp als een dino'),d(nursery.x,nursery.z,'call','🦕','Roep de kudde'));
quest('fossils','Het skelet','🦴',
  d(-12,-14,'carry','⛏️','Haal een pikhouweel'),d(-23,-19,'jump','🪨','Breek de stenen open'),
  d(-30,-10,'catch','🦴','Verzamel botten'),d(-17,-5,'build','🦖','Zet het skelet in elkaar'));
quest('grotto','Onder de vulkaan','🌋',
  d(4,-16,'carry','🕯️','Pak de lantaarn'),d(14,-24,'play','💎','Raak de zingende stenen'),
  d(26,-15,'run','🔥','Ontwijk de hete plekken'),d(31,-9,'jump','🌋','Laat de vulkaan bruisen'));

quest('sled','De slee van de post','🛷',
  i(-14,11,'carry','📦','Laad de pakjes'),i(7,-1,'ride','🛷','Neem de slee naar de finish'),
  i(12,16,'jump','🎁','Bezorg het pakje'));
quest('pins','Sneeuwbowlen','🎳',
  i(8,9,'build','⚪','Rol een sneeuwbal'),i(-.9,-4.5,'race','🎳','Speel de Sneeuwtopsprint'),
  i(-12,-13,'call','🏆','Vier je worp'));
quest('snowman','De sneeuwvriend','⛄',
  i(12,21,'catch','❄️','Vang de vlokken'),i(24,16,'build','⛄','Stapel drie sneeuwballen'),
  i(18,9,'carry','🥕','Haal een wortel'),i(24,16,'jump','🎩','Zet zijn hoed op'));
quest('crystals','De ijsgrot','💎',
  i(-22,27,'carry','🔦','Pak je lamp'),i(-29,21,'jump','🧊','Maak het ijs los'),
  i(-36,15,'play','💎','Speel de kristallen melodie'));
quest('lift','De stilgevallen lift','🚠',
  i(-14,-6,'carry','⚙️','Neem het tandwiel mee'),i(-23,-13,'build','🚠','Herstel de lift'),
  i(-18,-24,'catch','🧤','Vang de wanten'),i(26,-10,'ride','🚠','Ga met de lift naar de top'));

quest('song','Het spokenkoor','👻',
  k(8,13,'carry','🎤','Pak de microfoon'),k(-6,7,'race','👻','Kies de stemmen van het koor'),
  k(-12,12,'play','🎵','Geef het slotakkoord'));
quest('bumper','Botsbalbeker','⚽',
  k(14,16,'build','🥅','Bouw het doel'),k(25,11,'catch','⚽','Vang de botsballen'),
  k(-13.22,-23,'ride','🚗','Stap in en stuur je botsauto'));
quest('ducks','De eendenvijver','🦆',
  k(-12,-14,'carry','🥎','Haal je werpbal'),k(0,-5.7,'toss','🦆','Mik op een eendje en gooi'),
  k(-26,-13,'call','🦆','Roep de moeder'));
quest('coaster','De grote achtbaan','🎢',
  k(12,-13,'carry','🎟️','Pak je kaartje'),k(23,-22,'build','🎢','Verbind de rails'),
  k(30,-13,'jump','🚩','Spring naar de vlag'),k(25,-6.1,'ride','🎢','Rijd een rondje in de achtbaan'));
quest('claw','De grijpmachine','🧸',
  k(-18,16,'carry','🪙','Haal een muntje'),k(-40,-7.94,'ride','🧸','Roep bij groen om de beer te grijpen'),
  k(-33,-2,'build','🎁','Pak de prijs in'));

quest('comets','Sterrenregen','☄️',
  m(14,18,'carry','🌠','Pak de sterrenmand'),m(6,10,'race','☄️','Speel Wolkenzigzag'),
  m(17,10,'call','🌌','Laat de kometen los'));
quest('whale','De zingende walvis','🐋',
  m(-14,12,'catch','💧','Vang de wolkendruppels'),m(-26,18,'play','🐋','Zing met de walvis'),
  m(-20,27,'jump','🌈','Spring door de regenboog'));
quest('bunny','Het vliegkonijn','🐇',
  m(21,-10,'carry','🥕','Haal een wortel'),m(31,-17,'run','🐇','Volg de wolkenpootjes'),
  m(23,-26,'catch','🪽','Vang de veertjes'),m(15,-14,'call','🐰','Roep het konijn terug'));
quest('stars','De sterrenkaart','✨',
  m(-14,-14,'carry','🔭','Haal de sterrenkijker'),m(-24,-23,'catch','⭐','Vang drie sterren'),
  m(-32,-13,'build','🌟','Verbind het sterrenbeeld'));
quest('palace','Het droomkasteel','🏰',
  m(10,23,'carry','🔑','Zoek de gouden sleutel'),m(24,31,'play','🔐','Speel de geheime code'),
  m(32,23,'build','🏰','Bouw de torens'),m(21,17,'jump','👑','Pak de droomkroon'));

// The first four finales retain their existing physical objects, controllers and checkpoints.
quest('bear','Feest voor Beer','🧸',v(-8.5,21,'story','💌','Help Beer met zijn feest'));
quest('kite','De vlieger','🪁',w(-9,16,'story','🧵','Haal de klos op de Bouwplaats'));
quest('chick','Het Kuikenpad','🐥',f(-7,-7,'story','🐥','Zoek het kuiken op de berg'));
quest('lights','Lichttocht','🏮',b(19,-23,'story','🏮','Ontsteek de drie lichten'));
quest('feast','Het Grote Parkfeest','🎉',
  m(-7,8,'catch','⭐','Vang het laatste sterrenlicht'),m(9,-7,'build','🌌','Herstel de sterrenhemel'),
  v(stage.x+buttonX(0),stage.z+4,'lights','💡','Doe de feestlichten aan'),
  v(stage.x+buttonX(1),stage.z+4,'music','🎵','Start je eigen lied'),
  v(stage.x+buttonX(2),stage.z+4,'fireworks','🎆','Laat het vuurwerk knallen'));

quest('homesick','De dino met heimwee','🦕',
  d(-18,10,'run','🐾','Volg de sporen'),d(10,12,'play','🦕','Stamp het antwoord'),d(nursery.x,nursery.z,'carry','🥚','Draag het kleine ei'),
  f(-17,-18,'build','🌱','Zaai dinogras'),f(16,12,'catch','💧','Vang de regen'),f(12,21,'carry','🌿','Neem het gras mee'),
  v(22,41,'carry','🪵','Haal hout bij de winkel'),v(dinoGarden.x+1,dinoGarden.z+5,'build','🏡','Bouw de dinotuin'),
  v(dinoGarden.x,dinoGarden.z,'call','🦕','Roep de familie'));
quest('train','Bouw de parktrein','🚂',
  w(-20,17,'catch','⚙️','Hijs de wielen'),t(-21,16,'build','🌉','Bouw de spoorbrug'),v(38,35,'build','🚉','Open het spoor naar de Boerderij'),
  f(11,-36,'build','🛤️','Leg het spoor naar de kraan'),w(37,-32,'play','🚦','Sein naar Dinovallei'),d(55,29,'build','🚂','Verbind Dromenland'),
  m(45,47,'play','🚦','Open de bergpas'),i(-17,57,'build','🛤️','Leg de lijn naar de Kermis'),k(-38,36,'call','🚉','Open de kustlijn en de boslus'));
quest('cake','De grootste taart ter wereld','🎂',
  f(16,-28,'catch','🍎','Oogst de appels'),f(-17,9,'carry','🥚','Haal eieren'),f(-12,21,'build','🌾','Maal het meel'),
  i(18,9,'catch','❄️','Vang sneeuwvlokken'),i(-20,18,'run','🛷','Glijd naar de ijsberg'),i(-29,21,'carry','🧊','Neem een ijsblok mee'),
  v(-9,34,'play','🥣','Klop het beslag'),v(-6,42,'build','🎂','Stapel alle lagen'),v(-12,38,'call','🍰','Deel de taart uit'));
quest('treasure','De verdwenen schat','🏴‍☠️',
  b(21,-33,'catch','🐚','Duik naar de schelpen'),b(-35,25,'carry','🗺️','Zoek de wrakkaart'),b(-43,25,'play','🧭','Stem het kompas af'),
  d(-23,-19,'jump','🪨','Breek de steen'),d(-30,-10,'catch','🦴','Verzamel de fossielen'),d(-17,-5,'build','🧩','Leg het skelet in elkaar'),
  m(-14,-14,'carry','🔭','Haal een sterrenkijker'),m(-24,-23,'play','🌟','Richt de sterren'),b(pirateBay.x,pirateBay.z,'build','🔑','Open de geheime baai'));
quest('concert','Het wereldconcert','🎤',
  k(-12,12,'carry','🎤','Pak de microfoon'),k(-6,7,'race','👻','Neem je lied op'),k(-18,16,'play','🎼','Oefen het refrein'),
  w(17,14,'carry','🔋','Laad de accu op'),w(8,5,'race','🤖','Kies een podiumrobot'),w(-18,18,'build','🔊','Maak de boxen'),
  b(-10,14,'catch','🦀','Verzamel de krabbenband'),b(-16,-26,'build','🎪','Bouw het strandpodium'),b(-16,-26,'music','🎵','Start je wereldtournee'));
quest('rocket','Reis naar de sterren','🚀',
  w(-20,25,'carry','🔧','Haal je gereedschap'),w(16,-9,'build','🚀','Bouw de raket'),w(25,-17,'play','📡','Test de radio'),
  i(12,21,'catch','💎','Vang ijskristallen'),i(-29,21,'build','🔋','Lijn de kristallen uit'),i(18,9,'jump','🔥','Start de motoren'),
  m(9,8,'run','🌌','Stuur langs de sterren'),m(31,-17,'catch','🪐','Vang het maanlicht'),m(21,22,'call','🚀','Klaar voor lancering'));
quest('hotel','Het grote dierenhotel','🐾',
  v(22,41,'build','🛏️','Maak de logeerkamers'),f(21,15,'carry','🐑','Breng een lammetje mee'),t(19,22,'play','🦉','Zing de uil in slaap'),
  w(20,25,'catch','🐭','Red de muisjes'),d(nursery.x,nursery.z,'jump','🦕','Speel met de dino'),i(-22,27,'run','🐧','Waggel met de pinguïn'),
  k(0,-5.7,'toss','🦆','Raak een eendje voor het hotel'),m(-26,18,'play','🐇','Zing voor het konijn'),b(10,-29,'call','🐠','Nodig de vissen uit'));
export const byId = new Map(activities.map(q=>[q.id,q]));
export const label = (id:string) => 'Parkfeest · ' + byId.get(id)!.title;
