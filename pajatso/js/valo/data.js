// VALOMERKKI (last call): every number of the run, as data.
//
// CloverPit's run on the bare Pajatso. Money is the score: markka off the
// machine pays the TAB. A coin costs a markka, so what you put in the till is
// what you cannot shoot. TICKETS buy charms and nothing else, and you get more
// of them for playing FEWER coins.

export const LOCKS = 3;                       // the first slice; the door is drawn with eight
export const DOOR_LOCKS = 8;
// what each lock costs, against the pot below. Measured (test/valorun.mjs):
// aim alone or charms alone do not open the third lock, the two together do.
export const TABS = [45, 80, 140];
// the pot after a long evening: half the hump a fresh machine hangs with, and
// what the barman tops it back up to when a lock opens
export const POT = [1, 1, 2, 3, 4, 5, 8, 5, 4, 3, 2, 1, 1];
export const ROUNDS = 3;                      // rounds before the tab is due

// the choice that opens every round
export const HANDS = {
  long:  { coins: 14, cost: 14, tickets: 1 },
  short: { coins: 7, cost: 7, tickets: 3 },
  pity:  { coins: 5, cost: 0, tickets: 0 },   // only when you cannot afford the short one
};
export const START = { pocket: 16, tickets: 2 };
export const INTEREST = 0.1;                  // on the till, at the end of every round
export const EARLY_TICKETS = 2;               // per round you did not need
export const SLOTS = 4;
export const OFFERS = 3;
export const REROLL = 1;
export const WOBBLE = 1.5;                    // the spring: the base machine's is 5
export const STREAK = 3;

// TOKO'S COIN, the house's 666. Some rounds one coin of the hand is his: black,
// with his face on it, and it shows itself only when it is next. In a paying
// window it takes everything won this round that is not in the till; miss, and
// he pays you for the nerve. So for one pull the good lever is the bad one.
// Measured at WOBBLE 1.5: a random pull is caught 43% of the time, the worst
// spot 76%, the safest (hard, about 95%) 21%, and a nudge can still save it.
export const TOKO = {
  chance: [0.5, 0.75, 1],                     // a round, by lock; never the first round of a run
  nerve: 1,                                   // tickets for a miss
  takes: 1,                                   // the share of the unbanked winnings he takes
};
export const RUNNER = 1;                      // coins of the hand it costs to bank mid-round

// How charm and deal effects combine: `sum` adds, `mul` multiplies. A charm
// bends a number the machine already has; it never adds a verb.
export const RULES = {
  wobble: ['mul', 1], winMul: ['mul', 1], half: ['sum', 0], one: ['sum', 0], potti: ['sum', 0],
  wide: ['sum', 0], coins: ['sum', 0], nudges: ['sum', 0], interest: ['sum', 0], feed: ['sum', 0],
  neighbours: ['sum', 0], first: ['sum', 0], streak: ['sum', 0], nerve: ['sum', 0], takes: ['mul', 1], tokoOdds: ['sum', 0],
};

export const CHARMS = [
  { id: 'steady', price: 3, name: 'Steady Hand', text: 'The spring shakes half as much. Aim at a window and mean it.', rules: { wobble: 0.5 } },
  { id: 'pint', price: 3, name: 'Third Pint', text: 'Every win pays half again. Your hand shakes twice as much.', rules: { winMul: 1.5, wobble: 2 } },
  { id: 'brass', price: 3, name: 'Brass 1:50', text: 'The 1:50 windows pay 1:50 more.', rules: { half: 1.5 } },
  { id: 'cheap', price: 2, name: 'Fat Markka', text: 'The 1:00 windows pay 2 more.', rules: { one: 2 } },
  { id: 'red', price: 4, name: 'Red Bulb', text: 'The 7:00 pays 14 more.', rules: { potti: 14 } },
  { id: 'file', price: 3, name: 'Nail File', text: 'Every window is filed a little wider.', rules: { wide: 0.25 } },
  { id: 'elbow', price: 4, name: 'Sharp Elbow', text: 'A win also takes the nearest stack on each side.', rules: { neighbours: 1 } },
  { id: 'jar', price: 2, name: 'Tip Jar', text: 'Eight house coins fall into the pot at the start of every round.', rules: { feed: 8 } },
  { id: 'round', price: 3, name: 'First Round', text: 'The first win of every round pays triple.', rules: { first: 3 } },
  { id: 'roll', price: 4, name: 'On a Roll', text: 'Every third win in a row pays double.', rules: { streak: 2 } },
  { id: 'spare', price: 2, name: 'Coat Pocket', text: 'Three more coins every round, on the house.', rules: { coins: 3 } },
  { id: 'book', price: 2, name: 'Savings Book', text: 'The till pays 10% more interest.', rules: { interest: 0.1 } },
  { id: 'cat', price: 2, name: 'Black Cat', text: 'Get away from Toko’s coin and he pays 2 more tickets.', rules: { nerve: 2 } },
  { id: 'sock', price: 2, name: 'Money Sock', text: 'Toko’s coin only finds half of what you won.', rules: { takes: 0.5 } },
];

// Toko calls when a lock opens. `rules` are for good; `now` happens at once.
export const DEALS = [
  { id: 'tickets', name: 'Three tickets', text: 'Three tickets, no strings.', now: { tickets: 3 } },
  { id: 'fill', name: 'Fill it up', text: 'The pot is topped up with 25 house coins.', now: { feed: 25 } },
  { id: 'rate', name: 'A better rate', text: 'The till pays 5% more interest, for good.', rules: { interest: 0.05 } },
  { id: 'nudge', name: 'Loose screws', text: 'One more free nudge for every coin, for good.', rules: { nudges: 1 } },
  { id: 'overtime', name: 'Overtime', text: 'One more coin every round, for good.', rules: { coins: 1 } },
  { id: 'loan', name: 'Soft loan', text: '20 mk in your pocket now. The next tab is 25 bigger.', now: { cash: 20, tab: 25 } },
  { id: 'vodka', name: 'One for the road', text: 'Five tickets. Your hand shakes a third more, for good.', now: { tickets: 5 }, rules: { wobble: 1.33 } },
  { id: 'friend', name: 'A friend of mine', text: 'Four tickets. My coin turns up every round from now on.', now: { tickets: 4 }, rules: { tokoOdds: 1 } },
  { id: 'greed', name: 'Double or nothing', text: 'Every win pays a quarter more, for good. The till pays 5% less interest.', rules: { winMul: 1.25, interest: -0.05 } },
];

export const CALLS = [
  'One lock. Do not look so pleased, there are seven more on that door. Pick one.',
  'Two. The barman owes me money now. Pick before I change my mind.',
];
