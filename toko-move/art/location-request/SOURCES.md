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

## 28 Dec batch 4 — Sörnäinen, Pasila, Fair Centre, Meilahti

### Sörnäinen / Urho
- [Suvilahti cultural centre official site](https://www.suvilahti.fi/en/info) and [gasworks history](https://www.suvilahti.fi/en/info/history): two landmark gasholders in steel and brick, restored brick one and service courtyard.
- [Street-level photo, Industrial Heritage Route](https://teollisuusperintoreitti.fi/en/suvilahden-kulttuurikeskus-en/): open steel rings, diagonal bracing/spiral stair, refurbished cream-buff brick gasholder behind, yellow industrial buildings, yard. Illustrated from visual context rather than copying the photograph.
- Repo HSL GTFS Dec 23 Sörnäinen (M) tram stops 1113435 (60.186578,24.961262), 1121436 (60.187941,24.963203), 1121437 (60.187655,24.960642). Arrival is the pedestrian courtyard at Suvilahti after walking from the stop, not the station or platform. No surface metro or fake tram in yard; continuous paved approach.

### Pasila / Oona
- [Tripla official arrival guide](https://malloftripla.fi/en/arrival): tram and bus stops south of station, on Pasilansilta / station square.
- [Infrastructure project station photograph](https://metrotaifun.com/automatic_solid_waste_collection_system/en/references/selected-references/633-tripla-in-finland.html), [Pasilan asema-aukio 2022 photograph](https://commons.wikimedia.org/wiki/File:Mushroom_shelters_of_Pasilan_asema-aukio_square_in_Keski-Pasila,_Helsinki,_Finland,_2022_May.jpg): real white mushroom canopies, white grid office block, glass shelter, adjacent tracks and pavement. Actual corridor runs across entire frame, parallel to station; no rail dead end. Characters stand on separate near-side pavement.
- Repo HSL GTFS Dec 23 Pasilan asema 1174410 (60.198067,24.933793), 1174411 (60.197999,24.933876).

### Messukeskus / Seppo
- [Official arrival guide](https://www.messukeskus.com/en/for-visitors/how-to-find-us/?lang=en) and [official south entrance address](https://ruokamessut.messukeskus.com/en/info/): Messuaukio 1.
- [Venue release and exterior photo](https://www.sttinfo.fi/tiedote/71043298/helsinki-expo-and-convention-centre-invests-heavily-in-its-services?lang=fi): actual round glass façade, dark curved entrance canopy and red band, paved public square. Blank red band retains distinctive color without signage. Pedestrian avenue through forecourt; no rails or vehicle crossing in the square. Seppo has dark socks, no shoes.
- Repo HSL GTFS Dec 23 Messukeskus 1173433 (60.201422,24.936709).

### Meilahti / Tuomas
- [HUS Tower Hospital exterior photograph](https://www.hus.fi/en/patient/hospitals-and-other-units/meilahti-tower-hospital), [arrival guide](https://www.hus.fi/en/patient/hospitals-and-other-units/meilahti-tower-hospital/arriving-meilahti-tower-hospital), [campus map](https://hus-opaste.hus.fi/): tall light-gray tower slab, contemporary glass wing, rock retaining edge and inclined pedestrian access on Haartmaninkatu campus. Depicts a stylized pedestrian approach with railings and landscaped edge, without depicting hospital parking ramp or crossing as a pedestrian path.
- Repo HSL GTFS Dec 23 Meilahden sairaala 1150434 (60.191232,24.905456), 1150401 (60.190946,24.908497). Actual stop corridor stays outside this shot. 

All four 1024² RGB; compare to approved cast and existing sunny masters. Exact central phone crop x224–800 with lower third card and wide crop y200–776 inspected. Landmarks and both faces remain visible. Illustrated arrival settings rather than survey-accurate maps; no external photos redistributed. No road or crossing terminates at a wall. 

## 28 Dec batch 5 — northern and eastern locations (all 20 new locations complete)

### Käpylä / Jari
- [City service map, Puu-Käpylä](https://palvelukartta.hel.fi/en/unit/35228) and [city urban history report, Pohjolankatu](https://www.hel.fi/hel2/ksv/julkaisut/aos_2011-9.pdf#page=78): early 1920s worker garden suburb, aligned wooden façades, street-side gardens and broad tree-lined Pohjolankatu.
- [Pohjolankatu photo](https://www.worldgardencities.com/garden-cities/puu-k%C3%A4pyl%C3%A4-helsinki-finland), [wooden house colors and street photos](https://www.meillakotona.fi/artikkelit/puu-kapyla): actual street proportions, wooden facades and canopy. HSL GTFS Dec 23: Metsolantie 1250429/1250430 (60.21519/60.21514,24.94900/24.94866), plus Käpylänaukio 1250427/1250428. Arrival on narrow sidewalk and verge beside tram corridor; correction moved courier shoes fully onto footway, no rail dead end. Jari retains baby sling.

### Arabia / Kaarlo
- [Arabia135 official history](https://arabia135.fi/historia/) and [access info](https://arabia135.fi/info/): old factory adapted into culture, teaching and commerce; pedestrian routes between Hämeentie and Arabiankatu.
- [Arabiankatu 2 contemporary facade/chimney photo](https://www.toimitilat.fi/toimitila/10869970-toimistotilat-helsinki-arabiankatu-2), [Hämeentie 133 street-level adjoining workshops photo](https://www.toimitilat.fi/toimitila/10863517-toimistotilat-helsinki-hameentie-133), [Museum of Technology, Arabia](https://www.tekniikanmuseo.fi/tekniikan-ja-teollisuuden-jalkia-arabia/): buff-brick landmark block, very tall narrow brick chimney, lower brick workshops with dormers, glass annex. No copied text/signage. Curb and bike rack mark the compact pedestrian approach; tram corridor off-frame. HSL GTFS Dec 23 Arabiankatu 1230405/1230406 (60.206929/60.207101,24.974571/24.974514).

### Kruunuvuori / Aku and Ilmari
- [City opening announcement](https://kruunusillat.fi/tiedotteet/raitiovaunuliikenne-kruunusilloilla-alkaa-7-11/), [City bridge engineering and route](https://kruunusillat.fi/en/releases/kruunuvuori-bridge-the-new-icon-of-helsinki/), [HSL service opening](https://www.hsl.fi/en/hsl/news/service-updates/2026/10/laajasalo-to-join-helsinkis-tram-network--tram-routes-11-and-12-to-start-operating-on-saturday-7-november): regular tram service began 7 November 2026; bridge pedestrian/cycle service opened 18 April 2026. No car traffic or stops on bridge.
- [Bridge architect opening-day images](https://www.knightarchitects.co.uk/bridges/kruunusillat), [deck and tram photo](https://newatlas.com/architecture/finland-helsinki-pedestrian-bridge-kruunuvuori/), [City tram photo](https://www.hel.fi/en/news/tram-services-to-laajasalo-to-begin-on-7-november): single diamond-profile concrete pylon, fan stays, gray walking path, red cycling path, separate twin tram tracks; distant modern light rail illustrated consistent with actual reference photos. Added small cyclist and walker on their respective lanes. No stop invented on deck; nearby Korkeasaari 1190401/1190402, continuing across to Kruunuvuorenranta. Both twins face courier. 

### Laajasalo / Urho
- [City Yliskylä project](https://kruunusillat.fi/rakentaminen/yliskyla/): current route from Koirasaarentie along Laajasalontie, no approved future loop. [HSL route 12 stop list](https://reittiopas.hsl.fi/linjat/HSL%3A1012/pysakit/HSL%3A1012%3A1%3A01): Yliskylän keskusta terminus.
- [Juhana Nordlund terminal photograph, August 2025](https://vaunut.org/kuva/176074): actual crossover tracks, slab surface, young trees, streetlights, catenary. [Laajasalo tram street photos](https://jno.1g.fi/kuvat/erikoisteema/Laajasalo/): grassy strip, pine and wooded landscape. HSL GTFS Dec 23 Yliskylän keskusta 1491302 (60.179113,25.050289), Yliskylänkulma 1491405 (60.175509,25.048189). Stylized near-terminal pedestrian approach, compact residential blocks in green belt and exposed granite; continuous track corridor with crossover, not a fictional extension or loop.
- The four RGB 1024² masters pass central 576-pixel portrait and y200–776 wide crop review; both (all three for twins) faces and landmark key features remain visible; no road/rail to wall or fake crossing. 20/20 new location master files complete; three existing approved masters remain in sunny-city-arrivals. The remaining six boxes and walk are still to be produced.

## PR #773 — night source / first three plates (28 December 2026)

Night-light research only; all composition and building geometry remain the original approved daytime masters. Viewed real evening/night photographs, no external image is embedded, traced, redistributed or used as a replacement for the game's own illustration. 
- Central Station: [station history and stone lanterns](https://paarautatieasema.fi/en/info/history), [night photograph of the Stone Men](https://www.flickr.com/photos/timelessriver/50270423161), [illuminated globes and tower](https://enjourney.ru/strany/finland/regioni/helsinki/mesto/centralniy_vokzal_helsinki). Golden globe light on dark granite; one globe off is the fictional oddity.
- Ruoholahti: [night canal photograph](https://www.framergallery.com/image/the-ruoholahti-canal-helsinki-finland-1798), [canal location/photo archive](https://commons.wikimedia.org/wiki/Category:Ruoholahti_canal). Dark water and narrow warm reflections; Riikka's lit doorway, an extra reflected window are fictional details. Preserve the existing bridge/bike/facade.
- Senate Square: [City of Helsinki historic square context](https://historia.hel.fi/en/alueet/southern/the-senate-square), [night photograph, Johannes Valkama](https://www.flickr.com/photos/johannesvalkama/26387275672), [Helsinki official materials night image](https://materialbank.myhelsinki.fi/search/all/media/8982). Warm lamp pools, softly up-lit cathedral, dark sky; small white gull on the bronze monument is fictional. Lateral street tram tracks remain where the day master placed them.
- QA: all three opaque RGB 1024 x 1024; generated relighting overlays aligned with original architecture/courier/parcel/recipient/trolley or bicycle, not a darkening filter. Cyan face segmented bbox deviations <=1px in each generated candidate; original cyan face region and outline retained pixel-for-pixel. Background crowds removed per brief. Day/night and actual central 576x1024 crop with bottom-third card mask shown in CONTACT-NIGHT.png; source day crops already clip some of the station recipient and place Riikka beyond the right edge in Ruoholahti. These night plates preserve their exact original positions rather than invent a new camera or move characters; the full-size plates remain readable. Phone/card framing is a possible separate runtime adjustment, not changed here. No game code changed.

### Senate Square foreground correction — owner feedback 28 December 09:19 Helsinki

Mikael flagged the enormous yellow facade at the left as misplaced. The current main master (identical to PR #773's day source, earlier #769 correction only addressed road/crossing) and the published day crop were checked; the large left foreground wall was still in that square master. The new day/night pair corrects only the left edge: open unobstructed plaza, lower terrace/trees, and the actual University of Helsinki neoclassical facade along the more distant western boundary, with no building projecting into the foreground. Real photo research: [photograph of University main building from the square](https://www.kuvio.com/projektit/helsingin-yliopiston-paarakennus), [Yle photograph of the cathedral and open plaza](https://yle.fi/a/7-1466477), [University facade and Alexander statue](https://www.una-europa.eu/about/helsingin-yliopisto). The corrected illustration is not a survey reconstruction. Day and night use the same generator-assisted left-area correction; region at x≥258 and lower rail area pixels retained from prior masters, preserving exact courier/recipient/parcel, cyan face, wires, lateral tracks and landmark. Original painted day remains in prior commit history; this PR proposes corrected day and night together. No runtime edits.

## PR #773 — night 4–9 (28 December 2026)

Six new night pictures, artist self-QA, pending final night-set review. Existing day masters unchanged. Real photo research for lighting and local setting, not replacement compositions:
1. **walk** — realistic street pools and dark upper facades: [JIP, Hämeentie on a late evening, April 2025, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:H%C3%A4meentie_in_Kallio_on_a_late_evening_in_April_2025.jpg). No rain. Two lamp pools and unequal shadows as fictional oddity from brief.
2. **lasipalatsi** — viewed actual illuminated skylights and tower: [Azure, Amos Rex public plaza](https://www.azuremagazine.com/article/amos-rex-helsinki-jkmm/); [Werklig, museum plaza dusk and overhead](https://werklig.com/success-stories/amos-rex-branding-helsinki-most-eccentric-art-museum). Keep exact dome positions and shape; light from actual circular skylight apertures; small shadow inside one.
3. **kamppi** — viewed actual chapel at dusk: [National Geographic, Kamppi chapel night photo](https://www.nationalgeographic.com/travel/article/beautiful-architecture-of-churches-cathedrals-chapels). Warm timber localized lamp glow, only slight open door with thin light line; real plaza remains unobstructed.
4. **sornainen** — [Finnish Heritage Agency, nighttime Kurvi archival photo](https://www.finna.fi/Record/musketti.M012%3AHK6532%3A519?lng=en-gb); [current street topology, Wikimedia photo from Mapcarta](https://mapcarta.com/N33980425). Do not reproduce historic commercial signage or alter the day master’s steel frame; one work lamp, steam on Urho only.
5. **kallionkirkko** — viewed [Helsinki City Museum, Kallio church evening aerial](https://www.finna.fi/Record/hkm.HKMS000005%3Akm0000ow5u), [Toinen Linja, tower at dusk](https://www.toinenlinja.fi/en/00339). Preserve approved street alignment, dark granite tower and single upper lit window.
6. **arabia** — viewed [Toinen Linja, Arabian old factory area at dusk](https://www.toinenlinja.fi/fi/00278), [Arabia135 official information](https://arabia135.fi/en/information/). Brick factory, chimney, warm narrow street pools; one lit factory window, cups on sill one reversed; do not copy any lettering.

- QA: six true repainted opaque RGB 1024² plates, no recolor filter; original cyan regions and white rim retained from each exact day source. Detected face bbox differences max 3px before exact source restoration. Original figures, parcels, architecture, stairs, street and tram alignment visually checked side-by-side and in 50% blend. Daytime background pedestrians removed; six oddities present (walk unequal shadows, shadow through skylight, chapel door light, Urho steam, single tower window, tiny cup handles). All nine night/day pairs in CONTACT-NIGHT.png at actual phone crop: station x340 and canal x400 per updated brief, all others x224. Those corrected crop offsets now show the first two recipients rather than clipping them; scene 8's tiny figures remain partially behind the card as inherited from the day master. Full 200px side-by-side inspected. No runtime edits; no snow.

## PR #773 — night 10–15 (28 December 2026)

- Hakaniemi: [night market hall, Toinen Linja](https://www.toinenlinja.fi/en/02208), [view towards market square at night, JIP](https://commons.wikimedia.org/wiki/File:View_towards_Hakaniemi_Market_Square_on_a_night_in_February_2026.jpg). Historic red facade warm pools, lit tram with one sleeping rider; no market stalls.
- Hietalahti: [market hall official site](https://hietalahdenkauppahalli.fi/en/), [evening Hietalahdenranta, JIP](https://commons.wikimedia.org/wiki/File:Hietalahdenranta_on_an_evening_in_April_2026.jpg), [market halls lighting study by actual installer](https://www.capitalav.fi/en/projects/project-name-03). Empty square, single lamp and lonely fur coat; corrected leftover foreground stalls.
- Käpylä: [Puu-Käpylä wooden homes](https://commons.wikimedia.org/wiki/File:Puu_K%C3%A4pyl%C3%A4_district_Helsinki.jpg), [Käpylä-Seura local street history](https://kaupunginosat.fi/kapyla/etelainen-polku/), [night exterior of wooden Käpylä home](https://www.booking.com/hotel/fi/wooden-house-in-kapyla.html). Restrained street illumination, one kitchen window with subtle hand-held curtain. Preserve approved tram alignment.
- Kruunuvuori: [real bridge night photograph, August 2026](https://commons.wikimedia.org/wiki/File:Kruunuvuorensilta_bridge_at_night_(Helsinki,_Finland)_Aug_27,_2026.jpg), [City bridge lighting reference](https://kruunusillat.fi/rakentaminen/kruunuvuorensilta/). Lit row of lamps and tall pylon, one dark lamp, solitary person on pedestrian walk, not tram tracks (corrected).
- Olympiaterminaali: [Silja Symphony at Helsinki at dusk, photographer Marko Stampehl](https://www.imaginetravel.be/fr/offer.asp?name=nouvel-an-sur-la-mer-baltique-finlande-helsinki-stockholm-suede&offerid=2285). Warm rows of cabin windows, quay light, single abandoned suitcase.
- Laajasalo: [real night street photograph, Laajasalo](https://commons.wikimedia.org/wiki/File:Yellow_Snow_(6865892177).jpg) for local night illumination, not snow; [actual tram terminus daylight photograph](https://vaunut.org/kuva/176074), [city geometry](https://kruunusillat.fi/rakentaminen/yliskyla/). Preserve day tram crossover/landscape; isolated hare on path, not rails.

Six opaque 1024² RGB night plates, original cyan region and white outer rim restored from day master; face bboxes before correction within 3px. Overlay, 200px full size and phone/card crop inspected. Daylight crowds removed, only brief-specific background oddity. No runtime edits and no snow.
## PR #773 — night 16–24 research (28 December 2026)

- Kauppatori: [Pekka A.T. Halttunen’s evening Baltic Herring Market photograph](https://commons.wikimedia.org/wiki/File:Kauppatori_silakkamarkkinoiden_aikaan.Market_Square_Helsinki_,during_the_Helsinki_Baltic_Herring_Market.jpg), for quay/cabin reflections and waterfront facades only. In game, all market stalls are closed and packed away, one cool box.
- Kalasatama: [real station at night](https://structurae.net/en/structures/kalasatama-metro-station), [actual platform, Toinen Linja](https://www.toinenlinja.fi/fi/00954), [platform topology](https://urbanrail.net/eu/fi/helsinki/pix/M-Kalasatama.htm). Preserve the older approved day master’s metro, signal, and man facing away.
- Eira: [Villas of Eira at dusk, Kristo Vedenoja](https://www.kristovedenoja.com/print-shop/p/villas-of-eira), [night Huvilakatu street photo](https://www.rexby.com/teppohaapoja/ttd/colorful-art-nouveau-houses-in-helsinki). Warm façade lamp and tower window; existing small car lights on.
- Ooppera: [Kuvio architectural photo of actual Opera House lighting across Töölönlahti](https://www.kuvio.com/projektit/oopperatalo-amp-kansallismuseo), [Visit Finland venue dusk photo](https://fcb.visitfinland.com/en/venue/40/finnish-national-opera/). Keep silhouette, reflections, one red theatre seat.
- Messukeskus: [actual round entrance lit for Earth Hour, official press photo](https://www.sttinfo.fi/tiedote/69935641/lights-out-at-helsinki-expo-and-convention-centre-for-earth-hour-2022), [venue exterior](https://www.messukeskus.com/en/for-visitors/how-to-find-us/). No new logos, signage or visitors; one raised-arm dummy behind glass.
- Katajanokka: [real waterfront at night, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Katajanokka_waterfront.jpg), [photograph of Uspenski at night](https://www.novo-monde.com/en/helsinki-winter/). Restrained gold on existing domes and warm path lamps, cat on bench.
- Pasila: [actual Tripla illuminated white canopy, lighting contractor](https://www.mk-illumination.com/en/best-practice/retail-real-estate/mall-of-tripla), [VR night station photograph](https://www.vr.fi/en/railway-stations-and-routes/pasila). One lit office row, no crowds.
- Länsiterminaali: [architect’s actual port night photographs](https://www.pesark.com/westterminal2.html), [glass terminal façade at dusk](https://architizer.com/idea/2296624/). Lit empty hall, tiny package on floor; preserve exact exterior and ship.
- Meilahti: [Mika Huisman’s dusk photograph of Meilahti hospital entrance, Finnish Architecture](https://www.finnisharchitecture.fi/projects/meilahti-hospital-area-main-entrance-lobby-and-traffic-arrangements), [HUS own entrance twilight image](https://www.hus.fi/sv/aktuellt/hus-pa-vag-mot-ett-iso-9001-kvalitetscertifikat-som-omfattar-hela-sammanslutningen). Cold hospital windows vs warm lamp; empty wheelchair, not an extra patient.

Final night QA: all 24 required opaque 1024² RGB plates now present; six plus six plus nine new night paintings and first three previously owner-approved. No snow plates started. All 21 new images visually inspected in full day/night, 50% blend, 200px and actual 576px phone/card crop. Cyan face bbox differences max 3px before exact source pixel restoration, all original face colors retained. Removed stalls/crowds, preserved main positions, buildings and rail/road alignment. Pasila corrected to a single illuminated office floor; remaining oddities are coolbox, back-facing man, car lights, theatre seat, mannequin, cat, single box, empty wheelchair. The actual center crop on Kalasatama clips the original back-facing man because he is far left in the approved day composition, while Kallio church's original small courier and recipient sit partly behind the card. Do not move these canonical figures; a separate per-location runtime framing offset (e.g. Kalasatama x70 instead of x224) would help, as for the now-specified station/canal crop offsets. No runtime edits or deployment. Await owner's review of the complete set before starting even the first snow plates.

## Snow pilot — 28 December 2026 (owner review pending)
The original approved day masters, not the night paintings, are the geometry authority. The PR handoff at https://github.com/mbace1/Suds-Jack/pull/773#issuecomment-8151996477 records approval of the nights and specifies this three-image pilot. Winter lighting uses the game's own SNOW-LOOK.jpg. External references inform only real landmark and winter details; no photography is incorporated in the delivered art.

- Kamppi: https://kampinkappeli.fi/en/index/architectureanddesign/architectureanddesign.html — original curved timber chapel, retain wood colour and precise foreground layout, bare trees and snow caps.
- Rautatientori: https://www.myhelsinki.fi/places/helsinki-central-railway-station/ — granite and lantern bearers; winter statue snow reference https://www.gettyimages.ie/detail/photo/helsinki-central-station-with-pair-of-snow-covered-royalty-free-image/959454196 (not used as an image); retain original station-master composition. 
- Hakaniemi: https://commons.wikimedia.org/wiki/File:Hakaniemi_Market_Square_with_Hakaniemi_metro_station_on_a_snowy_and_cloudy_afternoon_in_January_2025.jpg — snowy overcast square; preserve original hall, road, tram and crosswalk. Seppo remains in dark socks without shoes.

All three are opaque RGB 1024 × 1024; original cyan face pixels preserved using a local smooth rim mask; generated face bounding boxes differ at most one pixel. Day/snow overlays and 200 px scale inspected. CONTACT-SNOW uses center 576 px crops except Rautatientori x=340, and covers the bottom third as the dialogue card does. No painted snowfall. Two additional requested 1024 × 1024 cream-background portraits match PEOPLE.png (Riikka based on canal-master; Nella with headphones) and were inspected at 56 px. This submission changes art only, not game/runtime wiring. Stop after these three snow plates until owner review.

## Snow continuation batch — 28 December 2026
Mikael approved the three winter pilots. Exact day compositions and the approved snow plates remain the style authority for subsequent scene edits; previously documented location research still applies. Additional winter/location references checked: [Senate Square cathedral and monument winter 2022](https://commons.wikimedia.org/wiki/File:Helsinki_Cathedral_and_Alexander_II_Monument_in_Winter_(2022).jpg), [Crown Bridges project description and winter design](https://kruunusillat.fi/en/releases/kruunuvuori-bridge-the-new-icon-of-helsinki/), [Puu-Käpylä architecture](https://www.myhelsinki.fi/neighborhoods/kapyla/), [Katajanokka winter view](https://commons.wikimedia.org/wiki/File:View_towards_Katajanokka_in_winter.jpg), [Töölönlahti early winter ice](https://commons.wikimedia.org/wiki/File:Finlandiatalo_Helsinki_ilta_041213_c.jpg), [Olympic Terminal winter waterfront](https://www.hel.fi/static/public/hela/Kaupunkiymparistolautakunta/Suomi/Paatos/2021/Kymp_2021-03-23_Kylk_10_Pk/44C1A604-E26B-CECE-94D4-7820DA500000/Liite.pdf#page=18). No external photos incorporated.
Ten additional completed plates: Sörnäinen, Kalasatama, Kallion kirkko, Ruoholahti, Käpylä, Laajasalo, Hietalahti, Ooppera, Olympiaterminaali and Meilahti. Exact day courier face pixels and rim restored, generated face positions within two pixels; all 1024 square RGB. Both Urho scenes preserve towel, arms folded, bare torso and subtle steam. Jari baby has knitted hat. Kaarlo retains apron under warm coat. Checked day overlays, 200px and phone crops; original Kalasatama center crop already clips the back-facing man, so correct runtime crop would be x70, not a change to this master. No runtime edits. Other eleven winter plates remain, pending image generation limit reset.
