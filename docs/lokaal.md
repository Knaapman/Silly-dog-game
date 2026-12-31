# Silly Park vanuit de broncode starten

Wil je alleen spelen? [Download het spel](../README.md) en open het in je browser.

Deze instructies zijn voor wie al met `play.bat` speelt, de app via localhost wil installeren of aan het spel wil werken. [Direct naar bijwerken](#bijwerken-naar-de-nieuwste-versie) · [Mac en Linux](#mac-en-linux) · [Technische documentatie](development.md)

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
   git clone https://github.com/Knaapman/Silly-dog-game.git "C:\games\silly dogs"
   ```

### B. Als ZIP-bestand

1. Ga naar [github.com/Knaapman/Silly-dog-game](https://github.com/Knaapman/Silly-dog-game/tree/main), klik op de groene knop
   **Code** en dan op **Download ZIP**.
2. Klik met de rechtermuisknop op het ZIP-bestand, kies **Alles uitpakken...** en kies een map, bijvoorbeeld
   `C:\games\silly dogs`.

## Stap 3: Spelen

1. Open de map van het spel in de Verkenner.
2. Dubbelklik op **`play.bat`**.
   - Er opent een zwart venster. De eerste keer haalt het een minuut of twee onderdelen binnen (daarvoor is internet
     nodig). Daarna zet het het spel klaar en opent de browser vanzelf op **http://localhost:4321**.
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

## Als app op het bureaublad (werkt ook zonder internet)

Is het spel één keer gestart met `play.bat`, dan kun je het als app installeren:

- In Chrome of Edge: klik op het **installeer-icoontje** rechts in de adresbalk, of kies **Put it on the desktop** in
  het ouder-menu.
- Daarna staat er een Silly Park-icoon op het bureaublad. Dat opent het spel schermvullend, **zonder** zwart venster
  en zonder internet.
- Na een update (zie hieronder) start je één keer `play.bat` en open je het spel. Daarna opent de app ook de nieuwe
  versie.

## Bijwerken naar de nieuwste versie

Gebruik je nog `remaster/wereldpark`? Open eenmaal de opdrachtprompt in de spelmap en voer het volgende uit.

```bat
git fetch origin
git switch main
update.bat
```

Controleer bij een fout of je lokale wijzigingen hebt. Bewaar die voordat je van branch wisselt. Na de overstap volstaat dubbelklikken op `update.bat`. Gebruik dezelfde browser en hetzelfde adres om je voortgang te behouden.

- **Met Git (A):** dubbelklik op **`update.bat`**. Die haalt de nieuwste versie van de huidige branch op en start daarna het spel.
- **Met de broncode als ZIP (B):** download de ZIP opnieuw en pak hem uit over de oude map heen (bestanden vervangen). Dubbelklik
  daarna op `play.bat`.

Zie je na een update nog de oude versie? Sluit het spel (en de app), start `play.bat` opnieuw en druk in de browser
op **Ctrl+F5**.

## Voortgang: stickers, sterren, hoedjes en foto's

Alles wordt in de **browser** op deze pc bewaard, bij het adres `http://localhost:4321`. Dus:

- Speel steeds in **dezelfde browser** (of de app), dan blijft alles bewaard. Een andere browser begint opnieuw.
- **Browsergegevens wissen** (cookies en sitegegevens) wist ook de stickers en foto's.
- Kies in het oudermenu **Opnieuw beginnen** en bevestig met **Ja, wis alle spelvoortgang**. Je ziet één keer **Nieuw spel · Vrij spelen**. Je tekeningen, eigen foto’s, favoriete filmpjes en instellingen blijven bewaard.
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
git clone https://github.com/Knaapman/Silly-dog-game.git silly-park
cd silly-park
npm install
npm run play
```

Bijwerken: `git pull`, daarna weer `npm install` en `npm run play`.
