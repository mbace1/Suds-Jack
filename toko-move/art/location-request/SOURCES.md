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
