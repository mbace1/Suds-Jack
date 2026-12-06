// Radio Free Helsinki — kuollut ilma: käsittelijä. Seuraa handler.en.inkiä
// solmu solmulta ja valinta valinnalta (test/ink.mjs). Luonnos: kaipaa
// natiivin lukijan.

VAR dug = 0
VAR total = 3
VAR piece_1 = false
VAR file_warehouse = false
VAR piece_2 = false

Useimmat virittävät suoraan sen ohi.
Lähetys sanoo sen, minkä voi. Sen, mitä se ei voi, minä hautaan sinne, minne arkisto ei katso.
{ dug == 0:
    Arkisto säilyttää kaiken paitsi yhden asian: kuinka pitkälle vieras pääsi pelissä. Pistemäärä, johon kukaan ei yllä, on tämän kaupungin viimeinen indeksoimaton paikka.
    Pääse tarpeeksi pitkälle, niin kaivat esiin sen, minkä jätin sinne. Tule sitten takaisin tänne.
}
{ dug > 0 && dug < total:
    Olet kaivanut esiin {dug}/{total}. Jatka kuuntelemista.
}
{ dug >= total:
    Siinä on kaikki, minkä olen haudannut, toistaiseksi. Kaupunki kirjoittaa edelleen. Niin minäkin.
}
-> talk

=== talk ===
* [Kuka sinä olet?]
    Joku, joka kuuntelee öisin. Sen verran arkisto kirjaisi ylös, joten sen verran minäkin kerron.
    -> talk
* [Miksi piilottaa asioita peleihin?]
    Arkiston mielestä leikki on kohinaa. Se arkistoi, mitä ostat, missä seisot ja kenelle soitat. Minuutti kallokuopassa ei merkitse sille mitään.
    Ei mitään on turvallisin paikka, mitä on.
    -> talk
* {piece_1} [Nainen Pasilassa.]
    Hän kuuli jotain yövuorossa ja piti sen itsellään. Olen yrittänyt kuulla sen siitä asti.
    Kaiva syvemmälle, niin sinäkin kuulet.
    -> talk
* {file_warehouse} [Warehouse of Thought.]
    He säilyttävät kaiken, jotta kenenkään ei tarvitse muistaa mitään. Muistaminen on ainoa asia, jota he eivät voi myydä sinulle takaisin.
    -> talk
* {piece_2} [Toinen taajuus.]
    Hän luki nimiä. Minä luin sähkettä. Enää toinen meistä on lähetyksessä, enkä usko, että se johtuu siitä, että olin parempi.
    -> talk
+ [Jatkan kuuntelemista.]
    Hyvä. Jätä taajuus siihen, missä se on.
    -> END
