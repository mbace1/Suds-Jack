"""Writes the review-pack text for each episode: recording scripts (EN, FI) with timings, captions + per-platform copy, CREDITS.md."""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(os.path.dirname(ROOT), "episodes")
def tl(i): return json.load(open(os.path.join(ROOT, "hh-video", "public", i, "timeline.json")))
COPY = {
 "ep01": dict(src="https://www.si.edu/spotlight/ancient-egypt/mummies", src2="https://www.britishmuseum.org/learn/schools/ages-7-11/ancient-egypt/mummification",
  en=dict(title="How Egyptians Made Mummies (in 70 Days!) 🏺", alt=["The 70-Day Mummy Recipe", "Why Egyptians Wrapped Every Finger"],
    cap="Ancient Egyptians took about 70 days to make a mummy: 40 days drying in natron salt, then hundreds of metres of linen and lucky amulets. Source: Smithsonian https://www.si.edu/spotlight/ancient-egypt/mummies",
    tags="#history #ancientegypt #mummies #kidslearning #TimeMachineClub",
    yt="Ancient Egyptians took about 70 days to make a mummy! 🏺 First natron salt dried the body for 40 days, the heart stayed inside, other parts went into canopic jars, and priests wrapped hundreds of metres of linen with lucky amulets.\nSources: Smithsonian https://www.si.edu/spotlight/ancient-egypt/mummies · British Museum https://www.britishmuseum.org/learn/schools/ages-7-11/ancient-egypt/mummification\nJar: Cleveland Museum of Art (CC0). Art: The Met (CC0). Music: original (Time Machine Club).\n#history #ancientegypt #mummies #kidslearning #TimeMachineClub",
    ig="70 days to make a mummy 🏺 40 of them just drying in salt!\nThe heart stayed inside, other parts went into special jars like this real one.\nSource: Smithsonian, si.edu/spotlight/ancient-egypt/mummies\n#TimeMachineClub #history #ancientegypt #funfacts",
    tt="It took about 70 days to make a mummy 🏺 #history #ancientegypt #mummies #funfacts #learnontiktok\nSource: si.edu/spotlight/ancient-egypt/mummies",
    x="Making a mummy took about 70 days: 40 in natron salt, then hundreds of metres of linen and lucky amulets 🏺 Source: https://www.si.edu/spotlight/ancient-egypt/mummies",
    bs="Making a mummy took about 70 days! 🏺 40 days drying in natron salt, the heart left inside, other parts in canopic jars, then hundreds of metres of linen. Source: si.edu/spotlight/ancient-egypt/mummies #history #TimeMachineClub"),
  fi=dict(title="Näin egyptiläiset tekivät muumion (70 päivää!) 🏺", alt=["Muumion 70 päivän resepti", "Miksi jokainen sormi käärittiin?"],
    cap="Muinaisilta egyptiläisiltä meni noin 70 päivää muumion tekemiseen: 40 päivää kuivumista natronsuolassa, sitten satoja metrejä pellavaa ja suojaavia amuletteja. Lähde: Smithsonian https://www.si.edu/spotlight/ancient-egypt/mummies",
    tags="#historia #muinainenegypti #muumiot #Aikakoneklubi",
    yt="Muumion tekemiseen meni noin 70 päivää! 🏺 Ensin natronsuola kuivatti kehoa 40 päivää, sydän jätettiin paikalleen, muut osat pantiin kanooppiruukkuihin, ja papit käärivät satoja metrejä pellavaa amulettien kanssa.\nLähteet: Smithsonian https://www.si.edu/spotlight/ancient-egypt/mummies · British Museum https://www.britishmuseum.org/learn/schools/ages-7-11/ancient-egypt/mummification\nRuukku: Cleveland Museum of Art (CC0). Kuvat: The Met (CC0). Musiikki: oma (Aikakoneklubi).\n#historia #muinainenegypti #muumiot #Aikakoneklubi",
    ig="70 päivää yhteen muumioon 🏺 Niistä 40 pelkkää kuivumista suolassa!\nSydän jätettiin paikalleen, muut osat pantiin erityisiin ruukkuihin, kuten tähän oikeaan.\nLähde: Smithsonian, si.edu/spotlight/ancient-egypt/mummies\n#Aikakoneklubi #historia #muinainenegypti",
    tt="Muumion tekemiseen meni noin 70 päivää 🏺 #historia #muinainenegypti #muumiot #Aikakoneklubi\nLähde: si.edu/spotlight/ancient-egypt/mummies",
    x="Muumion tekemiseen meni noin 70 päivää: 40 päivää natronsuolassa, sitten satoja metrejä pellavaa ja amuletteja 🏺 Lähde: https://www.si.edu/spotlight/ancient-egypt/mummies",
    bs="Muumion tekemiseen meni noin 70 päivää! 🏺 40 päivää kuivumista natronsuolassa, sydän jätettiin paikalleen ja muut osat pantiin ruukkuihin. Sitten satoja metrejä pellavaa. Lähde: si.edu/spotlight/ancient-egypt/mummies #historia")),
 "ep02": dict(src="https://www.nps.gov/whsa/learn/nature/fossilized-footprints.htm", src2="https://doi.org/10.1126/science.adh5007",
  en=dict(title="Ice Age Kids Left These Footprints! 👣", alt=["Kids Splashed in a Giant Sloth's Footprint 20,000+ Years Ago", "The 21,000-Year-Old Footprints Made by Kids"],
    cap="Footprints at White Sands, New Mexico, were made by kids more than 20,000 years ago. Seeds, pollen and mud point to about 21–23 thousand years; a few experts still want more proof. Source: NPS https://www.nps.gov/whsa/learn/nature/fossilized-footprints.htm",
    tags="#history #iceage #science #kidslearning #TimeMachineClub",
    yt="Scientists found footprints made by kids more than 20,000 years ago at White Sands, New Mexico, next to mammoth and giant sloth tracks! 👣🦣\nHow do we know how old they are? Seeds, pollen and mud all point to about 21–23 thousand years. A few experts still want more proof, and that's how science works.\nSource: National Park Service https://www.nps.gov/whsa/learn/nature/fossilized-footprints.htm · Studies: https://doi.org/10.1126/science.abg7586 · https://doi.org/10.1126/science.adh5007 · https://doi.org/10.1126/sciadv.adv4951\nPhotos: NPS (public domain). Paintings: Charles R. Knight, B. Waterhouse Hawkins (public domain). Dune photo: NPS (public domain). Puddle video: Vaishak Shanbhag, Pexels. Music: original (Time Machine Club).\n#history #iceage #science #kidslearning #TimeMachineClub",
    ig="Ice Age kids splashed in a puddle… inside a giant sloth's footprint 🦥💦\nThese White Sands footprints are about 21–23 thousand years old, and most were made by teens and kids!\nSource: NPS, nps.gov/whsa/learn/nature/fossilized-footprints.htm\n#TimeMachineClub #history #iceage #funfacts #science",
    tt="Kids have been jumping in puddles for 20,000+ years 👣💦 #history #iceage #science #funfacts #learnontiktok\nSource: nps.gov/whsa/learn/nature/fossilized-footprints.htm",
    x="Scientists found footprints made by kids more than 20,000 years ago, and some splashed in a puddle inside a giant sloth's footprint 🦥💦 Dating points to 21–23k years (a few experts still want more proof). Source: https://www.nps.gov/whsa/learn/nature/fossilized-footprints.htm",
    bs="Ice Age kids splashed in a puddle inside a giant sloth's footprint! 🦥💦 White Sands footprints are about 21–23 thousand years old. A few experts still want more proof, and that's science. Source: nps.gov/whsa/learn/nature/fossilized-footprints.htm #history"),
  fi=dict(title="Jääkauden lapset jättivät nämä jäljet! 👣", alt=["Lapset loiskivat jättiläislaiskiaisen jalanjäljessä yli 20 000 vuotta sitten", "21 000 vuotta vanhat lasten jalanjäljet"],
    cap="New Mexicon White Sandsin jalanjäljet jättivät lapset yli 20 000 vuotta sitten. Siemenet, siitepöly ja muta viittaavat noin 21–23 tuhanteen vuoteen; osa tutkijoista haluaa vielä lisää todisteita. Lähde: NPS https://www.nps.gov/whsa/learn/nature/fossilized-footprints.htm",
    tags="#historia #jääkausi #tiede #Aikakoneklubi",
    yt="Tutkijat löysivät New Mexicon White Sandsista lasten jalanjälkiä, jotka ovat yli 20 000 vuotta vanhoja, mammuttien ja jättiläislaiskiaisten jälkien vierestä! 👣🦣\nMistä ikä tiedetään? Siemenet, siitepöly ja muta viittaavat kaikki noin 21–23 tuhanteen vuoteen. Osa tutkijoista haluaa vielä lisää todisteita, ja niin tiede toimii.\nLähde: National Park Service https://www.nps.gov/whsa/learn/nature/fossilized-footprints.htm · Tutkimukset: https://doi.org/10.1126/science.abg7586 · https://doi.org/10.1126/science.adh5007 · https://doi.org/10.1126/sciadv.adv4951\nKuvat: NPS (public domain). Maalaukset: Charles R. Knight, B. Waterhouse Hawkins (public domain). Dyynikuva: NPS (public domain). Lätäkkövideo: Vaishak Shanbhag, Pexels. Musiikki: oma (Aikakoneklubi).\n#historia #jääkausi #tiede #Aikakoneklubi",
    ig="Jääkauden lapset loiskivat lätäkössä… jättiläislaiskiaisen jalanjäljessä 🦥💦\nWhite Sandsin jäljet ovat noin 21–23 tuhatta vuotta vanhoja, ja useimmat ovat teinien ja lasten!\nLähde: NPS, nps.gov/whsa/learn/nature/fossilized-footprints.htm\n#Aikakoneklubi #historia #jääkausi #tiede",
    tt="Lapset ovat hyppineet lätäköissä yli 20 000 vuotta 👣💦 #historia #jääkausi #tiede #Aikakoneklubi\nLähde: nps.gov/whsa/learn/nature/fossilized-footprints.htm",
    x="Tutkijat löysivät lasten jalanjälkiä, jotka ovat yli 20 000 vuotta vanhoja. Osa lapsista loiski lätäkössä jättiläislaiskiaisen jäljessä 🦥💦 Ajoitus: noin 21–23 tuhatta vuotta (osa tutkijoista epäilee vielä). Lähde: https://www.nps.gov/whsa/learn/nature/fossilized-footprints.htm",
    bs="Jääkauden lapset loiskivat lätäkössä jättiläislaiskiaisen jalanjäljessä! 🦥💦 White Sandsin jäljet ovat noin 21–23 tuhatta vuotta vanhoja. Osa tutkijoista haluaa vielä lisää todisteita, ja niin tiede toimii. Lähde: nps.gov/whsa #historia")),
}
CRED = {"ep01": """| Asset | Source | Licence | Use |
|---|---|---|---|
| Canopic jar with falcon's head, 1921.1018 (3D scan) | Cleveland Museum of Art, https://clevelandart.org/art/1921.1018 | CC0 (CMA Open Access) | Jar scenes (3D temple) |
| Fishing and Fowling, Tomb of Ipuy (object 547713) | The Met, https://www.metmuseum.org/art/collection/search/547713 | CC0 | Painting scene |
| Detail of a Wild Feline, Tomb of Khnumhotep (object 544547) | The Met, https://www.metmuseum.org/art/collection/search/544547 | CC0 | Blurred backdrops |
| Coffin of Khnumnakht, The Met 15.2.2a,b (object 544326) | https://www.metmuseum.org/art/collection/search/544326 | CC0 (Met Open Access) | Cut-out layer: coffin and salt scenes |
| Aerial drone footage of a pyramid (Giza), Blanka OG | Pexels 8134952, https://www.pexels.com/video/drone-footage-of-a-pyramid-8134952/ | Pexels Licence | Opening |
| HDRI studio_small_09 | https://polyhaven.com/a/studio_small_09 | CC0 | 3D lighting |
| Djed Pillar Amulet, faience, ca. 1080–30 BCE, The Met 89.2.539 (object 548359) | https://www.metmuseum.org/art/collection/search/548359 | CC0 (Met Open Access) | Cutaway: amulets line |
| Wedjat Amulet, blue faience, ca. 721–343 BCE, The Met 28.3.147 (object 552500) | https://www.metmuseum.org/art/collection/search/552500 | CC0 (Met Open Access) | Cutaway: wedjat-eye line |
| Fact sources (no assets) | British Museum, Notes for teachers: What is mummification? (PDF) and Ancient Egyptian mummification, Visit Resource (PDF), https://www.britishmuseum.org/learn/schools/ages-7-11/ancient-egypt/mummification ; Smithsonian https://www.si.edu/spotlight/ancient-egypt/mummies | n/a | Script facts |
| Sandstone textures | Poly Haven large_sandstone_blocks_01, https://polyhaven.com/a/large_sandstone_blocks_01 | CC0 | 3D temple |
""", "ep02": """| Asset | Source | Licence | Use |
|---|---|---|---|
| Human footprint photo, trench photo, adult + child trackways | NPS, https://www.nps.gov/whsa/learn/nature/fossilized-footprints.htm ("NPS Photo") | Public domain (US federal work) | Hook, trench, trackways, proof scene |
| Columbian mammoth, Charles R. Knight, 1909 | Wikimedia Commons, https://commons.wikimedia.org/wiki/File:Columbian_mammoth.jpg | Public domain | Animals scene |
| Pleistocene Edentates of Patagonia, B. Waterhouse Hawkins (Princeton University Art Museum) | https://commons.wikimedia.org/wiki/File:Benjamin_Waterhouse_Hawkins_-_Pleistocene_Edentates_of_Patagoni_-_PP331_-_Princeton_University_Art_Museum.jpg | Public domain | Giant sloths |
| White Sands dune photo (WHSA3778), NPS Digital Image Archives | https://commons.wikimedia.org/wiki/File:White_Sands_National_Monument_WHSA3778.jpg | Public domain (US federal work) | White Sands scene (verified location) |
| Child stomping in a puddle (feet only), Vaishak Shanbhag | Pexels 4729456, https://www.pexels.com/video/stomping-on-a-puddle-of-water-4729456/ | Pexels Licence | Ending (cropped 9:16, panned) |
| Footprint slab (sloth print with human prints) | Our own model, Sculta 0.4.6 (`studio/props/slab.sculta` -> `slab.glb`), https://github.com/wrong-nebula/sculta | Our own | 3D puddle and proof scenes |
"""}
COMMON = """| Kid Toko (3D body, face = traced canon master on a Blue #1149A6 disc) | Toko Midori brand canon (mbace1/Suds-Jack, toko/BRAND.md, toko/master), code rig in studio/src/reel | Our own | Host beats |
| Music and signature (motif A, time-jump, bed, ticks) | Our own composition (pipeline/compose.py) played on VSCO 2 Community Edition samples, https://github.com/sgossner/VSCO-2-CE | CC0 1.0 | Score |
| Foley (steps, salt, linen, stone, splash, taps) | Our own: synthesised in pipeline/ep_audio.py or played on VSCO 2 CE percussion (CC0). No Freesound previews are used any more | Our own / CC0 | On-screen sounds only |
| Fonts: Lilita One, Atkinson Hyperlegible | Google Fonts | SIL Open Font License | Captions, cards |
| Placeholder narration (review cuts only) | edge-tts: en-US-JennyNeural, fi-FI-NooraNeural (-6%) | Not for publishing | Replaced by Toko's recording |
"""
for ep in ("ep01", "ep02"):
    d = os.path.join(OUT, ep); os.makedirs(d, exist_ok=True); C = COPY[ep]
    for L in ("en", "fi"):
        t = tl(f"{ep}_{L}"); lines = [f"# {ep.upper()} recording script ({'English' if L == 'en' else 'suomi'})", "",
          "Read warmly and clearly for ages 8 to 12. Timings are from the placeholder cut; your natural pace sets the final timing (the edit follows your recording)." if L == "en" else "Lue lämpimästi ja selkeästi 8–12-vuotiaille. Ajat ovat väliaikaisesta versiosta; oma tahtisi ratkaisee lopullisen ajoituksen (leikkaus seuraa äänitystä).", "",
          "Save one file per line as s0.wav, s1.wav, … (or one long take; the pipeline finds the lines)." if L == "en" else "Tallenna yksi tiedosto per repliikki: s0.wav, s1.wav, … (tai yksi pitkä otto; putki löytää repliikit).", "",
          "| # | Start | Length | Line |", "|---|---|---|---|"]
        for s in t["sentences"]: lines.append(f"| {s['i']} | {s['s']:.1f} s | {s['e'] - s['s']:.1f} s | {s['text']} |")
        lines += ["", f"Narration ends at {t['voice_end']:.1f} s; end card to {t['total']:.1f} s."]
        if ep == "ep02" and L == "fi": lines += ["", 'Ääntämisohje: rivi 9 "21–23 tuhannen" luetaan "kahdenkymmenenyhden–kahdenkymmenenkolmen tuhannen vuoden ikään" (tai "noin kahdenkymmenentuhannen vuoden"). Väliaikaisääni lukee numerot kömpelösti.']
        open(os.path.join(d, f"RECORDING_SCRIPT_{L.upper()}.md"), "w").write("\n".join(lines) + "\n")
    out = [f"# {ep.upper()} titles, captions and platform copy (review: nothing is posted)", "", f"Verified source: {C['src']} · also {C['src2']}", ""]
    for L in ("en", "fi"):
        c = C[L]; assert len(c["bs"]) <= 300, (ep, L, len(c["bs"]))
        out += [f"## {'English' if L == 'en' else 'Suomi'}", f"**Title:** {c['title']}", f"Alternatives: {' / '.join(c['alt'])}", "", f"**Caption (with source):** {c['cap']}", "", f"**Hashtags:** {c['tags']}", "",
                "**YouTube Shorts** (title + description; mark as Made for Kids)", c["yt"], "", "**Instagram Reels**", c["ig"], "", "**TikTok**", c["tt"], "", f"**X** ({len(c['x'])} characters)", c["x"], "", f"**Bluesky** ({len(c['bs'])}/300 characters)", c["bs"], ""]
    open(os.path.join(d, "COPY.md"), "w").write("\n".join(out))
    open(os.path.join(d, "CREDITS.md"), "w").write(f"# {ep.upper()} credits\nEvery asset in the {ep.upper()} cuts, with its licence. No NC, editorial-only or ShareAlike licences.\n\n" + CRED[ep] + COMMON.split("\n", 0)[0])
print("docs ok")
