// Riddle & level data. Pure data — no rendering or scoring logic lives here.
// Riddle types:
//   'choice' — pick one of the multiple-choice answers in the dialog
//   'object' — pick one of the 3D props that appear in the world (options carry a `prop` kind)
// Every riddle has a `clue` that is hidden at a glowing spot in the world (clueSpot index),
// two hints (the second one also removes a wrong option), and a short `reveal` shown on success.

export const LEVELS = [
  {
    id: 1,
    name: 'Mystery Forest',
    subtitle: 'Simple observation riddles',
    theme: 'forest',
    time: 60,
    npc: { type: 'owl', name: 'Professor Hoot', color: 0x8a6a45 },
    intro: 'Who-o goes there? Welcome, traveller! The forest keeps its treasures behind riddles. Look closely at the world around you — answers hide in plain sight.',
    outro: 'Hoo-ray! The forest gate is open. The ancient temple awaits beyond the dunes…',
    riddles: [
      {
        id: 'f1', type: 'choice', clueSpot: 0,
        text: 'I have rings but no fingers. I never speak, yet I can tell you my age. What am I?',
        options: ['A wedding band', 'A tree stump', 'A planet', 'A clock'],
        answer: 1,
        clue: 'The old stump is cut flat. Circles ripple outward from its heart, one for every year it lived.',
        hints: ['Look at what is left when a tree is felled.', 'Count its rings — each is a year of growth.'],
        reveal: 'Tree rings record a tree’s age.'
      },
      {
        id: 'f2', type: 'choice', clueSpot: 1,
        text: 'I glow in the dark but I am no star. I wear a cap but have no head. What am I?',
        options: ['A firefly', 'A lantern', 'A mushroom', 'The moon'],
        answer: 2,
        clue: 'Beside the pond, pale lights bloom on short, thick stalks under round little caps.',
        hints: ['I grow from the damp ground, not from the sky.', 'Look near the water — I have a cap and a stem.'],
        reveal: 'Glowing fungi light the forest floor.'
      },
      {
        id: 'f3', type: 'object', clueSpot: 2,
        text: 'The shorter I grow, the more I work. I weep as I give you light. Choose me!',
        options: [
          { prop: 'key', label: 'Iron key' },
          { prop: 'candle', label: 'Candle' },
          { prop: 'egg', label: 'Speckled egg' },
          { prop: 'book', label: 'Old book' }
        ],
        answer: 1,
        clue: 'A puddle of wax cools beside a burnt-out wick. Whatever left it was melting while it glowed.',
        hints: ['I burn, and what I am made of runs down my sides.', 'Fire is my friend — and my end.'],
        reveal: 'A candle shrinks as it burns.'
      },
      {
        id: 'f4', type: 'choice', clueSpot: 3,
        text: 'I follow you all day long, copy every move, yet vanish in the dark. What am I?',
        options: ['An echo', 'A shadow', 'A reflection', 'A ghost'],
        answer: 1,
        clue: 'Look at the ground behind you. Something dark stretches out from your feet and walks when you walk.',
        hints: ['I need light to exist.', 'Turn your camera and look down at your own feet.'],
        reveal: 'Shadows need light to exist.'
      },
      {
        id: 'f5', type: 'object', clueSpot: 4,
        text: 'I never speak, yet I repeat your every move. I show your face but keep no secrets. Choose me!',
        options: [
          { prop: 'mirror', label: 'Silver mirror' },
          { prop: 'clock', label: 'Brass clock' },
          { prop: 'bell', label: 'Little bell' },
          { prop: 'feather', label: 'White feather' }
        ],
        answer: 0,
        clue: 'A smooth silver disc on a mossy rock shows a very familiar face — your own.',
        hints: ['You look at me every morning.', 'Whoever looks into me sees themselves.'],
        reveal: 'A mirror reflects whatever stands before it.'
      }
    ]
  },
  {
    id: 2,
    name: 'Ancient Temple',
    subtitle: 'Mathematical riddles',
    theme: 'temple',
    time: 70,
    npc: { type: 'golem', name: 'Guardian Khepri', color: 0xc9a25a },
    intro: 'Mortal. The stones of this temple count everything — every grain, every star. Prove your mind is sharp, and the sealed vault shall open.',
    outro: 'The sums are settled. The vault opens… and a foggy city of secrets lies ahead.',
    riddles: [
      {
        id: 't1', type: 'choice', clueSpot: 0,
        text: 'I am a number. Double me, add six, and you reach twenty. What number am I?',
        options: ['5', '7', '10', '14'],
        answer: 1,
        clue: 'The wall carving reads: 2 × ? + 6 = 20. Work backwards: take away six, then halve.',
        hints: ['Undo the steps in reverse order: 20 − 6 first.', '20 − 6 = 14. Now halve it.'],
        reveal: '2 × 7 + 6 = 20.'
      },
      {
        id: 't2', type: 'choice', clueSpot: 1,
        text: 'Three numbers in a row add up to 42. What is the largest of the three?',
        options: ['13', '14', '15', '16'],
        answer: 2,
        clue: 'The middle number of three in a row is their average. 42 ÷ 3 tells you the middle one.',
        hints: ['Consecutive numbers: n, n+1, n+2.', 'The middle number is 14, so the biggest is one more.'],
        reveal: '13 + 14 + 15 = 42.'
      },
      {
        id: 't3', type: 'object', clueSpot: 2,
        text: 'Which tablet continues the sacred pattern?  2, 4, 8, 16, …',
        options: [
          { prop: 'tablet', label: '24', text: '24' },
          { prop: 'tablet', label: '32', text: '32' },
          { prop: 'tablet', label: '30', text: '30' },
          { prop: 'tablet', label: '18', text: '18' }
        ],
        answer: 1,
        clue: 'Each number on the golden frieze is twice the one before it.',
        hints: ['Look at the jump from 4 to 8, and 8 to 16.', 'Each step doubles. What is double 16?'],
        reveal: 'Doubling pattern: 16 × 2 = 32.'
      },
      {
        id: 't4', type: 'choice', clueSpot: 3,
        text: 'A scribe carves 5 hieroglyphs every minute. How many does he carve in one hour and fifteen minutes?',
        options: ['300', '350', '375', '450'],
        answer: 2,
        clue: 'An hour and fifteen minutes is seventy-five minutes in the sand-clock’s eyes.',
        hints: ['Convert the time to minutes first.', '75 minutes × 5 per minute.'],
        reveal: '75 × 5 = 375.'
      },
      {
        id: 't5', type: 'choice', clueSpot: 4,
        text: 'What is the smallest two-digit number whose digits add up to nine?',
        options: ['18', '27', '36', '90'],
        answer: 0,
        clue: 'Scratched on the pillar: 1 + 8, 2 + 7, 3 + 6… the smallest tens digit comes first.',
        hints: ['You want the smallest possible tens digit.', 'Start with 1 in the tens place. What goes with it to make nine?'],
        reveal: '1 + 8 = 9, and 18 is the smallest.'
      }
    ]
  },
  {
    id: 3,
    name: 'Detective Room',
    subtitle: 'Logical reasoning',
    theme: 'detective',
    time: 80,
    npc: { type: 'detective', name: 'Inspector Fogg', color: 0x5a4a3a },
    intro: 'Ah, a fresh pair of eyes. The case has stumped Scotland Yard. Gather the facts, weigh the evidence, and let logic lead — never the gut.',
    outro: 'Case closed! But the trail leads to open water… a map to a treasure island.',
    riddles: [
      {
        id: 'd1', type: 'choice', clueSpot: 0,
        text: 'A man points at a portrait: “Brothers and sisters I have none, but that man’s father is my father’s son.” Who is in the portrait?',
        options: ['The man himself', 'His son', 'His father', 'His nephew'],
        answer: 1,
        clue: 'The case notes: “my father’s son” is the speaker himself, since he has no brothers.',
        hints: ['Who is “my father’s son” when you have no siblings?', 'So the portrait man’s father is the speaker. Whose father is the speaker?'],
        reveal: 'The portrait shows his son.'
      },
      {
        id: 'd2', type: 'choice', clueSpot: 1,
        text: 'Three crates are all mislabelled: “Apples”, “Oranges”, “Mixed”. You peek into “Mixed” and see only apples. What does the crate labelled “Oranges” hold?',
        options: ['Only oranges', 'Only apples', 'A mixture', 'It is empty'],
        answer: 2,
        clue: 'A mislabelled “Mixed” crate cannot be mixed — so it must be pure. The pinned note says: “Eliminate, don’t guess.”',
        hints: ['The “Mixed” crate holds only apples. So where do oranges and mixed go?', '“Apples” can’t be apples, and can’t be mixed… so it is oranges.'],
        reveal: 'Mixed → Apples, Apples → Oranges, so Oranges → Mixed.'
      },
      {
        id: 'd3', type: 'object', clueSpot: 2,
        text: 'The butler swears he read all night by candlelight. Only one item on the desk proves he lied. Choose it!',
        options: [
          { prop: 'candle', label: 'Candle — wax unmelted' },
          { prop: 'book', label: 'Book — worn spine' },
          { prop: 'key', label: 'Key — polished' },
          { prop: 'clock', label: 'Clock — ticking' }
        ],
        answer: 0,
        clue: 'If you read by candlelight, the candle burns down. Check which light source hasn’t changed at all.',
        hints: ['Which item should have changed if it was used all night?', 'A burned candle melts. Which candle did not?'],
        reveal: 'A candle that never melted was never lit.'
      },
      {
        id: 'd4', type: 'choice', clueSpot: 3,
        text: 'Two fathers and two sons went fishing. Each caught one fish, yet only three fish were caught. How is that possible?',
        options: [
          'One fish escaped',
          'They shared a fish',
          'Three people: grandfather, father and son',
          'One of them lied'
        ],
        answer: 2,
        clue: 'A family tree sketched on the corkboard: one man is a father AND a son at once.',
        hints: ['Can one person be both a father and a son?', 'Draw three generations: grandfather → father → son.'],
        reveal: 'Grandfather, father and son — only three people.'
      },
      {
        id: 'd5', type: 'choice', clueSpot: 4,
        text: 'The thief is either left-handed or wore gloves. Footprints and a clean doorknob show he did NOT wear gloves. What must be true?',
        options: ['He is left-handed', 'He is right-handed', 'He was not there', 'He wore a hat'],
        answer: 0,
        clue: 'The inspector’s notebook: “Either A or B. Not B. Therefore…” the page ends in a smudge.',
        hints: ['“Either/or” — if one option is ruled out, the other stands.', 'He did not wear gloves, so which option remains?'],
        reveal: 'Process of elimination: he is left-handed.'
      }
    ]
  },
  {
    id: 4,
    name: 'Treasure Island',
    subtitle: 'Challenging riddles',
    theme: 'island',
    time: 90,
    npc: { type: 'pirate', name: 'Captain Barnacle', color: 0x7a2d2d },
    intro: 'Arrr! Ye’ve sailed far, matey. The great treasure be guarded by the trickiest riddles on the seven seas. Answer true, and the gold be yers!',
    outro: 'Yo ho ho! The great treasure is yours, Treasure Master!',
    riddles: [
      {
        id: 'i1', type: 'choice', clueSpot: 0,
        text: 'The more of me you take, the more you leave behind. What am I?',
        options: ['Footsteps', 'Gold coins', 'Time', 'Sand'],
        answer: 0,
        clue: 'A line of prints marches along the wet sand, each one left behind by whoever walked here.',
        hints: ['Think about walking along a beach.', 'Each one you take leaves a mark in the sand.'],
        reveal: 'Every step you take leaves a footstep behind.'
      },
      {
        id: 'i2', type: 'choice', clueSpot: 1,
        text: 'I have cities, but no houses. I have mountains, but no trees. I have water, but no fish. What am I?',
        options: ['A dream', 'A painting', 'A map', 'A globe-shaped cake'],
        answer: 2,
        clue: 'A weathered chart is pinned to the wreck, inked with tiny towns, hills and seas.',
        hints: ['A pirate never leaves port without me.', 'I show places without being any of them.'],
        reveal: 'A map has symbols, not the real things.'
      },
      {
        id: 'i3', type: 'choice', clueSpot: 2,
        text: 'I am not alive, but I grow. I have no lungs, but I need air. Water kills me. What am I?',
        options: ['A cloud', 'Fire', 'A crystal', 'A balloon'],
        answer: 1,
        clue: 'Beside the burnt-out campfire: ash, scorched driftwood — and a bucket of seawater next to it.',
        hints: ['Cooks and pirates both rely on me.', 'Without air I go out. Water puts me out.'],
        reveal: 'Fire spreads, needs oxygen, and water douses it.'
      },
      {
        id: 'i4', type: 'object', clueSpot: 3,
        text: 'I have teeth, yet I never bite. I hold a secret, yet I tell no tales. Choose what opens the treasure!',
        options: [
          { prop: 'compass', label: 'Brass compass' },
          { prop: 'key', label: 'Rusty key' },
          { prop: 'coin', label: 'Gold doubloon' },
          { prop: 'bell', label: 'Ship’s bell' }
        ],
        answer: 1,
        clue: 'A great padlocked chest stands in the cove. Whatever opens it must fit the lock’s teeth.',
        hints: ['What do you need to open a locked chest?', 'Toothy on one end, a ring on the other.'],
        reveal: 'A key has teeth but cannot bite.'
      },
      {
        id: 'i5', type: 'choice', clueSpot: 4,
        text: 'I speak without a mouth and hear without ears. I have no body, but I come alive with the wind. What am I?',
        options: ['A parrot', 'A ghost', 'An echo', 'A whisper'],
        answer: 2,
        clue: 'Shout into the cove and, a moment later, your own voice answers from the cliffs.',
        hints: ['I repeat whatever you call out.', 'Cliffs and canyons give me life.'],
        reveal: 'An echo repeats your voice.'
      }
    ]
  }
];

export const SCORING = {
  correct: 100,
  noHintBonus: 50,
  timeBonus: 25,
  timeBonusThreshold: 0.5, // remaining-time fraction needed for the time bonus
  hintPenalty: 20,
  levelComplete: 200,
  gem: 10
};
