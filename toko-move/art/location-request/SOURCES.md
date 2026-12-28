# Location art — geographic and art references

All images here are original stylized illustration plates. Photos are visual research only, not distributed, traced or asserted as exact street geometry; photographs and current HSL connections take priority over invented fixtures.

## Style authority
- `MATCH-THESE.png` in PR #769, based on the already-approved Central Station, canal and Kalasatama plates; retain those 3 masters rather than duplicate them.
- `../sunny-minimal-comparisons/masters/tram-master.png`: approved lower-detail flat tram style.
- `../sunny-new-locations/masters/tram-master.png`: approved courier/vehicle and material palette.
- `../approved-exteriors/APPROVED-ART.json`: approved original imagery. The existing city data is `../../cities/helsinki.json` (HSL GTFS feed, 2026-12-23, CC BY 4.0); ground/landmark offsets are approximate, not surveyed geometry.
- Mikael's 28 Dec feedback: background style approved, do not repeat a generic place, research real foregrounds, fewer colors in shadows. Specifically correct Senate Square's tram placement. Latest PR brief calls for 20 additional sunny day-only full scenes.

## Senaatintori
- [Helsinki city history, Senate Square](https://historia.hel.fi/fi/alueet/etelainen/senaatintori): square and cathedral, surrounding building context and monument.
- [HSL Senaatintori stop 1020455](https://reittiopas.hsl.fi/en/pysakit/HSL%3A1020455)
- [City of Helsinki street photo at Senate Square](https://www.hel.fi/en/news/concert-arrangements-will-close-streets-around-the-senate-square-7-10-november-exceptions-in-tram): paving, wires, tramway along the square boundary.
- [City of Helsinki city centre/Aleksanterinkatu photograph](https://www.hel.fi/en/news/half-of-helsinki-residents-find-the-city-centre-pleasant-residents-provided-a-wealth-of-feedback-on): actual cobbled track corridor and historic frontages.
- [Helsinki city service map for Senate Square](https://palvelukartta.hel.fi/fi/unit/20636)
- [Historic street layout, torikorttelit](https://www.hel.fi/static/helsinki/paatosasiakirjat/Kh2009/Esityslista40/liitteet/Torikorttelit%2C_rakentamistapaohje_ja_julkisten_ulkotilojen%2C_valaistuksen_ja_opastuksen_yleissuunnitelma.pdf?Action=sd&id=%7B356F942F-6589-484D-9A99-6979ED8ACA01%7D): explicitly Aleksanterinkatu tram lane and square pedestrian zone.
- Scene: southern edge of square; tracks run laterally on Aleksanterinkatu only. No shelter/tram on pedestrian plaza or church steps. Alexander II monument on square. Stylized camera, not exact survey/copy.

## Kallionkirkko
- [Street plan for Siltasaarenkatu, Toinen linja – Kolmas linja](https://ptp.hel.fi/DataHandlers/pw_docs/?q=d0278297%2FLuonnos_selostus_28.10.20_Siltasaarenkatu_Siltasaarenkatu_%28Toinen_linja_%E2%80%93_Kolmas_linja%29_Selostus.pdf): Lyyra offices/retail and pedestrian terraced approach, existing road relationship.
- [City traffic decision, southern Siltasaarenkatu and Toinen linja](https://paatokset.hel.fi/fi/asia/hel-2025-009538): removed loop/tram junction and street organization.
- [University of Helsinki street photo of Kallio church](https://www.helsinki.fi/en/conferences/mind-and-matter-2024)
- [City of Helsinki Kallio summer streets](https://www.hel.fi/fi/kaupunkiymparisto-ja-liikenne/kaupunkisuunnittelu-ja-rakentaminen/suunnitelmat-ja-rakennushankkeet/kallion-kesakadut)
- [City of Helsinki historical public space research](https://www.hel.fi/static/liitteet/kaupunkiymparisto/julkaisut/julkaisut/julkaisu-24-24.pdf)
- Scene: Siltasaarenkatu/Lyyra approach, modern close façades and terrace/stair axis toward granite church. No tram or track on stairs. Building details and trees simplified.

## Hakaniemi
- [City of Helsinki Hakaniemi Market Square](https://servicemap.hel.fi/en/unit/32365)
- [Helsinki city history, Hakaniemi](https://historia.hel.fi/fi/alueet/keskinen/hakaniemi): 1914 hall on northern market edge and nearby urban context.
- [HSL Hakaniemi H0251, Siltasaarenkatu](https://reittiopas.hsl.fi/en/pysakit/HSL%3A1111428)
- [Official 2025 tram track work and service resumption](https://www.hel.fi/en/news/tram-services-to-return-to-normal-on-3-november-services-between-hakaniemi-and-kaisaniemi-to-resume)
- [Renovated Hakaniemi Market Hall architectural photograph](https://www.kuvio.com/projektit/hakaniemen-kauppahalli): side entry brick, arched window, copper roof trim.
- [City museum photo, hall facade](https://historia.hel.fi/fi/media/kuva/hakaniemen-kauppahalli)
- [Market hall and tram reference](https://audiala.com/en/finland/helsinki/hakaniemi-market-hall)
- Scene: hall frontage near market edge, realistic crosswalk and lateral street tramway, market awnings, no above-ground metro. Not a traced image or exact surveyed street.

## PEOPLE.png — new cast reference

Wide 2172 × 724 PNG, one row, warm cream field, whole figures. Left to right: **Mirja** (dock worker), **Oona** (student), **Jari** (baby sling), **Tuomas** (tired nurse), **Viljo** (green cap, rust jacket, accordion carried on back), **Seppo** (suit, orange tie, glasses, socks/no shoes), **Urho** (sauna towel), **Kaarlo** (paint-covered hands, apron), **Aku and Ilmari** (twins, mustard and blue). This is nine named roles, ten figures because the twins are two. Anneli and Riikka remain the already-approved characters in the station and canal imagery; do not redraw them. This is a visual continuity reference, not a cut-out rig. Characters retain the approved graphic style and ordinary human faces; only Toko has the cyan face.

Latest brief (commit 2f6ea4a) uses the matching resident in each place and reuses the same scene for arrival and the recipient interaction. No parcel handover in the artwork. The old night, cutout and generic-stop deliverables were superseded and are not included.

## Batch QA
- Three opaque masters, 1024 × 1024, visual checks against source photographs and named recipient cast. Senaatintori with Viljo, Kallionkirkko with Tuomas, Hakaniemi with Seppo; no parcel handoff yet. Two human faces/characters share camera and scene. Seppo remains in dark socks without shoes.
- Direct middle 576 × 1024 crops and y=200–776 wide crops visually inspected, no stretching. `CONTACT.png` is a review-only phone crop mock with translucent bottom-third card area; the masters contain no UI. The tower tops may be off-screen in the landscape crop, as specified. Kallio's courier face center is within the shared safe band (x460, y610); a few pixels of its lower rim extend to approximately y628, fully visible before card starts at y683. Other faces and core landmarks remain readable. Preserve these as candidate art for owner review; no game integration or actual device runtime test is claimed.
- Approved style/cast are the guide; the cyan face shapes are visually matched illustrations, not claimed to be pixel-identical vector reproductions.

## 28 Dec owner correction — street continuity
- Senaatintori: recessed left façade on the far sidewalk; rails, carriageway, curbs and near sidewalk run without interruption from left edge to right edge. No track terminates at the building, no tram added. Cathedral, statue, Viljo and courier retained.
- Kallionkirkko: recessed Lyyra façades behind far sidewalk; continuous transverse street, with zebra crossing aligned to clear pedestrian pavement at both ends. Retained terraced pedestrian street, nurse and courier. City street plan: https://paatokset.hel.fi/fi/asia/hel-2020-012839.
- Full-frame plus exact 576×1024 middle and 1024×576 wide crop inspected. All remaining location art must pass a continuous-road / unobstructed crossing check (no rail or street dead-ending into a façade or crossing terminating at a wall/bollard), in addition to the prior photo and crop QA.

## 28 Dec batch 2 — four additional day locations

### Kamppi / Oona
- [City of Helsinki Kamppi Chapel description](https://tpr.hel.fi/TPRalusta/en/notification/info/2162/) and [City service map](https://palvelukartta.hel.fi/fi/unit/43116): Chapel of Silence, corner of Narinkkatori and Kamppi shopping center, Simonkatu 7.
- [City building award reference with approach](https://www.hel.fi/static/rakvv/julkaisut/Rakentamisen_Ruusu_2012-2016.pdf#page=30): Simonkatu stairs and Narinkka entrance level.
- [Ground-level Narinkka photo](https://mindtrip.ai/attraction/helsinki-finland/narinkka-square/at-A3nrDvBt): curved windowless golden wood, paved pedestrian plaza with flower baskets, flagpoles and modern façades.
- HSL GTFS Dec 23: Kampin metroasema 1000102 (60.168842, 24.931199), underground. Scene on the pedestrian square, not on the metro platform or a fictional tram corridor. No tracks/road/crossing on Narinkka.

### Lasipalatsi / Viljo
- [Amos Rex official description](https://amosrex.fi/en/about-us/about-amos-rex/): 1930s Lasipalatsi, courtyard gallery roofs.
- [Amos Rex official access](https://amosrex.fi/en/visit-us/): Mannerheimintie address, tram stop on street in front of museum; courtyard is on the other side.
- [Visit Finland photograph](https://www.visitfinland.com/en/product/d655a9e7-5f6f-4706-9341-28339027d231/amos-rex/): actual tilted blue circular skylights, pale tiled mounds, tower and historic surrounding façades.
- HSL GTFS Dec 23: 1020443 (60.170231,24.937846) and 1020444 (60.170461,24.937728). After disembarking, approach enters the courtyard; no tram lane or crossing invented among roof domes. Walkable paved aisle continues between domes. 

### Ooppera / Aku and Ilmari
- [Opera's official arrival map and entrances](https://oopperabaletti.fi/en/arriving-at-the-opera-house/): Helsinginkatu stop area, Töölönlahti Bay entrances and walk route; renovation in 2026 affects stop and park routes.
- [Opera House photograph, official Ballet website](https://oopperabaletti.fi/en/international-summer-intensive/): white rectilinear volumes and broad curved glass facade across bay, trees and reeds. [Official accessibility](https://oopperabaletti.fi/en/accessibility/): bay entrance on Oopperankuja.
- HSL GTFS Dec 23: 1140437, 1140436, 1140450 and 1140451 near Helsinginkatu/Mannerheimintie; scene is a stylized arrival on a public bay-side park footpath, not a surveyed stop-platform view. No tram or roadway on park path; lawn/reeds separate walking surface from lake. Both twins retain their roster clothes with separate silhouettes, no handover. This is a sunny normal-day art plate, not a claim about exact current construction barriers.

### Kauppatori / Anneli
- [City Market Square profile](https://tpr.hel.fi/TPRalusta/en/notification/info/132/): South Harbour at end of Esplanade, stalls, ferry quay, pale historic façades.
- [City market waterfront image and street context](https://www.hel.fi/en/news/us-nordic-leaders-summit-to-disrupt-city-centre-traffic), [street-level quay, tents and boat photograph](https://crew-center.com/helsinki-cruise-ship-port-map): granite quay, cobbles, orange canopies, white boat and pale City Hall frontage.
- HSL GTFS Dec 23: Kauppatori 1030425 (60.167643, 24.952292), tram street at boundary; scene is pedestrian market aisle, not tram platform, open walkable route and clear stone quay edge. Anneli follows approved original station character (silver ponytail, sage coat, navy pants, brown bag), no gift handoff.

All four are original stylized illustration plates, not exact photographic tracings. The road/rail and crossing continuity gate was independently checked with full-frame and actual phone/wide crops; no invented roads or crossings in these pedestrian scenes. Characters stand on genuine plausible pedestrian surfaces.

## 28 Dec batch 3 — harbour and south Helsinki

### Katajanokka / Anneli
- [City service map, Uspenski Cathedral](https://palvelukartta.hel.fi/en/unit/20470), [City Museum district photographs and history](https://www.hel.fi/hel2/kaumuseo/kuvapolut/Katajanokka/index.html): red brick cathedral, gold cupolas, park/canal context.
- [Street-level canal photograph](https://commons.wikimedia.org/wiki/Category:Katajanokka_canal) and [rock and cathedral reference](https://commons.wikimedia.org/wiki/File:Cathedral_in_Helsinki.jpg): rough granite hill, water, quay path and old brick warehouse. Reference photos not copied or distributed.
- [Helsinki tram-stop historical photo guide, Katajanokan puisto](https://www.hel.fi/hel2/hkl/pysakkikirja/HKL_Pysakkiopas_digi_150dpi.pdf#page=52): tram route changed away from park; track corridor not inside the pedestrian quay scene.
- HSL GTFS Dec 23: nearby Tove Janssonin p. 1080401 and 1080403 (60.16744/60.16740,24.96298/24.96286). Illustrative post-stop arrival on the quay pedestrian approach, not the stop platform itself. Pavement follows canal edge and brick frontage, no invented crossing/road.

### Olympiaterminaali / Mirja
- [Port of Helsinki, terminal and exterior](https://www.portofhelsinki.fi/en/passengers/passenger-terminals/olympia-terminal/), [70th anniversary and architectural history](https://www.portofhelsinki.fi/en/kaija/topical/refurbished-olympia-terminal-turns-70/): 1952 listed terminal, low rectangular brick façade.
- [MyHelsinki terminal photo](https://www.myhelsinki.fi/places/olympic-terminal/): ground-level terminal frontage, passengers, ferry behind building; [port shipping company](https://www.portofhelsinki.fi/en/passengers/passenger-terminals/olympia-terminal/shipping-company-olympia-terminal/): Stockholm vessels Serenade and Symphony.
- [Official transport connections](https://www.portofhelsinki.fi/en/passengers/passenger-terminals/olympia-terminal/connections-olympia-terminal/); HSL GTFS Dec 23: 1090415 and 1090416 (60.161506/60.161601,24.956318/24.956455).
- Arrival scene on terminal pedestrian walk, water and railing on right, ferry behind low 1952 terminal. No vehicle lane invented in the walkway, no legible branding. Recent port works mean this is a stylized normal-day view, not a survey of temporary routing.

### Länsiterminaali / Mirja
- [Port of Helsinki, West Terminal 2](https://www.portofhelsinki.fi/en/passengers/passenger-terminals/west-terminal-2/) and [official connections](https://www.portofhelsinki.fi/en/passengers/passenger-terminals/west-terminal-2/connections-west-terminal-2/): glass terminal, Tallink/Eckerö vessels, adjacent Atlantinkatu public transport and escort areas.
- [Contemporary photo of entrance before ferry boarding](https://saoriinistanbul.hatenablog.com/entry/2025/07/25/060000) and [stop/terminal perspective](https://mindtrip.ai/attraction/helsinki-finland/west-terminal-2/at-84S9Ehm3): angular aluminum eaves, sloping roof and glass curtain wall, paved public access and docked ferry beside terminal. HSL GTFS Dec 23: 1203416/1203418 (60.150964/60.151137,24.915803/24.916254).
- Corrected forecourt to pedestrian paving rather than an invented vehicle road that visually terminated at doors. Street/rail corridor remains out of shot; ferry in port beyond passenger barrier. No fake platform or crossing.

### Eira / Jari
- [Eira Hospital official history](https://www.eiransairaala.fi/en/about-eira/history-of-eira): Lars Sonck historic Jugend building. [Official access and location](https://www.eiransairaala.fi/fi/asiointi/ajan-varaaminen-ja-asiointi): corner of Laivurinkatu and Tehtaankatu, tram stop Eiran sairaala.
- [Simo Räsänen June 2021 street photograph](https://commons.wikimedia.org/wiki/File:Eira_Hospital_at_Tehtaankatu_and_Laivurinkatu_in_Ullanlinna,_Helsinki,_Finland,_2021_June.jpg) and [hospital's own exterior photo](https://www.eiransairaala.fi/fi/asiointi): ochre facade, steep tiled roofs, granite street-level base, actual curving rail corridor. [City street accessibility report](https://www.hel.fi/static/hkr/helsinkikaikille/alueelliset/etelaiset.htm): actual mosaic paving by hospital, Tehtaankatu/Laivurinkatu junction.
- HSL GTFS Dec 23: 1060404 (60.158670,24.941540). Historic corner building and distinct sidewalk with real street context, no rails ending in a building; Jari retains baby sling.

### Hietalahti / Kaarlo
- [City Market Square profile](https://tpr.hel.fi/TPRalusta/en/notification/info/734/), [City street market site plan](https://www.hel.fi/static/kymp/luvat-ja-tilat/liikkuva-myynti/liikkuva-myynti-kartta-eng.pdf#page=13), [Hall profile](https://tpr.hel.fi/TPRalusta/notification/info/2203/): flea market, Bulevardi end, defined square boundaries and outdoor terrace.
- [Modern hall facade photo](https://toimitilat.kauppalehti.fi/Description/258033048) and [market square photographs](https://commons.wikimedia.org/wiki/Category:Hietalahdentori): pale green pitched roof, brick-and-cream tall pointed windows, tables and clothes racks. HSL GTFS Dec 23: 1040441/1050432 (60.162583/60.162237,24.931835/24.931177).
- Interior of open flea market, aisle leads to market hall doors; road/rail around square not invented between stalls. Kaarlo has paint-stained hands and apron. Hall distinct from Hakaniemi.
