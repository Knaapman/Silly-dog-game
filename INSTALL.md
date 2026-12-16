# Silly Park installeren en spelen

Deze handleiding is voor ouders: van een lege Windows-pc tot vier kinderen met controllers op de bank. Je hebt
alleen bij het installeren en bijwerken internet nodig.

**In het kort (Windows):**

1. Installeer **Node.js LTS** van [nodejs.org](https://nodejs.org).
2. Haal het spel binnen (met Git, of als ZIP-bestand).
3. Dubbelklik op **`play.bat`** in de map van het spel. De browser opent het spel vanzelf.

Bijwerken naar de nieuwste versie: dubbelklik op **`update.bat`**.

---

## Wat je nodig hebt

- Een pc met **Windows 10 of 11** (een Mac of Linux kan ook, zie [onderaan](#mac-en-linux)).
- **Google Chrome** of **Microsoft Edge**. Andere browsers werken vaak ook, maar controllers en "als app installeren"
  werken het best in Chrome en Edge.
- Controllers: een **HORI Pad Mini** of een andere USB- of Bluetooth-controller (Xbox, PlayStation, Switch Pro...).
  Tot vier spelers. Zonder controllers kan het ook: twee spelers op het toetsenbord, of met een touchscreen.
- Een tv via HDMI is fijn, maar niet nodig.

## Stap 1: Node.js installeren (eenmalig)

Node.js is het programma dat het spel klaarzet en op je eigen pc laat draaien.

1. Ga naar [nodejs.org](https://nodejs.org) en download de **LTS**-versie (versie 22 of nieuwer).
2. Installeer met alle standaardkeuzes (steeds op *Next* klikken).
3. Controleer het: open **Opdrachtprompt** (Start-knop, typ `cmd`, Enter) en typ:

   ```
   node --version
   ```

   Je ziet iets als `v24.9.0`. Zie je *"node wordt niet herkend"*, start de pc dan opnieuw op en probeer het nog eens.

## Stap 2: Het spel binnenhalen (eenmalig)

Kies **A** of **B**. Met Git (A) is bijwerken later één dubbelklik.

### A. Met Git (aanrader)

1. Installeer **Git for Windows** van [git-scm.com](https://git-scm.com/download/win), met de standaardkeuzes.
2. Open Opdrachtprompt en typ (de map mag je zelf kiezen; zet de naam tussen aanhalingstekens als er een spatie in zit):

   ```
   git clone --branch remaster/wereldpark https://github.com/Knaapman/Silly-dog-game.git "C:\games\silly dogs"
   ```

   Is de repository privé, dan vraagt Git om in te loggen bij GitHub. Er opent een venster, log daar in.

### B. Als ZIP-bestand

1. Ga naar [github.com/Knaapman/Silly-dog-game](https://github.com/Knaapman/Silly-dog-game/tree/remaster/wereldpark), klik op de groene knop
   **Code** en dan op **Download ZIP**.
2. Klik met de rechtermuisknop op het ZIP-bestand, kies **Alles uitpakken...** en kies een map, bijvoorbeeld
   `C:\games\silly dogs`.

## Stap 3: Spelen

1. Open de map van het spel in de Verkenner.
2. Dubbelklik op **`play.bat`**.
   - Er opent een zwart venster. De eerste keer haalt het een minuut of twee onderdelen binnen (daarvoor is internet
     nodig). Daarna zet het het spel klaar en opent de browser vanzelf op **http://localhost:4321**.
   - Krijg je een waarschuwing van Windows (*"Windows heeft uw pc beveiligd"* of *"Kan de uitgever niet
     verifiëren"*)? Klik op **Meer informatie** en **Toch uitvoeren** (of op **Uitvoeren**). Dat komt omdat het bestand
     van internet komt; het doet niets anders dan wat hierboven staat.
   - Vraagt de **Windows Firewall** of Node.js toegang mag hebben tot het netwerk? Dat is niet nodig om op deze pc te
     spelen: **Annuleren** mag. Kies je **Toegang toestaan**, dan kan een tablet in hetzelfde wifi-netwerk het spel ook
     openen (op het adres dat in het zwarte venster staat bij *Network*).
   - Opent het spel in een andere browser dan Chrome of Edge? Kopieer dan het adres `http://localhost:4321` naar Chrome
     of Edge.
3. **Laat het zwarte venster open** zolang er gespeeld wordt. Het venster sluiten stopt het spel (behalve als het als
   app is geïnstalleerd, zie hieronder).

Liever zelf typen? In Opdrachtprompt:

```
cd /d "C:\games\silly dogs"
npm install
npm run play
```

## Een buurt die jullie herkent

- Neem opa in de winkelwagen mee naar de trampoline. Na zijn salto wacht hij bij een volgend bezoek in de kar. Bij zijn stoel kun je hem nog steeds opzoeken.
- Geef alle bloemen water of bouw de boomhut en kijk wat er in de buurt verandert. Ook de post, de bouwplaats en Dromenland laten iets achter.
- Op het strand haalt de een een volle emmer. De ander roept bij het kasteel met geel om hem over te laten gooien.
- Op de boerderij loopt de een over een wortel die de ander net water gaf. Een gouden wortel blijft staan tot het oogstfeest.

Alle activiteiten kunnen ook alleen. Vondsten en herinneringen blijven bewaard in dezelfde browser op hetzelfde adres.

## Wandelen door het Wereldpark

Op de eerste pagina van de kaart vind je nu ook **Reuzenrad**. Loop naar de grote pijl om in te stappen. Er is plek voor vier. Met springen stap je eerder uit.

Op de wandelpaden kun je samen de sterren pakken. Spring naar de sterren en stuur op de langere paden afwisselend naar links en rechts. Een gemiste ster blijft liggen tot iemand haar pakt. De route blijft altijd vrij.

Vanaf huis loop je via de wandelpaden naar links voor Dinovallei, rechts voor Spetterbaai, omhoog voor de Sneeuwberg en omlaag voor de Boerderij. Via de buitenste paden kom je ook bij de Bouwplaats, de Kermis en Dromenland. Voor Dromenland heb je samen zes verschillende ontdekkingen nodig.

Open **V** of druk de rechterstick in en kies **Wandelkaart** om te zien waar iedereen is. Loop gerust ieder een andere kant op. Kies je een bestemming op de gewone kaart, dan reist iedereen mee. Je kunt ook door het gras steken of door het beekje waden.

## Door de poorten

Loop vanaf de bus de straat uit, links of rechts. Aan beide kanten staat voorbij de laatste huizen een groep van vier poorten. Kies het boogje met de bestemming die je wilt zien. Als je dichterbij komt, zie je door de poort wat daar gebeurt. Loop erdoor en je bent er meteen. Om terug te gaan draai je om en loop je door de poort met het huisje. De gewone paden blijven open. Dromenland gaat open na zes verschillende ontdekkingen.

Met splitscreen aan kan de een door een poort terwijl de ander gewoon verder speelt. Via **V** of de rechterstick kun je op de kaart ook een bestemming voor iedereen kiezen. Staat splitscreen uit, dan reis je samen. Stap eerst allebei uit een voertuig.

## Samen iets proberen

Bij een HORI met Switch-indeling spring je met **A rechts** en roep je met **X boven**. Op het toetsenbord zijn dat **spatie** en **R**.

- **De buurt**. Volg het bedbordje tussen de winkel en het huis. Alleen jij kunt spullen in je eigen kleurkamer veranderen. Bezoek mag op bed springen.
- **Sneeuwberg**. Neem de lift en kies boven een slee. Groen is breed, blauw slingert en zwart heeft bewegende en hoge bellen. Ook een passagier kan springen.
- **Spetterbaai**. Aan de oostkant ligt een surfplank klaar. Spring naar de ringen en duik met de roepknop naar de schelpen.
- **Kermis**. Probeer de grijper of een botsauto. Toeter in de lichtbogen van de achtbaan. Bij de pijl kun je in het reuzenrad stappen.
- **Dinovallei**. Volg Stampie naar de grot. Ren weg van de golven of spring eroverheen. Help elkaar bij het ei.
- **Boerderij**. Loop achter de lammetjes en stuur ze het hek door. Blaffen helpt. Zonder blaf verdien je goud.
- **Springbos**. Volg vanaf de bel de hangbrug. Help de uiltjes terug naar hun nest. Vanuit het vangnet kun je weer omhoog springen.
- **Bouwplaats**. Kies materiaal door over een voorbeeld te lopen. Roep op een pijl om te stapelen. Met de hamer haal je een blok weg.
- **Dromenland**. Houd op de vliegroute de springknop vast om te stijgen. Laat los om op de wolkennesten te landen. Neem de kuikens mee naar het kasteel.

Luister onderweg naar de Sneeuwberg eens achter de waterval. Doe om de beurt het konijn na.

## Een sprint proberen

Zoek in elk van de zeven gebieden de zwart-wit geblokte vlag. Spring op de startcirkel. Volg je eigen gekleurde pijl en ga op volgorde door de ringen. De lichte ring laat alvast zien waar je daarna heen gaat. Sta je onder een ring, spring er dan doorheen. Met een tweede druk in de lucht maak je een dubbele sprong.

Elke kleur houdt per parcours een eigen snelste tijd bij. De ster toont de tijd voor goud. Je kunt ook daarna nog finishen. Loop terug en spring opnieuw vanaf de start om te herkansen. Als je ver wegloopt, verdwijnt de poging. Je record blijft staan.

## Knoppen van de HORI Pad Mini

**A rechts** is kiezen en springen. **B onder** is terug in het menu en een kopstoot tijdens het spelen. **Y links** is likken of vastpakken en wisselt tussen kaart en boek. **X boven** maakt geluid en gebruikt je talent.

Ziet Windows de HORI als een Xbox-controller, of reageert een verkeerde knop?

1. Houd **+** vast of druk op **Esc**. Open het controllerpictogram.
2. Klik bij de aangesloten controller op **HORI instellen**.
3. Druk op **A rechts**, **B onder**, **X boven** en **Y links**. Laat elke knop los voordat je de volgende indrukt.
4. Controleer of de juiste knoppen oplichten en klik op **Klaar**.

De browser onthoudt dit voor hetzelfde type controller en dezelfde aansluiting via de driver. Twee identieke controllers met dezelfde browsernaam delen de instelling. Je kunt via **Indeling** ook terug naar Xbox.

## De buurt verkennen

Kies **Spelen** en tik op een dier. Met **WASD** loop je, met **Spatie** spring je en met **R**
maak je geluid. Op een controller gebruik je de linker stick, de springknop en de bovenste knop.
Op een tablet sleep je links om te lopen. De groene knop is springen, de gele knop is geluid maken.

Probeer eens te blaffen bij de slapende opa. Of klim in de wasmachine. Speel je samen, ga dan met
z’n tweeën op de trampoline staan. Als jullie elkaar kwijt zijn, druk je de linker stick in of gebruik
je **H** voor speler 1 en **N** voor speler 2. Zo kom je weer bij een vriendje op vaste grond.

**Houd de gele knop vast** (R op het toetsenbord) om je dier zijn eigen truc te laten doen.
Tik kort om te roepen. Een schaap kan zweven, een kat klimt tegen een muur en een eenhoorn
maakt een regenboogbrug waar anderen ook overheen kunnen.

Probeer in de buurt eens het volgende.

- Roep bij het hartje thuis voor een eigen maatje. Na drie en zes eigen foto's krijg je meer keuze.
- Roep op de twee sterren om meubels te wisselen. Bij de hamer in de tuin bouw je samen een boomhut.
- Toeter in de winkelwagen voor het huis van opa. Rijd daarna langs de trampoline.
- Stap samen in de brandweerwagen. De eerste rijdt en de tweede richt de slang. Tik op geel voor een straal of houd vast om te blijven spuiten.
  Wissel bij stilstand met **B** of **E**. Een derde speler wijst een bloem aan door ernaast te gaan staan.
  Alleen kun je zelf rijden en spuiten. Geef drie bloemen water voor een regenboog.
- Ga samen onder de regenboog bij de camera staan en roep. De dieren poseren vanzelf.
- Roep bij het kampvuur om een dansfeest te starten. Spontane verrassingen kun je uitzetten in het oudermenu.

Tik op het boek of druk op **B** voor het gezamenlijke fotoboek. Kies een plaatje voor een hint.
Als er een Nederlandse stem op het apparaat staat, kan het spel de hint voorlezen. Er zijn 48 dingen
te ontdekken. Na zes verschillende vondsten gaat **Dromenland** open. Je kunt daar samen op een walvis vliegen.
De browser bewaart je vondsten en foto’s. Gebruik de volgende keer dezelfde browser en hetzelfde adres.

Open de kaart met **V** of druk de rechter stick in. Je kunt ook bij de bus gaan staan en geluid maken.
Kies **Avonturen** om het kuiken thuis te brengen of de drie lichten aan te steken. Een tocht begint waar je staat. Wissel gerust van tocht, de voortgang blijft bewaard.
In het Springbos ten oosten van de boerderij kun je de helling naar de boomhut nemen. Voor de gouden eikel raak je eerst alle vijf muzikale paddenstoelen en ga je daarna naar de bel. Je mag de sprongen samen verdelen.
De speler die de kaart opent, kiest met de controller de bestemming. Via het boek kun je ook bij de camera en stickers.

Wil je terug naar de buurt? Open de kaart en kies het huisje.


## Samen spelen met verschillende niveaus

Een **kleur en een vorm** horen bij één speler. Kies vóór je een dier kiest het vormpje links in de balk.
Druk op een schouderknop of klik op het vormpje om naar de volgende vrije kleur te gaan.
Op het toetsenbord werkt **F** of voor speler twee de **punt**. Zo kan een kind ook alleen verder met de eigen kleur.
De kleur van de vacht mag je vrij veranderen.

- Elk kind kan dezelfde vondst doen. In het fotoboek zie je met het rode boek alle vondsten samen.
  Kies een vorm voor de eigen foto's. Met de bovenste actieknop of **Y** wissel je tussen boeken.
  Kies een ontbrekende foto in je eigen boek voor een spoor dat bij jouw kleur hoort.
- Het spel geeft ieder kind apart wat extra ruimte bij springen, mikken en grijpen. Na een pauze kun je
  vanzelf een kort spoor zien. De hulp past zich tijdens het spelen aan en begint bij een nieuwe sessie opnieuw.
- Open met **Esc** of door Start ingedrukt te houden het oudermenu. Onder de instellingen staat
  **Eenvoudige besturing per speler**. Zet dit aan voor de gewenste kleur. Met de gele knop kun je dan ook
  speelgoed pakken en weer weggooien. De gewone knoppen blijven op de controller werken.
- Bij de winkelwagen rijdt het eerste dier. Het tweede dier kan met de gele knop appels in de manden gooien.
  Op de bouwplaats kan het ene kind de kraan bedienen terwijl het andere meerijdt. Op de boerderij
  kun je samen de kuikens ophalen. Je houdt de ontdekkingen ook als je een volgende poging mist.

## Terug naar huis

Op de kaart kun je altijd **De buurt** kiezen. Bij een huisje in een speelwereld of Dromenland houd je
geel of **R** vast tot de ring vol is. Laat eerder los om te blijven spelen. Op de eilanden en in het grote park kies je het huisje op de kaart.

## Controllers en de tv

- Sluit de controllers aan **voordat** je de browser opent, of druk daarna op een knop: browsers laten een controller
  pas zien als er een keer op gedrukt is.
- Op het startscherm start **elke knop** het spel. Elke volgende controller doet mee met een druk op een knop.
- Op de tv: sluit de pc aan met HDMI en druk op **F11** voor volledig scherm (of gebruik de knop **Full screen** in
  het ouder-menu).
- Werkt een controller niet goed? In het ouder-menu zit **Test controllers**: elke knop die je indrukt licht op.
- Een kind vastgelopen? Houd **alle vier de schouderknoppen** (L, R, ZL en ZR) **5 seconden** ingedrukt: het dier
  ploft los en komt naast een vriendje (of op het plein) weer tevoorschijn. Duwt een kind een tijdje tegen iets aan
  zonder vooruit te komen, dan gebeurt dat ook vanzelf.

## Het ouder-menu

Houd **Start** (de `+`-knop op de HORI) **1 seconde** ingedrukt, of druk op **Esc** op het toetsenbord. Het spel staat
stil zolang het menu open is. Het menu is in het Engels; dit zit erin:

- Bovenaan knoppen voor geluid, muziek, **Tidy up the park** (alles terug op zijn plek), **Full screen**,
  **Back to start**, **Test controllers**, het stickerboek (**Sticker album**) en **Close**. Daaronder het volume en de
  zoom (hoe dichtbij de camera is).
- De instellingen (blijven bewaard), onder andere:
  - **Running speed**: *Calm* / *Normal* / *Zoomy*.
  - **Split screen when far apart**: het scherm splitst als de kinderen ver uit elkaar lopen (*On*). Staat het *Off*,
    dan worden de kinderen zachtjes bij elkaar gehouden (**Stay together**).
  - **Buddy when playing alone**: een computer-maatje voor een kind dat alleen speelt.
  - **Catching the cats**: hoe makkelijk de parkkatten te vangen zijn (*Auto* past zich per kind aan).
  - **Surprises**, **Controller rumble** en **Graphics** (*Auto* / *Low* / *High* / *Ultra*).
- **Progress** (sterren, hoedjes en stickers), **Photos** (de foto's die de kinderen maakten, met **Save** om op te
  slaan) en **Put it on the desktop** (zie hieronder).
- **Play log**: een kort verslag van de laatste tien speelsessies op deze pc: hoe soepel het spel liep, of er dieren
  vast kwamen te zitten, of een controller wegviel, en eventuele fouten. Met **Save** sla je het op als bestand, om
  mee te sturen als er iets niet goed gaat; **Clear** maakt het leeg. Er wordt nooit vanzelf iets verstuurd.
- Een plaatje met alle knoppen van controller en toetsenbord.

## Als app op het bureaublad (werkt ook zonder internet)

Is het spel één keer gestart met `play.bat`, dan kun je het als app installeren:

- In Chrome of Edge: klik op het **installeer-icoontje** rechts in de adresbalk, of kies **Put it on the desktop** in
  het ouder-menu.
- Daarna staat er een Silly Park-icoon op het bureaublad. Dat opent het spel schermvullend, **zonder** zwart venster
  en zonder internet.
- Na een update (zie hieronder) start je één keer `play.bat` en open je het spel. Daarna opent de app ook de nieuwe
  versie.

## Bijwerken naar de nieuwste versie

- **Met Git (A):** dubbelklik op **`update.bat`**. Die haalt de nieuwste versie van de huidige branch op en start daarna het spel.
- **Met een ZIP (B):** download de ZIP opnieuw en pak hem uit over de oude map heen (bestanden vervangen). Dubbelklik
  daarna op `play.bat`.

Zie je na een update nog de oude versie? Sluit het spel (en de app), start `play.bat` opnieuw en druk in de browser
op **Ctrl+F5**.

## Voortgang: stickers, sterren, hoedjes en foto's

Alles wordt in de **browser** op deze pc bewaard, bij het adres `http://localhost:4321`. Dus:

- Speel steeds in **dezelfde browser** (of de app), dan blijft alles bewaard. Een andere browser begint opnieuw.
- **Browsergegevens wissen** (cookies en sitegegevens) wist ook de stickers en foto's.
- Opnieuw beginnen kan in het ouder-menu bij **Progress**: klik op **Start over** en daarna nog een keer.
- Foto's bewaren: in het ouder-menu bij **Photos**, met de knop **Save** onder een foto.

## Problemen oplossen

| Wat je ziet | Wat je kunt doen |
|---|---|
| *"npm" of "node" wordt niet herkend* | Node.js is niet (goed) geïnstalleerd, of de pc is nog niet opnieuw opgestart na de installatie. Zie stap 1. |
| In PowerShell: *"running scripts is disabled on this system"* | Gebruik `play.bat` of de gewone **Opdrachtprompt** (`cmd`) in plaats van PowerShell. |
| `npm install` geeft een fout over internet of een proxy | Controleer de internetverbinding en probeer het opnieuw. De eerste keer is internet nodig. |
| Het spel opent op een ander adres, zoals `localhost:4322` | Er draait al een spel in een ander zwart venster. Sluit alle zwarte vensters en start `play.bat` opnieuw. (Op een ander adres lijkt de voortgang weg, want die hoort bij `localhost:4321`.) |
| Muziek en menu werken, maar het beeld blijft hangen of vervormt | Druk **F8** of houd **+** vast en kies **Beeldherstel** naast de sluitknop. De 3D-wereld start opnieuw op de laatst gekozen bestemming. Spelers blijven aangemeld en het boek blijft bewaard. Een rit of sprint kan stoppen. De grafische belasting blijft lager tot je de pagina vernieuwt. |
| Zwart of grijs scherm | Gebruik Chrome of Edge en zet in de browserinstellingen **Grafische versnelling gebruiken** aan (Chrome: Instellingen → Systeem). Werk eventueel het stuurprogramma van de videokaart bij. |
| Het spel hapert | Zet in het ouder-menu **Graphics** op *Low*. Op *Auto* gaat het spel na een paar seconden zelf omlaag. Een gesplitst scherm met drie of vier kinderen is zwaarder; dat kun je uitzetten met **Split screen when far apart**. |
| Een controller doet niets | Druk op een knop (browsers zien hem pas na een druk). Probeer een andere USB-poort. Kijk bij **Test controllers** in het ouder-menu wat het spel binnenkrijgt. |
| Een kind is "weg" (💤 bij zijn badge) | De controller is losgeraakt of de batterij is leeg. Sluit hem weer aan en druk op een knop: het dier wordt wakker. |
| Het beeld wordt zwart en het spel begint na een paar seconden opnieuw | De videokaart viel even weg (bijvoorbeeld na de slaapstand of een update van het stuurprogramma). Het spel start dan vanzelf opnieuw; stickers, sterren en instellingen blijven bewaard, de kinderen drukken op een knop om weer mee te doen. Gebeurt het vaak, werk dan het stuurprogramma van de videokaart bij. |
| Iets gaat steeds mis, of een deel van het park doet het niet | Open het ouder-menu en klik bij **Play log** op **Save**. Stuur dat bestand mee met wat je zag: daarin staat hoe soepel het spel liep, waar dieren vastzaten en welke fouten er waren. (Gaat er iets mis in één deel van het park, dan speelt de rest gewoon door.) |
| De oude versie na een update | Sluit alles, start `play.bat` opnieuw en druk op **Ctrl+F5** in de browser. |
| `update.bat` zegt dat de map geen Git-kopie is | Je hebt het spel als ZIP gedownload. Werk bij door de ZIP opnieuw te downloaden (zie *Bijwerken*), of haal het één keer opnieuw binnen met Git (stap 2A). |

## Mac en Linux

Installeer Node.js LTS (en Git) en gebruik de Terminal:

```
git clone --branch remaster/wereldpark https://github.com/Knaapman/Silly-dog-game.git silly-park
cd silly-park
npm install
npm run play
```

Bijwerken: `git pull`, daarna weer `npm install` en `npm run play`.

## Voor wie aan het spel wil sleutelen

Alles over de code, de tests en de opbouw van het spel staat in [README.md](README.md), onder *Development*.
