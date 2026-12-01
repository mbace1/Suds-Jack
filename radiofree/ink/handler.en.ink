// Radio Free Helsinki — dead air: the handler (DEAD_AIR.md §4).
// English is the source; handler.fi.ink and handler.ja.ink follow it knot for
// knot and choice for choice, and test/ink.mjs fails if they stop matching.
// The page sets the variables before the story starts: how much has been dug
// up, and which secrets. Toko speaks the pieces' register: quiet, dry, no jokes.
// Compile with `node tools/ink.mjs`; the gate fails if js/ink/ is stale.

VAR dug = 0
VAR total = 3
VAR piece_1 = false
VAR file_warehouse = false
VAR piece_2 = false

Most people tune straight through it.
The broadcast says what it can. What it cannot, I bury where the archive does not look.
{ dug == 0:
    The archive keeps everything except one thing: how far a stranger got in a game. A score nobody reaches is the last unindexed place in this city.
    Get far enough and you dig up what I left there. Then come back here.
}
{ dug > 0 && dug < total:
    You have dug up {dug} of {total}. Keep listening.
}
{ dug >= total:
    That is everything I have buried, for now. The city keeps writing. So do I.
}
-> talk

=== talk ===
* [Who are you?]
    Somebody who listens at night. That is all the archive would write down, so that is all I will say.
    -> talk
* [Why hide things in games?]
    The archive thinks play is noise. It files what you buy, where you stand, who you call. A minute survived in a pit of skulls means nothing to it.
    Nothing is the safest place there is.
    -> talk
* {piece_1} [The woman in Pasila.]
    She heard something on a night shift and kept it. I have been trying to hear it ever since.
    Dig further and you will too.
    -> talk
* {file_warehouse} [Warehouse of Thought.]
    They keep everything so that nobody has to remember anything. Remembering is the one thing they cannot sell back to you.
    -> talk
* {piece_2} [The second frequency.]
    He read names. I read the wire. Only one of us is still on air, and I do not think that is because I was better at it.
    -> talk
+ [I will keep listening.]
    Good. Leave the dial where it is.
    -> END
