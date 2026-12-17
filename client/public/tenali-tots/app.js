(() => {
  'use strict';

  /* ────────────────────────────────────────────────────────────
     Config
     ──────────────────────────────────────────────────────────── */

  const ROUNDS_PER_STAGE = 5;
  const AUDIO_DIR = 'assets/audio';

  const NUMBER_WORDS = {
    1: 'one',
    2: 'two',
    3: 'three',
    4: 'four',
    5: 'five',
    6: 'six',
    7: 'seven',
    8: 'eight',
    9: 'nine',
    10: 'ten',
    11: 'eleven',
    12: 'twelve',
    13: 'thirteen',
    14: 'fourteen',
    15: 'fifteen',
    16: 'sixteen',
    17: 'seventeen',
    18: 'eighteen',
    19: 'nineteen',
    20: 'twenty',
    21: 'twenty-one',
    22: 'twenty-two',
    23: 'twenty-three',
    24: 'twenty-four',
    25: 'twenty-five',
    26: 'twenty-six',
    27: 'twenty-seven',
    28: 'twenty-eight',
    29: 'twenty-nine',
    30: 'thirty',
    31: 'thirty-one',
    32: 'thirty-two',
    33: 'thirty-three',
    34: 'thirty-four',
    35: 'thirty-five',
    36: 'thirty-six',
    37: 'thirty-seven',
    38: 'thirty-eight',
    39: 'thirty-nine',
    40: 'forty',
    41: 'forty-one',
    42: 'forty-two',
    43: 'forty-three',
    44: 'forty-four',
    45: 'forty-five',
    46: 'forty-six',
    47: 'forty-seven',
    48: 'forty-eight',
    49: 'forty-nine',
    50: 'fifty',
  };
  const CHART_SIZE = 50;

  const PARTY_GUEST_COUNTS = [3, 4, 5];
  const GET_TARGETS = [2, 3, 4, 5, 6];
  const GET_TYPES = ['mango', 'marble', 'laddoo', 'diya'];
  const AANKH_TARGETS = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const AANKH_TYPES = ['laddoo', 'mango', 'marble', 'diya'];
  const BAZAAR_TARGETS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
  const BAZAAR_TYPES = ['chocolate', 'toy', 'book', 'pencil'];
  const OBJECT_PLURALS = {
    mango: 'mangoes', marble: 'marbles', laddoo: 'laddoos', diya: 'diyas',
    chocolate: 'chocolates', toy: 'toys', book: 'books', pencil: 'pencils',
  };
  const OBJECT_SINGULARS = {
    mango: 'mango', marble: 'marble', laddoo: 'laddoo', diya: 'diya',
    chocolate: 'chocolate', toy: 'toy', book: 'book', pencil: 'pencil',
  };
  const TELL_SESSION_ROUNDS = 5;
  const TELL_TARGETS = [3, 4, 5, 6, 7, 8, 9, 10];
  const TELL_THINGS = [
    { id: 'bunny', singular: 'bunny', plural: 'bunnies', kind: 'animal', art: 'bunny' },
    { id: 'bear', singular: 'bear', plural: 'bears', kind: 'animal', art: 'bear' },
    { id: 'cat', singular: 'cat', plural: 'cats', kind: 'animal', art: 'cat' },
    { id: 'frog', singular: 'frog', plural: 'frogs', kind: 'animal', art: 'frog' },
    { id: 'penguin', singular: 'penguin', plural: 'penguins', kind: 'animal', art: 'penguin' },
    { id: 'mango', singular: 'mango', plural: 'mangoes', kind: 'object', art: 'mango' },
    { id: 'marble', singular: 'marble', plural: 'marbles', kind: 'object', art: 'marble' },
    { id: 'laddoo', singular: 'laddoo', plural: 'laddoos', kind: 'object', art: 'laddoo' },
    { id: 'diya', singular: 'diya', plural: 'diyas', kind: 'object', art: 'diya' },
    { id: 'chocolate', singular: 'chocolate', plural: 'chocolates', kind: 'object', art: 'chocolate' },
    { id: 'toy', singular: 'toy', plural: 'toys', kind: 'object', art: 'toy' },
    { id: 'book', singular: 'book', plural: 'books', kind: 'object', art: 'book' },
    { id: 'pencil', singular: 'pencil', plural: 'pencils', kind: 'object', art: 'pencil' },
    { id: 'star', singular: 'star', plural: 'stars', kind: 'sticker', art: 'wish' },
    { id: 'sun', singular: 'sun', plural: 'suns', kind: 'sticker', art: 'sun' },
    { id: 'balloon', singular: 'balloon', plural: 'balloons', kind: 'sticker', art: 'balloon' },
    { id: 'rocket', singular: 'rocket', plural: 'rockets', kind: 'sticker', art: 'rocket' },
    { id: 'butterfly', singular: 'butterfly', plural: 'butterflies', kind: 'sticker', art: 'butterfly' },
    { id: 'crown', singular: 'crown', plural: 'crowns', kind: 'sticker', art: 'crown' },
    { id: 'drum', singular: 'drum', plural: 'drums', kind: 'sticker', art: 'drum' },
  ];

  const dynamicRequestKeys = [
    ...GET_TYPES.flatMap((type) => GET_TARGETS.map((n) => `get-${type}-${n}`)),
    ...AANKH_TYPES.flatMap((type) => AANKH_TARGETS.map((n) => `aankh-${type}-${n}`)),
    ...BAZAAR_TYPES.flatMap((type) => BAZAAR_TARGETS.map((n) => `bazaar-${type}-${n}`)),
  ];

  const VOICE_KEYS = [
    'number-1', 'number-2', 'number-3', 'number-4', 'number-5',
    'number-6', 'number-7', 'number-8', 'number-9', 'number-10',
    'praise-1', 'praise-2', 'praise-3', 'praise-4', 'praise-5',
    'praise-yay', 'try-again', 'tap-first', 'done',
    'party-give-hat', 'party-give-laddoo', 'party-give-gift',
    'party-thanks', 'party-already', 'party-everyone', 'party-done',
    'get-look-mangoes', 'get-look-marbles', 'get-look-laddoos', 'get-look-diyas',
    'get-few', 'get-many', 'get-done',
    'aankh-return', 'aankh-yay', 'aankh-done',
    'bazaar-look-chocolates', 'bazaar-look-toys', 'bazaar-look-books', 'bazaar-look-pencils',
    'bazaar-how', 'bazaar-yay', 'bazaar-done',
    ...dynamicRequestKeys,
  ];

  const VOICE_TEXT = {
    'number-1': 'one',
    'number-2': 'two',
    'number-3': 'three',
    'number-4': 'four',
    'number-5': 'five',
    'number-6': 'six',
    'number-7': 'seven',
    'number-8': 'eight',
    'number-9': 'nine',
    'number-10': 'ten',
    'praise-1': 'Yes! One!',
    'praise-2': 'Yes! Two!',
    'praise-3': 'Yes! Three!',
    'praise-4': 'Yes! Four!',
    'praise-5': 'Yes! Five!',
    'praise-yay': 'Super job!',
    'try-again': 'Oh, almost! Come on, listen once more — you can do it!',
    'tap-first': 'First, give the drum a little tap!',
    done: 'Super job! You listened so nicely!',
    'party-give-hat': 'Come on, give one party hat to each friend. Everyone gets one!',
    'party-give-laddoo': 'Yum! One laddoo for each friend. Everyone gets one!',
    'party-give-gift': 'Sweet! One return gift for each friend. Everyone gets one!',
    'party-thanks': 'Thank you, thank you!',
    'party-already': 'Oops, this friend already has one. Try another friend!',
    'party-everyone': 'Wow! Everyone has one. Such lovely sharing!',
    'party-done': 'What a happy birthday party! You shared with everyone!',
    'get-look-mangoes': 'Oops, that\'s not a mango. Look for mangoes!',
    'get-look-marbles': 'Oops, that\'s not a marble. Look for marbles!',
    'get-look-laddoos': 'Oops, that\'s not a laddoo. Look for laddoos!',
    'get-look-diyas': 'Oops, that\'s not a diya. Look for diyas!',
    'get-few': 'Almost! A few more — come on, let\'s try again!',
    'get-many': 'Whoa, too many! Let\'s count again!',
    'get-done': 'Wow! Mummy\'s basket is full. You\'re a counting star!',
    'aankh-return': 'Yay, you found them! Bring them to Mummy and say each number out loud!',
    'aankh-yay': 'Woohoo! You found every one! High five!',
    'aankh-done': 'Amazing! You searched, counted and shared every one!',
    'bazaar-look-chocolates': 'Oops, that\'s not a chocolate. Look for chocolates!',
    'bazaar-look-toys': 'Oops, that\'s not a toy. Look for toys!',
    'bazaar-look-books': 'Oops, that\'s not a book. Look for books!',
    'bazaar-look-pencils': 'Oops, that\'s not a pencil. Look for pencils!',
    'bazaar-how': 'Drag or tap each treat into the trolley, then say the number out loud. Come on, let\'s go shopping!',
    'bazaar-yay': 'Yay! The trolley is perfect! You\'re a counting superstar!',
    'bazaar-done': 'Hooray! You filled the trolley and counted every one!',
    'tell-yay': 'Yes! You counted every one! Super job!',
    'tell-done': 'Amazing! You counted every set all by yourself!',
  };

  for (const type of GET_TYPES) {
    for (const n of GET_TARGETS) {
      VOICE_TEXT[`get-${type}-${n}`] =
        `Ooh, can you bring me ${NUMBER_WORDS[n]} ${OBJECT_PLURALS[type]}? Shall we count them together?`;
    }
  }
  for (const type of AANKH_TYPES) {
    for (const n of AANKH_TARGETS) {
      VOICE_TEXT[`aankh-${type}-${n}`] =
        `Psst! Bring me ${NUMBER_WORDS[n]} ${OBJECT_PLURALS[type]}. Let's go on a garden hunt!`;
    }
  }
  for (const type of BAZAAR_TYPES) {
    for (const n of BAZAAR_TARGETS) {
      VOICE_TEXT[`bazaar-${type}-${n}`] =
        `Shopping time! Put ${NUMBER_WORDS[n]} ${OBJECT_PLURALS[type]} in the trolley. Count them out loud as you pack!`;
    }
  }
  for (const thing of TELL_THINGS) {
    VOICE_TEXT[`tell-${thing.id}`] =
      `How many ${thing.plural} can you see? Count them and tell me!`;
  }
  for (let n = 1; n <= CHART_SIZE; n += 1) {
    VOICE_TEXT[`chart-${n}`] = NUMBER_WORDS[n];
  }

  const ICONS = {
    ear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8.5a6.5 6.5 0 1 1 13 0c0 6-6 6-6 10a3.5 3.5 0 1 1-7 0"/><path d="M15 8.5a2.5 2.5 0 0 0-5 0v1a2 2 0 1 1 0 4"/></svg>',
    speech: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6.5A2.5 2.5 0 0 1 6 4h9a2.5 2.5 0 0 1 2.5 2.5v6A2.5 2.5 0 0 1 15 15H9.5L5.5 18V15h0A2.5 2.5 0 0 1 3.5 12.5v-6Z"/><path d="M18 8.5a4 4 0 0 1 0 5M20.5 6.5a7 7 0 0 1 0 9"/></svg>',
    speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4Z" fill="currentColor" stroke="none"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 12.5 5 5 10-11"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.6 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17l-5.6 3 1.1-6.3L2.9 9.3l6.3-.9L12 2.6Z" fill="currentColor" stroke="#2b2140" stroke-width="2" stroke-linejoin="round"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c.6 5.2 3.3 7.9 8.5 8.5-5.2.6-7.9 3.3-8.5 8.5-.6-5.2-3.3-7.9-8.5-8.5 5.2-.6 7.9-3.3 8.5-8.5Z" fill="#ffd166" stroke="#2b2140" stroke-width="2" stroke-linejoin="round"/></svg>',
  };

  const STAGES = {
    1: {
      name: 'Just listen',
      max: 3,
      required: [1, 2, 3],
      pillIcon: ICONS.ear,
      doneSub:
        'Hooray! You listened with your ears like a superstar! Ready for number words next?',
      celebrate(count) {
        return 'Yay! You matched the beats! High five!';
      },
    },
    2: {
      name: 'Hear the word',
      max: 4,
      required: [1, 2, 3, 4],
      pillIcon: ICONS.speech,
      doneSub:
        'Wow! You listened and counted so well! Next, let’s see the numerals pop up!',
      celebrate(count) {
        return `Woohoo! That's ${NUMBER_WORDS[count]} — you nailed it!`;
      },
    },
    3: {
      name: 'See the numeral',
      max: 5,
      required: [1, 2, 3, 4, 5],
      pillIcon: ICONS.speaker,
      doneSub:
        'Super job! You finished the whole number path! Play any stage again whenever you like!',
      celebrate(count) {
        return `Yay! That's ${count} — ${NUMBER_WORDS[count]}. You’re a number star!`;
      },
    },
  };

  let PARTY_ROUNDS = [
    {
      guests: 3,
      item: 'hat',
      itemName: 'party hat',
      label: 'Party hats',
      instructionKey: 'party-give-hat',
      giveText: 'Give one party hat to each friend.',
      playText: 'Tap a friend to give one party hat.',
      doneText: "Everyone has one! That's three — great sharing!",
    },
    {
      guests: 4,
      item: 'laddoo',
      itemName: 'laddoo',
      label: 'Laddoos',
      instructionKey: 'party-give-laddoo',
      giveText: 'Give one laddoo to each friend.',
      playText: 'Tap a friend to give one laddoo.',
      doneText: "Everyone has one! That's four — great sharing!",
    },
    {
      guests: 5,
      item: 'gift',
      itemName: 'return gift',
      label: 'Return gifts',
      instructionKey: 'party-give-gift',
      giveText: 'Give one return gift to each friend.',
      playText: 'Tap a friend to give one return gift.',
      doneText: "Everyone has one! That's five — great sharing!",
    },
  ];

  const FRIENDS = [
    { id: 'bunny', name: 'Chintu' },
    { id: 'bear', name: 'Guddu' },
    { id: 'cat', name: 'Mishti' },
    { id: 'frog', name: 'Tinku' },
    { id: 'penguin', name: 'Puchku' },
  ];

  const OBJECT_NAMES = {
    mango: { singular: 'mango', plural: 'mangoes', label: 'Mango' },
    marble: { singular: 'marble', plural: 'marbles', label: 'Marble' },
    laddoo: { singular: 'laddoo', plural: 'laddoos', label: 'Laddoo' },
    diya: { singular: 'diya', plural: 'diyas', label: 'Diya' },
  };

  let GET_ROUNDS = [
    {
      target: 2,
      object: 'mango',
      requestKey: 'get-mangoes',
      wrongKey: 'get-look-mangoes',
      requestText: 'Get me two mangoes.',
      doneText: "Yes! That's two mangoes — great counting!",
      table: { mango: 5, laddoo: 3, marble: 2 },
    },
    {
      target: 3,
      object: 'marble',
      requestKey: 'get-marbles',
      wrongKey: 'get-look-marbles',
      requestText: 'Get me three marbles.',
      doneText: "Yes! That's three marbles — great counting!",
      table: { marble: 6, mango: 2, laddoo: 2 },
    },
    {
      target: 4,
      object: 'laddoo',
      requestKey: 'get-laddoos',
      wrongKey: 'get-look-laddoos',
      requestText: 'Get me four laddoos.',
      doneText: "Yes! That's four laddoos — great counting!",
      table: { laddoo: 6, mango: 2, marble: 2 },
    },
    {
      target: 5,
      object: 'diya',
      requestKey: 'get-diyas',
      wrongKey: 'get-look-diyas',
      requestText: 'Get me five diyas.',
      doneText: "Yes! That's five diyas — great counting!",
      table: { diya: 7, mango: 1, marble: 1, laddoo: 1 },
    },
  ];

  const AANKH_POSITIONS = [
    { x: 35, y: 56 },
    { x: 33, y: 39 },
    { x: 43, y: 24 },
    { x: 57, y: 16 },
    { x: 72, y: 20 },
    { x: 85, y: 34 },
    { x: 87, y: 52 },
    { x: 78, y: 69 },
    { x: 64, y: 80 },
    { x: 52, y: 68 },
    { x: 58, y: 44 },
    { x: 20, y: 34 },
    { x: 47, y: 36 },
    { x: 68, y: 34 },
    { x: 92, y: 74 },
    { x: 42, y: 90 },
  ];

  let AANKH_ROUNDS = [
    {
      target: 2,
      object: 'laddoo',
      requestKey: 'aankh-laddoos',
      wrongKey: 'get-look-laddoos',
      requestText: 'Bring me two laddoos.',
      doneText: "Yes! That's two laddoos — you found, gave and counted every one!",
      objects: { laddoo: 3, mango: 3, marble: 3 },
    },
    {
      target: 4,
      object: 'mango',
      requestKey: 'aankh-mangoes',
      wrongKey: 'get-look-mangoes',
      requestText: 'Bring me four mangoes.',
      doneText: "Yes! That's four mangoes — you found, gave and counted every one!",
      objects: { mango: 6, laddoo: 2, marble: 2 },
    },
    {
      target: 6,
      object: 'marble',
      requestKey: 'aankh-marbles',
      wrongKey: 'get-look-marbles',
      requestText: 'Bring me six marbles.',
      doneText: "Yes! That's six marbles — you found, gave and counted every one!",
      objects: { marble: 8, laddoo: 2, mango: 1, diya: 1 },
    },
    {
      target: 8,
      object: 'diya',
      requestKey: 'aankh-diyas',
      wrongKey: 'get-look-diyas',
      requestText: 'Bring me eight diyas.',
      doneText: "Yes! That's eight diyas — you found, gave and counted every one!",
      objects: { diya: 10, laddoo: 1, mango: 1, marble: 1 },
    },
    {
      target: 10,
      object: 'laddoo',
      requestKey: 'aankh-ten-laddoos',
      wrongKey: 'get-look-laddoos',
      requestText: 'Bring me ten laddoos.',
      doneText: "Yes! That's ten laddoos — you found, gave and counted every one!",
      objects: { laddoo: 12, mango: 1, marble: 1, diya: 1 },
    },
  ];

  const BAZAAR_ITEMS = {
    chocolate: { singular: 'chocolate', plural: 'chocolates', zone: 'Chocolates', soft: '#ffe4d1' },
    toy: { singular: 'toy', plural: 'toys', zone: 'Toys', soft: '#ffe1ea' },
    book: { singular: 'book', plural: 'books', zone: 'Books', soft: '#e1eeff' },
    pencil: { singular: 'pencil', plural: 'pencils', zone: 'Pencils', soft: '#fff1bf' },
  };

  const BAZAAR_ZONES = ['chocolate', 'toy', 'book', 'pencil'];

  let BAZAAR_ROUNDS = [
    {
      target: 3,
      object: 'chocolate',
      requestKey: 'bazaar-choc-3',
      wrongKey: 'bazaar-look-chocolates',
      requestText: 'Put three chocolates in the trolley.',
      doneText: "Yes! That's three chocolates — you found, counted and packed every one!",
      objects: { chocolate: 4, toy: 2, book: 1, pencil: 1 },
    },
    {
      target: 6,
      object: 'toy',
      requestKey: 'bazaar-toys-6',
      wrongKey: 'bazaar-look-toys',
      requestText: 'Put six toys in the trolley.',
      doneText: "Yes! That's six toys — you found, counted and packed every one!",
      objects: { toy: 7, chocolate: 2, book: 1, pencil: 1 },
    },
    {
      target: 9,
      object: 'book',
      requestKey: 'bazaar-books-9',
      wrongKey: 'bazaar-look-books',
      requestText: 'Put nine books in the trolley.',
      doneText: "Yes! That's nine books — you found, counted and packed every one!",
      objects: { book: 10, chocolate: 1, toy: 1, pencil: 1 },
    },
    {
      target: 12,
      object: 'pencil',
      requestKey: 'bazaar-pencils-12',
      wrongKey: 'bazaar-look-pencils',
      requestText: 'Put twelve pencils in the trolley.',
      doneText: "Yes! That's twelve pencils — you found, counted and packed every one!",
      objects: { pencil: 13, chocolate: 1, toy: 1, book: 1 },
    },
    {
      target: 15,
      object: 'chocolate',
      requestKey: 'bazaar-choc-15',
      wrongKey: 'bazaar-look-chocolates',
      requestText: 'Put fifteen chocolates in the trolley.',
      doneText: "Yes! That's fifteen chocolates — you found, counted and packed every one!",
      objects: { chocolate: 16, toy: 1, book: 1 },
    },
  ];

  function randomInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function pickOne(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function pickNewObject(types, previous) {
    const options = types.filter((type) => type !== previous);
    return pickOne(options.length ? options : types);
  }

  function buildCounts(targetType, target, types, cap) {
    const counts = { [targetType]: Math.min(cap, target + randomInt(1, 2)) };
    let total = counts[targetType];
    const others = shuffle(types.filter((type) => type !== targetType));
    for (const type of others) {
      if (total >= cap) break;
      const room = Math.min(2, cap - total);
      if (room <= 0) break;
      const n = randomInt(1, room);
      counts[type] = n;
      total += n;
    }
    return counts;
  }

  function buildPartyRounds() {
    const guests = shuffle([...PARTY_GUEST_COUNTS]);
    let previousItem = '';
    return guests.map((count) => {
      const item = pickNewObject(['hat', 'laddoo', 'gift'], previousItem);
      previousItem = item;
      const itemName = item === 'gift' ? 'return gift' : item === 'hat' ? 'party hat' : 'laddoo';
      const label = item === 'gift' ? 'Return gifts' : item === 'hat' ? 'Party hats' : 'Laddoos';
      return {
        guests: count,
        item,
        itemName,
        label,
        instructionKey: `party-give-${item}`,
        giveText: `Ooh, give one ${itemName} to each friend. Everyone gets one!`,
        playText: `Tap a friend to give one ${itemName}.`,
        doneText: `Wow! Everyone has one! That's ${NUMBER_WORDS[count]} friends — such kind sharing!`,
      };
    });
  }

  function buildGetRounds() {
    const targets = shuffle([...GET_TARGETS]).slice(0, 4);
    let previousObject = '';
    return targets.map((target) => {
      const object = pickNewObject(GET_TYPES, previousObject);
      previousObject = object;
      const plural = OBJECT_PLURALS[object];
      return {
        target,
        object,
        requestKey: `get-${object}-${target}`,
        wrongKey: `get-look-${plural}`,
        requestText: `Ooh, can you bring me ${NUMBER_WORDS[target]} ${plural}? Let's count them together!`,
        doneText: `Yay! That's ${NUMBER_WORDS[target]} ${plural} — you counted them all!`,
        table: buildCounts(object, target, GET_TYPES, 12),
      };
    });
  }

  function buildAankhRounds() {
    const targets = [[2, 3], [4, 5], [6, 7], [8, 9], [10]].map((tier) => pickOne(tier));
    let previousObject = '';
    return targets.map((target) => {
      const object = pickNewObject(AANKH_TYPES, previousObject);
      previousObject = object;
      const plural = OBJECT_PLURALS[object];
      return {
        target,
        object,
        requestKey: `aankh-${object}-${target}`,
        wrongKey: `get-look-${plural}`,
        requestText: `Psst! Bring me ${NUMBER_WORDS[target]} ${plural}. Let's go on a garden hunt!`,
        doneText: `Woohoo! That's ${NUMBER_WORDS[target]} ${plural} — you found, gave and counted every one!`,
        objects: buildCounts(object, target, AANKH_TYPES, 14),
      };
    });
  }

  function buildBazaarRounds() {
    const targets = [[3, 4, 5], [6, 7, 8], [9, 10, 11], [12, 13, 14], [15]].map((tier) => pickOne(tier));
    let previousObject = '';
    return targets.map((target) => {
      const object = pickNewObject(BAZAAR_TYPES, previousObject);
      previousObject = object;
      const plural = OBJECT_PLURALS[object];
      return {
        target,
        object,
        requestKey: `bazaar-${object}-${target}`,
        wrongKey: `bazaar-look-${plural}`,
        requestText: `Shopping time! Put ${NUMBER_WORDS[target]} ${plural} in the trolley. Count them out loud!`,
        doneText: `Yay! That's ${NUMBER_WORDS[target]} ${plural} — you found, counted and packed every one!`,
        objects: buildCounts(object, target, BAZAAR_TYPES, 18),
      };
    });
  }

  const STICKERS = [
    { id: 'sun', name: 'Sooraj', soft: '#fff1bf' },
    { id: 'wish', name: 'Sitara', soft: '#ffe4ef' },
    { id: 'rainbow', name: 'Dhanush', soft: '#e6f3ff' },
    { id: 'balloon', name: 'Gubbara', soft: '#ffe4e4' },
    { id: 'hat', name: 'Topi', soft: '#ffe7c4' },
    { id: 'laddoo', name: 'Laddoo', soft: '#ffe4f0' },
    { id: 'gift', name: 'Tohfa', soft: '#ece4ff' },
    { id: 'drum', name: 'Dhol', soft: '#ffe2dc' },
    { id: 'rocket', name: 'Rocket', soft: '#e4efff' },
    { id: 'crown', name: 'Taj', soft: '#fff0bd' },
    { id: 'butterfly', name: 'Titli', soft: '#ffe6f3' },
    { id: 'chinnu', name: 'Chinnu', soft: '#dcf7f0' },
  ];

  const REWARDS_KEY = 'tenali-tots.rewards.v1';

  const COUNT_TONES = [523.25, 587.33, 659.25, 783.99, 880.0];
  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ────────────────────────────────────────────────────────────
     Chinnu
     ──────────────────────────────────────────────────────────── */

  function mascotSVG() {
    return `
      <svg class="mascot-svg" viewBox="0 0 260 260" role="img" aria-label="Chinnu, a round teal buddy wearing headphones">
        <ellipse cx="130" cy="242" rx="78" ry="10" fill="rgba(43,33,64,.14)"/>

        <circle cx="46" cy="176" r="18" fill="#2bb8a5"/>
        <circle cx="214" cy="176" r="18" fill="#2bb8a5"/>

        <circle cx="62" cy="86" r="27" fill="#2bb8a5"/>
        <circle cx="62" cy="86" r="13" fill="#ff9aa2"/>
        <circle cx="198" cy="86" r="27" fill="#2bb8a5"/>
        <circle cx="198" cy="86" r="13" fill="#ff9aa2"/>

        <path d="M48 112C48 28 212 28 212 112" fill="none" stroke="#2b2140" stroke-width="21" stroke-linecap="round"/>
        <path d="M48 112C48 28 212 28 212 112" fill="none" stroke="#ff6b6b" stroke-width="14" stroke-linecap="round"/>

        <circle cx="130" cy="140" r="86" fill="#45cdb8"/>
        <path d="M74 102C84 82 102 68 124 64" fill="none" stroke="#93f2e5" stroke-width="9" stroke-linecap="round" opacity=".65"/>

        <ellipse cx="130" cy="148" rx="64" ry="57" fill="#fff8ea"/>

        <circle cx="82" cy="158" r="11" fill="#ff9aa2" opacity=".62"/>
        <circle cx="178" cy="158" r="11" fill="#ff9aa2" opacity=".62"/>

        <g class="mood mood-open">
          <ellipse cx="102" cy="134" rx="9.5" ry="12.5" fill="#2b2140"/>
          <circle cx="105.5" cy="129.5" r="3.4" fill="#fff"/>
          <circle cx="98.5" cy="138.5" r="1.8" fill="#fff" opacity=".8"/>
          <ellipse cx="158" cy="134" rx="9.5" ry="12.5" fill="#2b2140"/>
          <circle cx="161.5" cy="129.5" r="3.4" fill="#fff"/>
          <circle cx="154.5" cy="138.5" r="1.8" fill="#fff" opacity=".8"/>
        </g>

        <g class="mood mood-listening">
          <path d="M90 135Q102 145 114 135" fill="none" stroke="#2b2140" stroke-width="6" stroke-linecap="round"/>
          <path d="M146 135Q158 145 170 135" fill="none" stroke="#2b2140" stroke-width="6" stroke-linecap="round"/>
        </g>

        <g class="mood mood-happy">
          <path d="M90 139Q102 123 114 139" fill="none" stroke="#2b2140" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M146 139Q158 123 170 139" fill="none" stroke="#2b2140" stroke-width="6.5" stroke-linecap="round"/>
        </g>

        <ellipse cx="130" cy="148" rx="7.5" ry="5" fill="#2b2140" opacity=".88"/>

        <path class="mouth mouth-smile" d="M114 166Q130 182 146 166" fill="none" stroke="#2b2140" stroke-width="6" stroke-linecap="round"/>
        <ellipse class="mouth mouth-o" cx="130" cy="172" rx="8" ry="9.5" fill="#2b2140"/>
        <g class="mouth mouth-big">
          <path d="M110 162Q130 194 150 162Z" fill="#2b2140"/>
          <ellipse cx="130" cy="177" rx="9" ry="4.5" fill="#ff7a8a"/>
        </g>
        <path class="mouth mouth-gentle" d="M118 169Q130 175 142 169" fill="none" stroke="#2b2140" stroke-width="6" stroke-linecap="round"/>

        <g class="headphone-cup">
          <rect x="36" y="106" width="32" height="64" rx="16" fill="#2b2140"/>
          <rect x="39" y="109" width="26" height="58" rx="13" fill="#ff6b6b"/>
          <rect x="46" y="119" width="12" height="38" rx="6" fill="#ffd166"/>
        </g>
        <g class="headphone-cup">
          <rect x="192" y="106" width="32" height="64" rx="16" fill="#2b2140"/>
          <rect x="195" y="109" width="26" height="58" rx="13" fill="#ff6b6b"/>
          <rect x="202" y="119" width="12" height="38" rx="6" fill="#ffd166"/>
        </g>
      </svg>
    `;
  }


  function friendSVG(id) {
    switch (id) {
      case 'bunny':
        return `
          <svg class="friend-svg" viewBox="0 0 120 126" aria-hidden="true">
            <ellipse cx="41" cy="32" rx="12.5" ry="26" transform="rotate(-8 41 32)" fill="#fff8ea" stroke="#2b2140" stroke-width="4"/>
            <ellipse cx="41" cy="34" rx="5.5" ry="16" transform="rotate(-8 41 34)" fill="#ffb3c1"/>
            <ellipse cx="79" cy="32" rx="12.5" ry="26" transform="rotate(8 79 32)" fill="#fff8ea" stroke="#2b2140" stroke-width="4"/>
            <ellipse cx="79" cy="34" rx="5.5" ry="16" transform="rotate(8 79 34)" fill="#ffb3c1"/>
            <ellipse cx="60" cy="78" rx="42" ry="38" fill="#fff8ea" stroke="#2b2140" stroke-width="4"/>
            <circle cx="31" cy="88" r="6.5" fill="#ffb3c1" opacity=".7"/>
            <circle cx="89" cy="88" r="6.5" fill="#ffb3c1" opacity=".7"/>
            <circle cx="45" cy="74" r="5.2" fill="#2b2140"/>
            <circle cx="47.2" cy="72" r="1.8" fill="#fff"/>
            <circle cx="75" cy="74" r="5.2" fill="#2b2140"/>
            <circle cx="77.2" cy="72" r="1.8" fill="#fff"/>
            <ellipse cx="60" cy="84" rx="5" ry="3.6" fill="#ff8fa3"/>
            <path d="M60 88v3M60 91q-5 6-10 1M60 91q5 6 10 1" fill="none" stroke="#2b2140" stroke-width="3" stroke-linecap="round"/>
          </svg>`;
      case 'bear':
        return `
          <svg class="friend-svg" viewBox="0 0 120 126" aria-hidden="true">
            <circle cx="25" cy="42" r="16" fill="#b9794f" stroke="#2b2140" stroke-width="4"/>
            <circle cx="25" cy="43" r="8" fill="#e8b58a"/>
            <circle cx="95" cy="42" r="16" fill="#b9794f" stroke="#2b2140" stroke-width="4"/>
            <circle cx="95" cy="43" r="8" fill="#e8b58a"/>
            <circle cx="60" cy="77" r="41" fill="#c98a5e" stroke="#2b2140" stroke-width="4"/>
            <circle cx="42" cy="83" r="6.5" fill="#ff9aa2" opacity=".55"/>
            <circle cx="78" cy="83" r="6.5" fill="#ff9aa2" opacity=".55"/>
            <circle cx="45" cy="70" r="5" fill="#2b2140"/>
            <circle cx="47" cy="68.3" r="1.7" fill="#fff"/>
            <circle cx="75" cy="70" r="5" fill="#2b2140"/>
            <circle cx="77" cy="68.3" r="1.7" fill="#fff"/>
            <ellipse cx="60" cy="87" rx="21" ry="16" fill="#f6dcc2"/>
            <ellipse cx="60" cy="81" rx="6.5" ry="4.8" fill="#2b2140"/>
            <path d="M60 86v3M60 89q-5.5 5-10 0.5M60 89q5.5 5 10 0.5" fill="none" stroke="#2b2140" stroke-width="3" stroke-linecap="round"/>
          </svg>`;
      case 'cat':
        return `
          <svg class="friend-svg" viewBox="0 0 120 126" aria-hidden="true">
            <path d="M22 57 L27 18 Q28 13 33 16 L54 37 Z" fill="#ffb45e" stroke="#2b2140" stroke-width="4" stroke-linejoin="round"/>
            <path d="M31 47 L33.5 27 L46 38 Z" fill="#ffd6a8"/>
            <path d="M98 57 L93 18 Q92 13 87 16 L66 37 Z" fill="#ffb45e" stroke="#2b2140" stroke-width="4" stroke-linejoin="round"/>
            <path d="M89 47 L86.5 27 L74 38 Z" fill="#ffd6a8"/>
            <ellipse cx="60" cy="79" rx="42" ry="36" fill="#ffb45e" stroke="#2b2140" stroke-width="4"/>
            <path d="M51 50 l4 9M60 48 v10M69 50 l-4 9" fill="none" stroke="#d97b2f" stroke-width="3.2" stroke-linecap="round"/>
            <circle cx="31" cy="87" r="6.5" fill="#ff9aa2" opacity=".55"/>
            <circle cx="89" cy="87" r="6.5" fill="#ff9aa2" opacity=".55"/>
            <circle cx="45" cy="73" r="5.2" fill="#2b2140"/>
            <circle cx="47.2" cy="71" r="1.8" fill="#fff"/>
            <circle cx="75" cy="73" r="5.2" fill="#2b2140"/>
            <circle cx="77.2" cy="71" r="1.8" fill="#fff"/>
            <path d="M55.5 83 Q60 80 64.5 83 L60 88 Z" fill="#ff8fa3" stroke="#2b2140" stroke-width="2.5" stroke-linejoin="round"/>
            <path d="M60 88v3M60 91q-5 5.5-9.5 1M60 91q5 5.5 9.5 1" fill="none" stroke="#2b2140" stroke-width="3" stroke-linecap="round"/>
            <path d="M25 82 L11 78M25 89 L12 92M95 82 L109 78M95 89 L108 92" fill="none" stroke="#2b2140" stroke-width="2.6" stroke-linecap="round"/>
          </svg>`;
      case 'frog':
        return `
          <svg class="friend-svg" viewBox="0 0 120 126" aria-hidden="true">
            <circle cx="35" cy="43" r="18" fill="#7ed957" stroke="#2b2140" stroke-width="4"/>
            <circle cx="85" cy="43" r="18" fill="#7ed957" stroke="#2b2140" stroke-width="4"/>
            <ellipse cx="60" cy="79" rx="44" ry="34" fill="#7ed957" stroke="#2b2140" stroke-width="4"/>
            <circle cx="35" cy="43" r="10" fill="#fff" stroke="#2b2140" stroke-width="3.2"/>
            <circle cx="85" cy="43" r="10" fill="#fff" stroke="#2b2140" stroke-width="3.2"/>
            <circle cx="37" cy="44" r="4.6" fill="#2b2140"/>
            <circle cx="38.8" cy="42.2" r="1.6" fill="#fff"/>
            <circle cx="87" cy="44" r="4.6" fill="#2b2140"/>
            <circle cx="88.8" cy="42.2" r="1.6" fill="#fff"/>
            <circle cx="26" cy="88" r="7" fill="#ff9aa2" opacity=".55"/>
            <circle cx="94" cy="88" r="7" fill="#ff9aa2" opacity=".55"/>
            <circle cx="51" cy="72" r="2.2" fill="#2b2140"/>
            <circle cx="69" cy="72" r="2.2" fill="#2b2140"/>
            <path d="M33 83 Q60 106 87 83" fill="none" stroke="#2b2140" stroke-width="4" stroke-linecap="round"/>
          </svg>`;
      case 'penguin':
      default:
        return `
          <svg class="friend-svg" viewBox="0 0 120 126" aria-hidden="true">
            <circle cx="60" cy="73" r="41" fill="#3d5a80" stroke="#2b2140" stroke-width="4"/>
            <ellipse cx="60" cy="80" rx="29" ry="33" fill="#fff8ea"/>
            <circle cx="29" cy="92" r="6.5" fill="#ff9aa2" opacity=".5"/>
            <circle cx="91" cy="92" r="6.5" fill="#ff9aa2" opacity=".5"/>
            <circle cx="47" cy="68" r="5" fill="#2b2140"/>
            <circle cx="49" cy="66.2" r="1.7" fill="#fff"/>
            <circle cx="73" cy="68" r="5" fill="#2b2140"/>
            <circle cx="75" cy="66.2" r="1.7" fill="#fff"/>
            <path d="M51 79 Q60 73 69 79 Q60 92 51 79 Z" fill="#ffb703" stroke="#2b2140" stroke-width="3.5" stroke-linejoin="round"/>
          </svg>`;
    }
  }

  function itemSVG(type) {
    if (type === 'hat') {
      return `
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <path d="M50 17 L83 83 Q50 96 17 83 Z" fill="#ff6b6b" stroke="#2b2140" stroke-width="5" stroke-linejoin="round"/>
          <path d="M39 48 Q50 54 61 46" fill="none" stroke="#ffd166" stroke-width="6" stroke-linecap="round"/>
          <path d="M30 68 Q50 76 70 66" fill="none" stroke="#ffd166" stroke-width="6" stroke-linecap="round"/>
          <circle cx="50" cy="16" r="11" fill="#66c2ff" stroke="#2b2140" stroke-width="4.5"/>
        </svg>`;
    }
    if (type === 'laddoo') {
      return `
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <path d="M20 58 L30 92 Q50 98 70 92 L80 58 Z" fill="#fff8ea" stroke="#2b2140" stroke-width="5" stroke-linejoin="round"/>
          <path d="M29 68l-4 20M41 68l-2 24M59 68l2 24M71 68l4 20" fill="none" stroke="#e5d8c0" stroke-width="3" stroke-linecap="round"/>
          <circle cx="50" cy="45" r="31" fill="#e88a04" stroke="#2b2140" stroke-width="5"/>
          <circle cx="50" cy="45" r="24" fill="#ffb02e" opacity=".55"/>
          <g fill="none" stroke="#b85f00" stroke-width="3.2" stroke-linecap="round">
            <path d="M31 43l5 3M41 32l3 5M58 31l-2 5M71 41l-5 3M72 56l-6 1M62 68l-3-5M43 70l1-5M31 58l5 1"/>
          </g>
          <g fill="#ffe3a8"><circle cx="42" cy="45" r="2"/><circle cx="58" cy="50" r="2"/><circle cx="49" cy="60" r="1.8"/><circle cx="63" cy="39" r="1.8"/></g>
          <path d="M33 39c5-8 14-12 23-10" fill="none" stroke="#fff3d6" stroke-width="5" stroke-linecap="round" opacity=".8"/>
          <circle cx="53" cy="18" r="6" fill="#3ddc97" stroke="#2b2140" stroke-width="3"/>
          <circle cx="65" cy="22" r="4.5" fill="#fff8ea" stroke="#2b2140" stroke-width="2.5"/>
        </svg>`;
    }
    return `
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path d="M30 42c0-11 9-17 20-17s20 6 20 17c0 5-4 8-8 10H38c-4-2-8-5-8-10Z" fill="#ffd166" stroke="#2b2140" stroke-width="5" stroke-linejoin="round"/>
        <path d="M22 51c4-6 12-8 28-8s24 2 28 8c6 10 8 24 2 33-6 8-54 8-60 0-6-9-4-23 2-33Z" fill="#b79cff" stroke="#2b2140" stroke-width="5" stroke-linejoin="round"/>
        <path d="M34 42c10 5 22 5 32 0" fill="none" stroke="#2b2140" stroke-width="5" stroke-linecap="round"/>
        <circle cx="36" cy="67" r="4" fill="#ff9ac1" stroke="#2b2140" stroke-width="2.5"/>
        <circle cx="64" cy="67" r="4" fill="#66c2ff" stroke="#2b2140" stroke-width="2.5"/>
        <path d="M50 55l3.6 7.2 8 .9-5.8 5.5 1.4 7.9L50 72.8 42.8 76.5l1.4-7.9-5.8-5.5 8-.9Z" fill="#ffd166" stroke="#2b2140" stroke-width="2.6" stroke-linejoin="round"/>
      </svg>`;
  }

  function mumSVG() {
    return `
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M10 80c4-17 16-24 30-24s26 7 30 24" fill="#ff6b6b" stroke="#2b2140" stroke-width="3.5"/>
        <circle cx="40" cy="13" r="9" fill="#5b3a29" stroke="#2b2140" stroke-width="3.5"/>
        <circle cx="40" cy="41" r="19" fill="#ffd2ad" stroke="#2b2140" stroke-width="3.5"/>
        <path d="M21 40c0-14 9-22 19-22s19 8 19 22c-5-6-11-8-19-8s-14 2-19 8Z" fill="#5b3a29" stroke="#2b2140" stroke-width="3.5" stroke-linejoin="round"/>
        <circle cx="33" cy="43" r="2.8" fill="#2b2140"/>
        <circle cx="47" cy="43" r="2.8" fill="#2b2140"/>
        <path d="M34 51q6 6 12 0" fill="none" stroke="#2b2140" stroke-width="3" stroke-linecap="round"/>
        <circle cx="27" cy="49" r="4" fill="#ff9aa2" opacity=".65"/>
        <circle cx="53" cy="49" r="4" fill="#ff9aa2" opacity=".65"/>
      </svg>`;
  }


  function childFigureSVG() {
    return `
      <svg class="am-kid" viewBox="0 0 120 150" aria-hidden="true">
        <ellipse cx="60" cy="141" rx="34" ry="7" fill="rgba(43,33,64,.16)"/>
        <g class="am-kid-legs">
          <g class="am-kid-leg am-kid-leg--l">
            <rect x="43" y="100" width="13" height="30" rx="6.5" fill="#3d7ea6" stroke="#2b2140" stroke-width="4"/>
            <ellipse cx="48" cy="133" rx="10" ry="6" fill="#ffd166" stroke="#2b2140" stroke-width="4"/>
          </g>
          <g class="am-kid-leg am-kid-leg--r">
            <rect x="64" y="100" width="13" height="30" rx="6.5" fill="#3d7ea6" stroke="#2b2140" stroke-width="4"/>
            <ellipse cx="72" cy="133" rx="10" ry="6" fill="#ffd166" stroke="#2b2140" stroke-width="4"/>
          </g>
        </g>
        <g class="am-kid-body">
          <path d="M36 70 Q60 60 84 70 L90 108 Q60 118 30 108 Z" fill="#ffd166" stroke="#2b2140" stroke-width="4.5" stroke-linejoin="round"/>
          <path d="M38 92 Q60 100 82 92" fill="none" stroke="#ff8a3d" stroke-width="4" stroke-linecap="round"/>
          <path d="M54 68 L60 80 L66 68" fill="none" stroke="#ff6b6b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          <g class="am-kid-arm am-kid-arm--l">
            <path d="M38 76 Q22 88 32 104" fill="none" stroke="#2b2140" stroke-width="13" stroke-linecap="round"/>
            <path d="M38 76 Q22 88 32 104" fill="none" stroke="#f2b98a" stroke-width="7" stroke-linecap="round"/>
          </g>
          <g class="am-kid-arm am-kid-arm--r">
            <path d="M82 76 Q98 88 88 104" fill="none" stroke="#2b2140" stroke-width="13" stroke-linecap="round"/>
            <path d="M82 76 Q98 88 88 104" fill="none" stroke="#f2b98a" stroke-width="7" stroke-linecap="round"/>
          </g>
          <g class="am-kid-basket">
            <path d="M44 106 L76 106 L72 126 Q60 130 48 126 Z" fill="#ffb45e" stroke="#2b2140" stroke-width="4" stroke-linejoin="round"/>
            <path d="M50 106 Q60 96 70 106" fill="none" stroke="#2b2140" stroke-width="4" stroke-linecap="round"/>
            <path d="M48 114 H72" stroke="#ffd166" stroke-width="3.5" stroke-linecap="round"/>
          </g>
          <g class="am-kid-head">
            <circle cx="28" cy="34" r="13" fill="#2b2140"/>
            <circle cx="92" cy="34" r="13" fill="#2b2140"/>
            <circle cx="34" cy="28" r="4" fill="#ff6b6b"/>
            <circle cx="60" cy="38" r="26" fill="#2b2140"/>
            <circle cx="60" cy="45" r="23" fill="#f2b98a" stroke="#2b2140" stroke-width="4.5"/>
            <path d="M38 37 Q58 15 84 33 Q72 29 60 29 Q48 29 38 37Z" fill="#2b2140"/>
            <g class="am-kid-eyes">
              <circle cx="51" cy="46" r="3.6" fill="#2b2140"/>
              <circle cx="52.4" cy="44.6" r="1.3" fill="#fff"/>
              <circle cx="69" cy="46" r="3.6" fill="#2b2140"/>
              <circle cx="70.4" cy="44.6" r="1.3" fill="#fff"/>
            </g>
            <circle cx="41" cy="54" r="4.2" fill="#ff8fa3" opacity=".6"/>
            <circle cx="79" cy="54" r="4.2" fill="#ff8fa3" opacity=".6"/>
            <path d="M53 56 Q60 62 67 56" fill="none" stroke="#2b2140" stroke-width="3.4" stroke-linecap="round"/>
          </g>
        </g>
      </svg>`;
  }

  function ammiFigureSVG() {
    return `
      <svg class="am-ammi-svg" viewBox="0 0 220 230" aria-hidden="true">
        <path d="M42 206 C30 172 54 148 90 146 H132 C170 148 192 174 180 206 Z" fill="#ff8a5c" stroke="#2b2140" stroke-width="5" stroke-linejoin="round"/>
        <path d="M74 150 C62 170 74 190 94 200 L114 166 Z" fill="#3ddc97" stroke="#2b2140" stroke-width="4.5" stroke-linejoin="round"/>
        <path d="M78 148 C74 122 88 104 110 104 C132 104 146 122 142 148 Z" fill="#ff8a5c" stroke="#2b2140" stroke-width="5"/>
        <path d="M84 120 Q60 138 66 170" fill="none" stroke="#2b2140" stroke-width="17" stroke-linecap="round"/>
        <path d="M84 120 Q60 138 66 170" fill="none" stroke="#c98a5e" stroke-width="10" stroke-linecap="round"/>
        <circle cx="66" cy="174" r="9" fill="#c98a5e" stroke="#2b2140" stroke-width="4"/>
        <g class="am-ammi-arm">
          <path d="M138 122 Q168 106 170 72" fill="none" stroke="#2b2140" stroke-width="17" stroke-linecap="round"/>
          <path d="M138 122 Q168 106 170 72" fill="none" stroke="#c98a5e" stroke-width="10" stroke-linecap="round"/>
          <path d="M156 88 l14 -6" stroke="#ffd166" stroke-width="4" stroke-linecap="round"/>
          <circle cx="170" cy="66" r="9.5" fill="#c98a5e" stroke="#2b2140" stroke-width="4"/>
        </g>
        <rect x="100" y="92" width="20" height="18" rx="8" fill="#c98a5e" stroke="#2b2140" stroke-width="4"/>
        <g class="am-ammi-head">
          <circle cx="110" cy="38" r="18" fill="#2b2140"/>
          <ellipse cx="110" cy="74" rx="40" ry="38" fill="#2b2140"/>
          <ellipse cx="110" cy="82" rx="33" ry="31" fill="#c98a5e" stroke="#2b2140" stroke-width="4.5"/>
          <path d="M78 68 Q94 44 110 48 Q126 44 142 68 Q128 58 110 60 Q92 58 78 68Z" fill="#2b2140"/>
          <circle cx="110" cy="62" r="4" fill="#e63946"/>
          <g class="am-ammi-eyes">
            <circle cx="95" cy="80" r="3.8" fill="#2b2140"/>
            <circle cx="96.5" cy="78.5" r="1.3" fill="#fff"/>
            <circle cx="125" cy="80" r="3.8" fill="#2b2140"/>
            <circle cx="126.5" cy="78.5" r="1.3" fill="#fff"/>
          </g>
          <path d="M110 82 q4 4 0 7" fill="none" stroke="#2b2140" stroke-width="3" stroke-linecap="round"/>
          <path d="M100 97 Q110 105 120 97" fill="none" stroke="#2b2140" stroke-width="3.6" stroke-linecap="round"/>
          <circle cx="85" cy="93" r="6" fill="#ff8fa3" opacity=".55"/>
          <circle cx="135" cy="93" r="6" fill="#ff8fa3" opacity=".55"/>
          <circle cx="76" cy="95" r="4.5" fill="#ffd166" stroke="#2b2140" stroke-width="2.5"/>
          <circle cx="144" cy="95" r="4.5" fill="#ffd166" stroke="#2b2140" stroke-width="2.5"/>
        </g>
      </svg>`;
  }

  function stickerSVG(kind) {
    switch (kind) {
      case 'sun':
        return `
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <g fill="none" stroke="#f4a300" stroke-width="5" stroke-linecap="round">
              <path d="M50 6v10M50 84v10M6 50h10M84 50h10M19 19l7 7M74 74l7 7M81 19l-7 7M26 74l-7 7"/>
            </g>
            <circle cx="50" cy="50" r="27" fill="#ffd166" stroke="#2b2140" stroke-width="5"/>
            <circle cx="34" cy="56" r="4.5" fill="#ff9aa2" opacity=".65"/>
            <circle cx="66" cy="56" r="4.5" fill="#ff9aa2" opacity=".65"/>
            <circle cx="41" cy="47" r="3.2" fill="#2b2140"/>
            <circle cx="59" cy="47" r="3.2" fill="#2b2140"/>
            <path d="M41 57q9 9 18 0" fill="none" stroke="#2b2140" stroke-width="3.5" stroke-linecap="round"/>
          </svg>`;
      case 'wish':
        return `
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d="M50 8l11.8 24 26.2 3.8-19 18.5 4.5 26.2L50 68l-23.5 12.5L31 54.3 12 35.8 38.2 32Z" fill="#ffd166" stroke="#2b2140" stroke-width="5" stroke-linejoin="round"/>
            <circle cx="41" cy="47" r="3.2" fill="#2b2140"/>
            <circle cx="59" cy="47" r="3.2" fill="#2b2140"/>
            <path d="M41 56q9 7 18 0" fill="none" stroke="#2b2140" stroke-width="3.5" stroke-linecap="round"/>
            <path d="M82 10c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10Z" fill="#ff9ac1" stroke="#2b2140" stroke-width="3" stroke-linejoin="round"/>
          </svg>`;
      case 'sparkle':
        return `
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d="M50 7c3 24 14 36 38 44-24 8-35 20-38 44-3-24-14-36-38-44 24-8 35-20 38-44Z" fill="#ffd166" stroke="#2b2140" stroke-width="5" stroke-linejoin="round"/>
            <path d="M79 10c1 7 4 10 11 11-7 1-10 4-11 11-1-7-4-10-11-11 7-1 10-4 11-11Z" fill="#ff9ac1" stroke="#2b2140" stroke-width="3.2" stroke-linejoin="round"/>
            <circle cx="21" cy="80" r="5" fill="#66c2ff" stroke="#2b2140" stroke-width="3"/>
          </svg>`;
      case 'rainbow':
        return `
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d="M14 74a36 36 0 0 1 72 0" fill="none" stroke="#ff6b6b" stroke-width="9" stroke-linecap="round"/>
            <path d="M24 74a26 26 0 0 1 52 0" fill="none" stroke="#ffd166" stroke-width="9" stroke-linecap="round"/>
            <path d="M34 74a16 16 0 0 1 32 0" fill="none" stroke="#66c2ff" stroke-width="9" stroke-linecap="round"/>
            <g fill="#fffdf8" stroke="#2b2140" stroke-width="4" stroke-linejoin="round">
              <path d="M10 81c-4-8 2-15 9-13 2-7 13-8 16 0 7-2 12 5 8 13Z"/>
              <path d="M57 81c-4-8 2-15 9-13 2-7 13-8 16 0 7-2 12 5 8 13Z"/>
            </g>
          </svg>`;
      case 'balloon':
        return `
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d="M50 86q-8 6 0 11" fill="none" stroke="#2b2140" stroke-width="4" stroke-linecap="round"/>
            <ellipse cx="50" cy="43" rx="27" ry="32" fill="#ff6b6b" stroke="#2b2140" stroke-width="5"/>
            <path d="M50 73l7 7-7 7-7-7Z" fill="#ff6b6b" stroke="#2b2140" stroke-width="4" stroke-linejoin="round"/>
            <path d="M34 35q3-9 12-12" fill="none" stroke="#fff8ea" stroke-width="5" stroke-linecap="round" opacity=".75"/>
            <circle cx="41" cy="45" r="3" fill="#2b2140"/>
            <circle cx="59" cy="45" r="3" fill="#2b2140"/>
            <path d="M43 54q7 6 14 0" fill="none" stroke="#2b2140" stroke-width="3.2" stroke-linecap="round"/>
          </svg>`;
      case 'drum':
        return `
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d="M16 38v30c0 12 15 22 34 22s34-10 34-22V38" fill="#ff6b6b" stroke="#2b2140" stroke-width="5" stroke-linejoin="round"/>
            <ellipse cx="50" cy="38" rx="34" ry="14" fill="#fff8ea" stroke="#2b2140" stroke-width="5"/>
            <ellipse cx="50" cy="38" rx="24" ry="8.5" fill="#ffe6ad" stroke="#2b2140" stroke-width="3"/>
            <path d="M24 66l9 8 8-8 9 8 8-8 9 8 8-8 9 8" fill="none" stroke="#ffd166" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>`;
      case 'rocket':
        return `
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d="M34 58c-10 4-14 14-14 26 8-3 14-6 18-12M66 58c10 4 14 14 14 26-8-3-14-6-18-12" fill="#ff6b6b" stroke="#2b2140" stroke-width="4" stroke-linejoin="round"/>
            <path d="M42 72c1 10 4 17 8 23 4-6 7-13 8-23Z" fill="#ffd166" stroke="#2b2140" stroke-width="4" stroke-linejoin="round"/>
            <path d="M50 8c16 12 22 36 16 62H34C28 44 34 20 50 8Z" fill="#fff8ea" stroke="#2b2140" stroke-width="5" stroke-linejoin="round"/>
            <path d="M50 8c7 5 12 12 15 20H35c3-8 8-15 15-20Z" fill="#ff6b6b" stroke="#2b2140" stroke-width="4" stroke-linejoin="round"/>
            <circle cx="50" cy="45" r="10" fill="#66c2ff" stroke="#2b2140" stroke-width="4"/>
            <path d="M45 41q3-4 8-3" fill="none" stroke="#fff8ea" stroke-width="3" stroke-linecap="round" opacity=".8"/>
          </svg>`;
      case 'crown':
        return `
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d="M20 68 14 34l20 16 16-26 16 26 20-16-6 34Z" fill="#ffd166" stroke="#2b2140" stroke-width="5" stroke-linejoin="round"/>
            <rect x="19" y="66" width="62" height="16" rx="6" fill="#ffb703" stroke="#2b2140" stroke-width="5"/>
            <circle cx="32" cy="74" r="4" fill="#ff6b6b"/>
            <circle cx="50" cy="74" r="4" fill="#66c2ff"/>
            <circle cx="68" cy="74" r="4" fill="#b79cff"/>
            <circle cx="14" cy="34" r="4.5" fill="#ff6b6b" stroke="#2b2140" stroke-width="3"/>
            <circle cx="50" cy="24" r="4.5" fill="#66c2ff" stroke="#2b2140" stroke-width="3"/>
            <circle cx="86" cy="34" r="4.5" fill="#ff6b6b" stroke="#2b2140" stroke-width="3"/>
          </svg>`;
      case 'butterfly':
        return `
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <ellipse cx="34" cy="38" rx="19" ry="23" transform="rotate(-18 34 38)" fill="#ffb3c9" stroke="#2b2140" stroke-width="5"/>
            <ellipse cx="34" cy="67" rx="15" ry="18" transform="rotate(14 34 67)" fill="#ff9ac1" stroke="#2b2140" stroke-width="5"/>
            <ellipse cx="66" cy="38" rx="19" ry="23" transform="rotate(18 66 38)" fill="#ffb3c9" stroke="#2b2140" stroke-width="5"/>
            <ellipse cx="66" cy="67" rx="15" ry="18" transform="rotate(-14 66 67)" fill="#ff9ac1" stroke="#2b2140" stroke-width="5"/>
            <circle cx="30" cy="36" r="5" fill="#ffd166"/>
            <circle cx="70" cy="36" r="5" fill="#ffd166"/>
            <circle cx="32" cy="66" r="3.5" fill="#fff8ea"/>
            <circle cx="68" cy="66" r="3.5" fill="#fff8ea"/>
            <path d="M46 32q-8-10-15-10M54 32q8-10 15-10" fill="none" stroke="#2b2140" stroke-width="4" stroke-linecap="round"/>
            <circle cx="31" cy="22" r="3" fill="#2b2140"/>
            <circle cx="69" cy="22" r="3" fill="#2b2140"/>
            <ellipse cx="50" cy="54" rx="5.5" ry="24" fill="#2b2140"/>
          </svg>`;
      default:
        return '';
    }
  }

  function stickerArt(kind) {
    if (kind === 'hat' || kind === 'laddoo' || kind === 'gift') return itemSVG(kind);
    if (kind === 'chinnu') return mascotSVG();
    return stickerSVG(kind);
  }

  function objectSVG(type) {
    if (type === 'seed') {
      return `
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <ellipse cx="50" cy="52" rx="28" ry="36" transform="rotate(18 50 52)" fill="#9a5b2e" stroke="#2b2140" stroke-width="5"/>
          <path d="M36 36q10-9 21-4" fill="none" stroke="#e3b07a" stroke-width="6" stroke-linecap="round" opacity=".85"/>
          <ellipse cx="44" cy="67" rx="6" ry="10" transform="rotate(18 44 67)" fill="#7a441f" opacity=".45"/>
          <path d="M62 72q6 5 9 12" fill="none" stroke="#7a441f" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>
        </svg>`;
    }
    if (type === 'pebble') {
      return `
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <path d="M17 58C14 38 32 21 52 23c20 2 34 17 31 36-3 17-20 25-38 23-15-2-25-10-28-24Z" fill="#9aa7b5" stroke="#2b2140" stroke-width="5" stroke-linejoin="round"/>
          <path d="M34 40c6-8 16-11 25-8" fill="none" stroke="#e6edf3" stroke-width="6" stroke-linecap="round" opacity=".85"/>
          <ellipse cx="62" cy="68" rx="11" ry="5.5" transform="rotate(10 62 68)" fill="#7b8896" opacity=".5"/>
        </svg>`;
    }
    if (type === 'shell') {
      return `
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <ellipse cx="50" cy="52" rx="28" ry="37" fill="#fff0d4" stroke="#2b2140" stroke-width="5"/>
          <ellipse cx="50" cy="52" rx="18" ry="29" fill="#ffe0b5" opacity=".65"/>
          <path d="M50 22c-6 12 6 18 0 30s6 18 0 30" fill="none" stroke="#2b2140" stroke-width="4" stroke-linecap="round"/>
          <path d="M37 38h9M63 38h-9M35 51h11M65 51h-11M38 64h8M62 64h-8M43 76h5M57 76h-5" fill="none" stroke="#2b2140" stroke-width="3" stroke-linecap="round"/>
        </svg>`;
    }
    if (type === 'bead') {
      return `
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="52" r="33" fill="#ff8a5c" stroke="#2b2140" stroke-width="5"/>
          <path d="M28 40q7-11 19-13" fill="none" stroke="#fff8ea" stroke-width="6" stroke-linecap="round" opacity=".75"/>
          <circle cx="50" cy="52" r="11" fill="#ffd9a8" stroke="#2b2140" stroke-width="4"/>
          <circle cx="65" cy="67" r="6" fill="#e0622e" opacity=".55"/>
        </svg>`;
    }
    if (type === 'mango') {
      return `
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <path d="M54 29 C39 21 20 31 17 52 C14 73 29 89 50 89 C70 89 84 73 83 53 C82 37 72 28 54 29Z" fill="#ffd23f" stroke="#2b2140" stroke-width="5" stroke-linejoin="round"/>
          <ellipse cx="65" cy="59" rx="10" ry="17" transform="rotate(-28 65 59)" fill="#ff7a3d" opacity=".62"/>
          <path d="M55 29c0-10 5-16 13-18" fill="none" stroke="#2b2140" stroke-width="5" stroke-linecap="round"/>
          <path d="M56 22c5-10 17-12 26-8-4 10-15 15-26 8Z" fill="#3ddc97" stroke="#2b2140" stroke-width="4" stroke-linejoin="round"/>
          <path d="M56 25l14 6" fill="none" stroke="#2b2140" stroke-width="2.6" stroke-linecap="round" opacity=".6"/>
          <path d="M29 51c2-8 8-14 16-16" fill="none" stroke="#fff8ea" stroke-width="5" stroke-linecap="round" opacity=".8"/>
        </svg>`;
    }
    if (type === 'marble') {
      return `
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="52" r="34" fill="#4cc9f0" stroke="#2b2140" stroke-width="5"/>
          <path d="M24 62c10-17 25-27 52-27" fill="none" stroke="#fff8ea" stroke-width="8" stroke-linecap="round" opacity=".9"/>
          <path d="M28 76c14-8 28-22 36-44" fill="none" stroke="#ffd166" stroke-width="7" stroke-linecap="round" opacity=".9"/>
          <path d="M45 86c8-12 18-18 27-20" fill="none" stroke="#ff8a3d" stroke-width="6" stroke-linecap="round" opacity=".85"/>
          <path d="M31 38c5-8 12-13 20-15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>
        </svg>`;
    }
    if (type === 'laddoo') return itemSVG('laddoo');
    if (type === 'diya') {
      return `
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <path d="M50 14c10 11 11 22 3 31-1 1-2 1-3 2-1-1-2-1-3-2-8-9-7-20 3-31Z" fill="#ffd166" stroke="#2b2140" stroke-width="4.5" stroke-linejoin="round"/>
          <path d="M50 28c5 6 5 12 1 16h-2c-4-4-4-10 1-16Z" fill="#ff8a3d"/>
          <path d="M50 47v13" fill="none" stroke="#2b2140" stroke-width="4" stroke-linecap="round"/>
          <path d="M14 61h72c0 17-15 27-36 27S14 78 14 61Z" fill="#d9773f" stroke="#2b2140" stroke-width="5" stroke-linejoin="round"/>
          <ellipse cx="50" cy="61" rx="36" ry="8" fill="#f29b52" stroke="#2b2140" stroke-width="4.5"/>
          <path d="M26 73c10 5 38 5 48 0" fill="none" stroke="#ffd166" stroke-width="4" stroke-linecap="round" opacity=".85"/>
        </svg>`;
    }
    return itemSVG('laddoo');
  }


  function bazaarItemSVG(type) {
    if (type === 'chocolate') {
      return `
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <path d="M10 32l14 6v24l-14 6Z" fill="#ff6b6b" stroke="#2b2140" stroke-width="4.5" stroke-linejoin="round"/>
          <path d="M90 32l-14 6v24l14 6Z" fill="#ff6b6b" stroke="#2b2140" stroke-width="4.5" stroke-linejoin="round"/>
          <rect x="20" y="24" width="60" height="52" rx="9" fill="#8b4a2b" stroke="#2b2140" stroke-width="5"/>
          <path d="M35 42h30M35 56h30M50 32v38" fill="none" stroke="#5e2f18" stroke-width="4" stroke-linecap="round"/>
          <path d="M28 34q5-4 11-3" fill="none" stroke="#d99c6b" stroke-width="4" stroke-linecap="round" opacity=".75"/>
        </svg>`;
    }
    if (type === 'toy') {
      return `
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <path d="M15 62c0-8 6-13 14-14l8-13c2-4 6-6 11-6h18c6 0 11 4 15 11l7 9c7 1 10 5 10 12v6c0 4-3 6-7 6H22c-4 0-7-3-7-6Z" fill="#ff6b6b" stroke="#2b2140" stroke-width="5" stroke-linejoin="round"/>
          <path d="M43 38h16c4 0 7 2 10 7l3 4H38Z" fill="#bfe6ff" stroke="#2b2140" stroke-width="4" stroke-linejoin="round"/>
          <circle cx="32" cy="76" r="11" fill="#2b2140"/>
          <circle cx="32" cy="76" r="5" fill="#ffd166"/>
          <circle cx="72" cy="76" r="11" fill="#2b2140"/>
          <circle cx="72" cy="76" r="5" fill="#ffd166"/>
          <circle cx="80" cy="56" r="4" fill="#ffd166" stroke="#2b2140" stroke-width="2.5"/>
        </svg>`;
    }
    if (type === 'book') {
      return `
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <rect x="22" y="18" width="58" height="68" rx="8" fill="#5db7ff" stroke="#2b2140" stroke-width="5"/>
          <rect x="22" y="18" width="14" height="68" rx="6" fill="#2b2140"/>
          <rect x="42" y="29" width="29" height="15" rx="4" fill="#fff8ea" stroke="#2b2140" stroke-width="3.5"/>
          <path d="M44 55h25M44 65h19" fill="none" stroke="#fff8ea" stroke-width="5" stroke-linecap="round"/>
          <path d="M68 18v24l-5.5-5.5L57 42V18Z" fill="#ff6b6b" stroke="#2b2140" stroke-width="3" stroke-linejoin="round"/>
        </svg>`;
    }
    return `
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <g transform="rotate(-35 50 50)">
          <rect x="34" y="18" width="24" height="14" rx="5" fill="#ff9ac1" stroke="#2b2140" stroke-width="5"/>
          <rect x="34" y="28" width="24" height="8" fill="#bfe6ff" stroke="#2b2140" stroke-width="4"/>
          <rect x="34" y="35" width="24" height="38" fill="#ffd166" stroke="#2b2140" stroke-width="5"/>
          <path d="M46 40v28" fill="none" stroke="#e8a800" stroke-width="3" stroke-linecap="round" opacity=".8"/>
          <path d="M34 72h24L50 92Z" fill="#f6dcc2" stroke="#2b2140" stroke-width="5" stroke-linejoin="round"/>
          <path d="M43 85h14L50 95Z" fill="#2b2140"/>
        </g>
      </svg>`;
  }

  /* ────────────────────────────────────────────────────────────
     Sound engine: Web Audio for beats + effects, WAV clips for voice
     (falls back to the browser's speech synthesiser if needed)
     ──────────────────────────────────────────────────────────── */

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.sfxBus = null;
      this.voiceBus = null;
      this.buffers = new Map();
      this.loadPromise = null;
      this.sources = new Set();
      this.voices = new Set();
      this.fallbackTimers = new Set();
      this.noiseBuffer = null;
      this.voiceLog = [];
      this.numberVoicesSpoken = 0;
    }

    unlock() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC && !this.ctx) {
        try {
          this.ctx = new AC();
          this.master = this.ctx.createGain();
          this.master.gain.value = 0.9;
          this.master.connect(this.ctx.destination);
          this.sfxBus = this.ctx.createGain();
          this.sfxBus.gain.value = 0.8;
          this.sfxBus.connect(this.master);
          this.voiceBus = this.ctx.createGain();
          this.voiceBus.gain.value = 1;
          this.voiceBus.connect(this.master);
        } catch (err) {
          console.warn('Tenali Bodhi: Web Audio is unavailable.', err);
          this.ctx = null;
        }
      }

      if (!this.ctx) return Promise.resolve();

      const resume =
        this.ctx.state === 'suspended' ? this.ctx.resume().catch(() => {}) : Promise.resolve();
      if (!this.loadPromise) this.loadPromise = this.loadAll();
      return Promise.all([resume, this.loadPromise]).then(() => undefined);
    }

    ready() {
      return this.loadPromise || Promise.resolve();
    }

    async loadAll() {
      if (!this.ctx) return;
      await Promise.all(
        VOICE_KEYS.map(async (key) => {
          try {
            const embedded =
              window.__BEAT_BUDDY_AUDIO__ && window.__BEAT_BUDDY_AUDIO__[key];
            const res = await fetch(embedded || `${AUDIO_DIR}/${key}.wav`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.arrayBuffer();
            const decoded = await this.ctx.decodeAudioData(data);
            this.buffers.set(key, decoded);
          } catch (err) {
            console.warn(
              `Tenali Bodhi: voice clip "${key}" could not be loaded; using browser speech instead.`,
              err
            );
          }
        })
      );
    }

    resumeIfNeeded() {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    track(source, set = this.sources) {
      set.add(source);
      source.onended = () => set.delete(source);
    }

    stopSet(set) {
      for (const source of set) {
        try {
          source.stop();
        } catch (err) {
          /* already stopped */
        }
      }
      set.clear();
    }

    stopVoices() {
      this.stopSet(this.voices);
      for (const id of this.fallbackTimers) window.clearTimeout(id);
      this.fallbackTimers.clear();
      if ('speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch (err) {
          /* ignore */
        }
      }
    }

    stopAll() {
      this.stopVoices();
      this.stopSet(this.sources);
    }

    /* ── Synth voices ───────────────────────────────────────── */

    tone({
      freq,
      type = 'sine',
      dur = 0.35,
      gain = 0.4,
      when = 0,
      slideTo = null,
      attack = 0.008,
      bus = this.sfxBus,
    }) {
      if (!this.ctx || !bus) return;
      this.resumeIfNeeded();
      const t = this.ctx.currentTime + Math.max(0, when);
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), t + Math.min(attack, dur * 0.5));
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(env).connect(bus);
      osc.start(t);
      osc.stop(t + dur + 0.04);
      this.track(osc);
    }

    marimba(freq, when = 0, gain = 0.45) {
      if (!this.ctx) return;
      this.tone({ freq, type: 'sine', when, dur: 0.42, gain, attack: 0.008 });
      this.tone({ freq: freq / 2, type: 'sine', when, dur: 0.34, gain: gain * 0.55, attack: 0.01 });
      this.tone({ freq: freq * 2, type: 'triangle', when, dur: 0.16, gain: gain * 0.24, attack: 0.004 });
      this.tone({ freq: freq * 4, type: 'sine', when, dur: 0.06, gain: gain * 0.08, attack: 0.002 });
    }

    getNoiseBuffer() {
      if (this.noiseBuffer) return this.noiseBuffer;
      const length = Math.floor(this.ctx.sampleRate * 0.12);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buffer;
      return buffer;
    }

    /* ── Game sounds ────────────────────────────────────────── */

    playDrumTone({ when = 0, gain = 0.5, thump = 0.55, stick = 0.14 } = {}) {
      if (!this.ctx) return;
      this.resumeIfNeeded();

      // One shared tuned-drum patch: warm pitched body + soft shell thump + tiny stick tick.
      this.tone({ freq: 523.25, type: 'sine', when, dur: 0.42, gain, attack: 0.008 });
      this.tone({ freq: 261.63, type: 'sine', when, dur: 0.34, gain: gain * 0.55, attack: 0.01 });
      this.tone({ freq: 1046.5, type: 'triangle', when, dur: 0.16, gain: gain * 0.22, attack: 0.004 });
      this.tone({ freq: 2093, type: 'sine', when, dur: 0.06, gain: gain * 0.07, attack: 0.002 });
      this.tone({
        freq: 145,
        type: 'sine',
        when,
        dur: 0.22,
        gain: gain * thump * 0.6,
        slideTo: 72,
        attack: 0.004,
      });

      const t = this.ctx.currentTime + Math.max(0, when);
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer();
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1600;
      filter.Q.value = 0.9;
      const noiseEnv = this.ctx.createGain();
      noiseEnv.gain.setValueAtTime(Math.max(gain * stick, 0.0002), t);
      noiseEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      noise.connect(filter).connect(noiseEnv).connect(this.sfxBus);
      noise.start(t);
      noise.stop(t + 0.075);
      this.track(noise);
    }

    playBeat() {
      this.playDrumTone({ gain: 0.5 });
    }

    playCountTone(index = 1) {
      const freq = COUNT_TONES[Math.max(0, Math.min(COUNT_TONES.length - 1, index - 1))];
      this.marimba(freq, 0, 0.46);
    }

    playGiftChime() {
      if (!this.ctx) return;
      this.tone({ freq: 880, type: 'sine', dur: 0.2, gain: 0.24, slideTo: 1318.5 });
      this.tone({ freq: 1318.5, type: 'triangle', dur: 0.26, gain: 0.12, when: 0.08 });
    }

    playDrumTap() {
      // Same tuned-drum voice as the listening beat, just a touch louder.
      this.playDrumTone({ gain: 0.62 });
    }

    playSuccess() {
      if (!this.ctx) return;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
        this.marimba(freq, index * 0.095, index === 3 ? 0.46 : 0.4);
      });
      this.tone({ freq: 1567.98, type: 'sine', dur: 0.5, gain: 0.08, when: 0.35 });
    }

    playDoneJingle() {
      if (!this.ctx) return;
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.51];
      notes.forEach((freq, index) => {
        this.marimba(freq, index * 0.115, index === notes.length - 1 ? 0.46 : 0.38);
      });
      this.tone({ freq: 2093, type: 'sine', dur: 0.6, gain: 0.07, when: 0.78 });
    }

    playSoftNo() {
      this.tone({ freq: 440, type: 'sine', dur: 0.16, gain: 0.13 });
      this.tone({ freq: 392, type: 'sine', dur: 0.24, gain: 0.11, when: 0.13 });
    }

    playBoop() {
      this.tone({ freq: 330, type: 'sine', dur: 0.15, gain: 0.17, slideTo: 255 });
    }

    /* ── Voice ──────────────────────────────────────────────── */

    async speak(key, { delay = 0 } = {}) {
      const safeDelay = Math.max(0, delay);
      this.stopVoices();
      this.voiceLog.push(key);
      if (this.voiceLog.length > 60) this.voiceLog.shift();
      if (String(key).startsWith('number-')) this.numberVoicesSpoken += 1;

      if (this.ctx) {
        const buffer = this.buffers.get(key);
        if (buffer) {
          this.resumeIfNeeded();
          const startAt = this.ctx.currentTime + safeDelay + 0.03;
          const src = this.ctx.createBufferSource();
          src.buffer = buffer;
          src.connect(this.voiceBus);
          src.start(startAt);
          this.track(src, this.voices);
          return safeDelay + 0.03 + buffer.duration;
        }
      }

      const text = VOICE_TEXT[key] || '';
      if (text && 'speechSynthesis' in window) {
        const synth = window.speechSynthesis;
        const isChart = String(key).startsWith('chart-');
        const estimated = isChart
          ? Math.max(0.72, 0.36 + text.length * 0.075)
          : Math.max(0.6, 0.32 + text.length * 0.058);
        const fire = () => {
          try {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'en-US';
            utterance.rate = key.startsWith('number-') ? 0.82 : isChart ? 0.86 : 0.98;
            utterance.pitch = 1.12;
            utterance.volume = 1;
            const voices = synth.getVoices ? synth.getVoices() : [];
            const preferred =
              voices.find(
                (v) =>
                  /^en[-_]US/i.test(v.lang) &&
                  /samantha|google us english|aria|zira|jenny/i.test(v.name)
              ) || voices.find((v) => /^en/i.test(v.lang));
            if (preferred) utterance.voice = preferred;
            synth.speak(utterance);
          } catch (err) {
            /* ignore speech errors */
          }
        };

        if (safeDelay > 0) {
          const id = window.setTimeout(() => {
            this.fallbackTimers.delete(id);
            fire();
          }, safeDelay * 1000);
          this.fallbackTimers.add(id);
        } else {
          fire();
        }
        return safeDelay + estimated;
      }

      return safeDelay + 0.5;
    }
  }

  /* ────────────────────────────────────────────────────────────
     DOM + state
     ──────────────────────────────────────────────────────────── */

  const $ = (id) => document.getElementById(id);

  const menuScreen = $('menu-screen');
  const playScreen = $('play-screen');
  const partyScreen = $('party-screen');
  const getScreen = $('get-screen');
  const aankhScreen = $('aankh-screen');
  const bazaarScreen = $('bazaar-screen');
  const tellScreen = $('tell-screen');
  const chartScreen = $('chart-screen');
  const doneScreen = $('done-screen');

  const menuMascot = $('menu-mascot');
  const playMascot = $('play-mascot');
  const doneMascot = $('done-mascot');

  const numeralCard = $('numeral-card');
  const numeralEl = $('numeral');
  const soundWave = $('sound-wave');
  const statusLine = $('status-line');
  const roundDots = $('round-dots');
  const stagePill = $('stage-pill');
  const backBtn = $('back-btn');

  const listenBtn = $('listen-btn');
  const drumBtn = $('drum-btn');
  const checkBtn = $('check-btn');
  const nextBtn = $('next-btn');

  const playConfetti = $('play-confetti');
  const partyConfetti = $('party-confetti');
  const doneConfetti = $('done-confetti');

  const openPartyBtn = $('open-party-btn');
  const openGetBtn = $('open-get-btn');
  const openAankhBtn = $('open-aankh-btn');
  const openBazaarBtn = $('open-bazaar-btn');
  const openTellBtn = $('open-tell-btn');
  const openChartBtn = $('open-chart-btn');
  const promoFriendsEl = $('promo-friends');
  const getPromoArtEl = $('get-promo-art');
  const aankhPromoArtEl = $('aankh-promo-art');
  const bazaarPromoArtEl = $('bazaar-promo-art');
  const tellPromoArtEl = $('tell-promo-art');
  const chartPromoArtEl = $('chart-promo-art');
  const partyBackBtn = $('party-back-btn');
  const partyDots = $('party-dots');
  const partyMumEl = $('party-mum');
  const partyStatus = $('party-status');
  const partyCountBadge = $('party-count-badge');
  const partyListenBtn = $('party-listen-btn');
  const partyGuestsEl = $('party-guests');
  const partyTrayPile = $('party-tray-pile');
  const partyTrayEl = partyScreen.querySelector('.party-tray');
  const partyNextBtn = $('party-next-btn');
  const partyFlyLayer = $('party-fly-layer');

  const getBackBtn = $('get-back-btn');
  const getDots = $('get-dots');
  const getMumEl = $('get-mum');
  const getStatus = $('get-status');
  const getTargetCard = $('get-target-card');
  const getTargetNum = $('get-target-num');
  const getTargetIcon = $('get-target-icon');
  const getListenBtn = $('get-listen-btn');
  const getObjectsEl = $('get-objects');
  const getBasketEl = $('get-basket');
  const getBasketItemsEl = $('get-basket-items');
  const getBasketBadge = $('get-basket-badge');
  const getDoneBtn = $('get-done-btn');
  const getNextBtn = $('get-next-btn');
  const getFlyLayer = $('get-fly-layer');
  const getConfetti = $('get-confetti');

  const playRewardPop = $('play-reward-pop');
  const partyRewardPop = $('party-reward-pop');
  const getRewardPop = $('get-reward-pop');

  const aankhBackBtn = $('aankh-back-btn');
  const aankhDots = $('aankh-dots');
  const aankhAmmaAvatarEl = $('aankh-ammi-avatar');
  const aankhStatus = $('aankh-status');
  const aankhTargetNum = $('aankh-target-num');
  const aankhTargetIcon = $('aankh-target-icon');
  const aankhListenBtn = $('aankh-listen-btn');
  const aankhSceneEl = $('aankh-scene');
  const aankhAmmaEl = $('aankh-ammi');
  const aankhAmmaFigureEl = $('aankh-ammi-figure');
  const aankhAmmaTokriEl = $('aankh-ammi-tokri');
  const aankhAmmaEmptyEl = $('aankh-ammi-empty');
  const aankhCountBadge = $('aankh-count-badge');
  const aankhObjectsEl = $('aankh-objects');
  const aankhPlayerEl = $('aankh-player');
  const aankhSceneHintEl = $('aankh-scene-hint');
  const aankhMyTokriEl = $('aankh-my-tokri');
  const aankhMyEmptyEl = $('aankh-my-empty');
  const aankhDockHintEl = $('aankh-dock-hint');
  const aankhNextBtn = $('aankh-next-btn');
  const aankhFlyLayer = $('aankh-fly-layer');
  const aankhConfetti = $('aankh-confetti');
  const aankhRewardPop = $('aankh-reward-pop');

  const bazaarBackBtn = $('bazaar-back-btn');
  const bazaarDots = $('bazaar-dots');
  const bazaarAmmaAvatarEl = $('bazaar-amma-avatar');
  const bazaarStatus = $('bazaar-status');
  const bazaarTargetNum = $('bazaar-target-num');
  const bazaarTargetIcon = $('bazaar-target-icon');
  const bazaarListenBtn = $('bazaar-listen-btn');
  const bazaarStoreEl = $('bazaar-store');
  const bazaarRewardPop = $('bazaar-reward-pop');
  const bazaarTrolleyEl = $('bazaar-trolley');
  const bazaarTrolleyItemsEl = $('bazaar-trolley-items');
  const bazaarTrolleyEmptyEl = $('bazaar-trolley-empty');
  const bazaarCountBadge = $('bazaar-count-badge');
  const bazaarCheckoutBtn = $('bazaar-checkout-btn');
  const bazaarHintEl = $('bazaar-hint');
  const bazaarNextBtn = $('bazaar-next-btn');
  const bazaarFlyLayer = $('bazaar-fly-layer');
  const bazaarConfetti = $('bazaar-confetti');
  const aankhSayEl = $('aankh-say');
  const aankhSayWordEl = $('aankh-say-word');
  const aankhSaySubEl = $('aankh-say-sub');
  const aankhSayBtn = $('aankh-say-btn');
  const bazaarSayEl = $('bazaar-say');
  const bazaarSayWordEl = $('bazaar-say-word');
  const bazaarSaySubEl = $('bazaar-say-sub');
  const bazaarSayBtn = $('bazaar-say-btn');

  const tellBackBtn = $('tell-back-btn');
  const tellDots = $('tell-dots');
  const tellAvatarEl = $('tell-avatar');
  const tellStatus = $('tell-status');
  const tellListenBtn = $('tell-listen-btn');
  const tellBoardEl = $('tell-board');
  const tellAnswerBadge = $('tell-answer-badge');
  const tellAnswerNum = $('tell-answer-num');
  const tellAnswerLabel = $('tell-answer-label');
  const tellHintEl = $('tell-hint');
  const tellNextBtn = $('tell-next-btn');
  const tellRewardPop = $('tell-reward-pop');
  const tellConfetti = $('tell-confetti');
  const tellSayEl = $('tell-say');
  const tellSayWordEl = $('tell-say-word');
  const tellSaySubEl = $('tell-say-sub');
  const tellSayBtn = $('tell-say-btn');

  const chartBackBtn = $('chart-back-btn');
  const chartAvatarEl = $('chart-avatar');
  const chartStatus = $('chart-status');
  const chartPlayBtn = $('chart-play-btn');
  const chartRestartBtn = $('chart-restart-btn');
  const chartGridEl = $('chart-grid');
  const chartHintEl = $('chart-hint');
  const chartConfetti = $('chart-confetti');
  const stickerGrid = $('sticker-grid');
  const stickerProgressPill = $('sticker-progress-pill');
  const sparklePill = $('sparkle-pill');

  const doneStars = $('done-stars');
  const doneEyebrow = $('done-eyebrow');
  const doneTitle = $('done-title');
  const doneSub = $('done-sub');
  const nextStageBtn = $('next-stage-btn');
  const replayBtn = $('replay-btn');
  const doneHomeBtn = $('done-home-btn');

  menuMascot.innerHTML = mascotSVG();
  playMascot.innerHTML = mascotSVG();
  doneMascot.innerHTML = mascotSVG();
  partyMumEl.innerHTML = mumSVG();
  getMumEl.innerHTML = mumSVG();
  aankhAmmaAvatarEl.innerHTML = mumSVG();
  aankhAmmaFigureEl.innerHTML = ammiFigureSVG();
  aankhPlayerEl.innerHTML = childFigureSVG();
  bazaarAmmaAvatarEl.innerHTML = mumSVG();
  tellAvatarEl.innerHTML = mumSVG();
  chartAvatarEl.innerHTML = mumSVG();

  const engine = new SoundEngine();

  let currentScreen = 'menu';
  let stage = 1;
  let rounds = [];
  let roundIndex = 0;
  let targetCount = 0;
  let taps = 0;
  let misses = 0;
  let playState = 'idle';
  let cueId = 0;
  let burstSeq = 0;

  let doneMode = 'stage';
  let partyRoundIndex = 0;
  let partyRound = PARTY_ROUNDS[0];
  let partyFriends = [];
  let partyServed = [];
  let partyState = 'idle';
  let partyMistakes = 0;

  let getRoundIndex = 0;
  let getRound = GET_ROUNDS[0];
  let getObjects = [];
  let getPicks = [];
  let getState = 'idle';
  let getMistakes = 0;

  const AANKH_START = { x: 46, y: 80 };

  let aankhRoundIndex = 0;
  let aankhRound = AANKH_ROUNDS[0];
  let aankhObjects = [];
  let aankhPicks = [];
  let aankhGivenCount = 0;
  let aankhState = 'idle';
  let aankhMistakes = 0;
  let aankhNearAmma = false;
  let aankhAnnouncedReturn = false;
  let aankhDragging = false;
  let aankhWalkFrame = null;
  let aankhLastFrame = 0;
  let aankhFlashId = 0;
  let aankhPendingPick = null;

  let tellRoundIndex = 0;
  let TELL_ROUNDS = buildTellRounds();
  let tellRound = TELL_ROUNDS[0];
  let tellState = 'idle';

  let chartState = 'idle';
  let chartIndex = 0;
  let chartToken = 0;
  let chartCards = [];

  let bazaarRoundIndex = 0;
  let bazaarRound = BAZAAR_ROUNDS[0];
  let bazaarItems = [];
  let bazaarPicks = [];
  let bazaarState = 'idle';
  let bazaarMistakes = 0;
  let bazaarFlashId = 0;
  let bazaarHowPlayed = false;
  let bazaarDrag = null;
  let bazaarPendingId = null;
  const aankhPos = { x: AANKH_START.x, y: AANKH_START.y };
  const aankhTargetPos = { x: AANKH_START.x, y: AANKH_START.y };

  let rewards = loadRewards();

  const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
  const COUNT_ALOUD_WORDS = {
    1: ['one', 'won', 'wun'],
    2: ['two', 'to', 'too'],
    3: ['three', 'tree', 'free'],
    4: ['four', 'for', 'fore'],
    5: ['five', 'hive'],
    6: ['six', 'sicks', 'sick'],
    7: ['seven', 'sevan', 'saven'],
    8: ['eight', 'ate', 'aight'],
    9: ['nine', 'nyn'],
    10: ['ten', 'tenn'],
    11: ['eleven', 'elevan'],
    12: ['twelve', 'twelf'],
    13: ['thirteen'],
    14: ['fourteen', 'forteen'],
    15: ['fifteen', 'fiveteen'],
  };

  const countAloud = {
    active: false,
    activity: '',
    target: 0,
    onMatch: null,
    listening: false,
    error: '',
    heard: '',
    wrongCount: 0,
    recognizer: null,
    restartTimer: null,
    stallTimer: null,
    permissionPending: false,
    micGranted: false,
    lastTranscripts: [],
    token: 0,
    micStream: null,
    audioContext: null,
    micSource: null,
    micHighpass: null,
    micGain: null,
    micLowpass: null,
    micCompressor: null,
    micDestination: null,
    rawTrack: null,
    processedTrack: null,
    usingTrack: false,
    micMode: 'default',
    trackFailed: false,
    trackFallbackTimer: null,
  };

  const MIC_BOOST = 1.8;

  function supportsRecognitionTrack() {
    const ua = navigator.userAgent || '';
    const chrome = ua.match(/(?:Chrome|Chromium|Edg|OPR)\/(\d+)/);
    if (chrome && Number(chrome[1]) >= 135) return true;
    const firefox = ua.match(/Firefox\/(\d+)/);
    return Boolean(firefox && Number(firefox[1]) >= 160);
  }

  function countFromTranscript(text) {
    const clean = String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return 0;
    for (let n = 1; n <= 15; n += 1) {
      const variants = COUNT_ALOUD_WORDS[n] || [NUMBER_WORDS[n]];
      if (variants.some((word) => new RegExp(`\\b${word}\\b`).test(clean))) return n;
      if (new RegExp(`\\b${n}\\b`).test(clean)) return n;
    }
    return 0;
  }

  function lastCountFromTranscript(text) {
    const tokens = String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .filter(Boolean);
    let last = 0;
    for (const token of tokens) {
      if (/^\d+$/.test(token)) {
        const value = Number(token);
        if (value >= 1 && value <= 15) last = value;
        continue;
      }
      for (let n = 1; n <= 15; n += 1) {
        const variants = COUNT_ALOUD_WORDS[n] || [NUMBER_WORDS[n]];
        if (variants.includes(token)) {
          last = n;
          break;
        }
      }
    }
    return last;
  }

  function clearCountAloudRestart() {
    if (countAloud.restartTimer !== null) {
      window.clearTimeout(countAloud.restartTimer);
      countAloud.restartTimer = null;
    }
  }

  function clearCountAloudStall() {
    if (countAloud.stallTimer !== null) {
      window.clearTimeout(countAloud.stallTimer);
      countAloud.stallTimer = null;
    }
  }

  function microphoneError(err) {
    const name = err && err.name ? err.name : '';
    if (name === 'NotAllowedError' || name === 'SecurityError') return 'permission';
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') return 'no-mic';
    if (name === 'NotReadableError' || name === 'TrackStartError') return 'no-mic';
    return 'unavailable';
  }

  function releaseCountAloudAudio() {
    clearTrackFallback();
    const stream = countAloud.micStream;
    countAloud.micStream = null;
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (err) {
          /* ignore */
        }
      });
    }
    countAloud.rawTrack = null;
    const processed = countAloud.processedTrack;
    countAloud.processedTrack = null;
    if (processed) {
      try {
        processed.stop();
      } catch (err) {
        /* ignore */
      }
    }
    try {
      if (countAloud.micSource) countAloud.micSource.disconnect();
    } catch (err) {
      /* ignore */
    }
    try {
      if (countAloud.micHighpass) countAloud.micHighpass.disconnect();
    } catch (err) {
      /* ignore */
    }
    try {
      if (countAloud.micGain) countAloud.micGain.disconnect();
    } catch (err) {
      /* ignore */
    }
    try {
      if (countAloud.micLowpass) countAloud.micLowpass.disconnect();
    } catch (err) {
      /* ignore */
    }
    try {
      if (countAloud.micCompressor) countAloud.micCompressor.disconnect();
    } catch (err) {
      /* ignore */
    }
    countAloud.micSource = null;
    countAloud.micHighpass = null;
    countAloud.micGain = null;
    countAloud.micLowpass = null;
    countAloud.micCompressor = null;
    countAloud.micDestination = null;
    countAloud.usingTrack = false;
    countAloud.micMode = 'default';
    if (countAloud.audioContext) {
      try {
        countAloud.audioContext.close();
      } catch (err) {
        /* ignore */
      }
      countAloud.audioContext = null;
    }
  }

  function clearTrackFallback() {
    if (countAloud.trackFallbackTimer !== null) {
      window.clearTimeout(countAloud.trackFallbackTimer);
      countAloud.trackFallbackTimer = null;
    }
  }

  async function ensureCountAloudAudio() {
    if (!window.isSecureContext) return 'insecure';
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      return 'unsupported';
    }
    // Use the browser's built-in speech microphone path directly. It applies
    // its own echo cancellation, noise suppression and gain for the built-in
    // mic, which is far more reliable than handing it a custom processed track.
    return '';
  }

  function stopCountAloudRecognizer() {
    const rec = countAloud.recognizer;
    countAloud.recognizer = null;
    if (!rec) return;
    rec.onstart = null;
    rec.onresult = null;
    rec.onerror = null;
    rec.onend = null;
    try {
      if (typeof rec.abort === 'function') rec.abort();
      else rec.stop();
    } catch (err) {
      /* already stopped */
    }
  }

  function stopCountAloudPrompt() {
    countAloud.token += 1;
    clearCountAloudRestart();
    clearCountAloudStall();
    stopCountAloudRecognizer();
    releaseCountAloudAudio();
    countAloud.active = false;
    countAloud.activity = '';
    countAloud.target = 0;
    countAloud.onMatch = null;
    countAloud.listening = false;
    countAloud.error = '';
    countAloud.heard = '';
    countAloud.wrongCount = 0;
    countAloud.lastTranscripts = [];
    countAloud.permissionPending = false;
    updateCountAloudPanels();
  }

  function renderCountAloudPanel(prefix, panel, wordEl, subEl, btn) {
    if (!panel) return;
    const mine = countAloud.active && countAloud.activity === prefix;
    panel.hidden = !mine;
    if (!mine) return;

    const targetWord = NUMBER_WORDS[countAloud.target] || String(countAloud.target);
    wordEl.textContent = prefix === 'tell' ? 'out loud' : targetWord;

    let error = countAloud.error;
    let state = 'waiting';
    let sub = countAloud.permissionPending
      ? 'Asking the microphone to wake up… tap Allow when it asks!'
      : 'Getting the microphone ready…';
    if (error === 'file') {
      state = 'error';
      sub = 'The microphone needs the local web link. Open http://localhost:4173 in Chrome or Edge.';
    } else if (error === 'insecure') {
      state = 'error';
      sub = 'The microphone needs a secure page. Open http://localhost:4173 in Chrome or Edge.';
    } else if (error === 'unsupported' || error === 'unavailable') {
      state = 'error';
      sub = 'Counting aloud needs Chrome or Edge with a microphone. Allow the mic to keep going.';
    } else if (error === 'permission') {
      state = 'error';
      sub = 'The microphone is blocked. Tap below and allow it, then say the number!';
    } else if (error === 'no-mic') {
      state = 'error';
      sub = 'No microphone found. Connect a microphone, then tap below!';
    } else if (error === 'network') {
      state = 'error';
      sub = 'The speech helper is not reachable. Check the internet, then tap below!';
    } else if (error === 'stalled') {
      state = 'error';
      sub = 'The microphone did not start. Tap below to wake it up!';
    } else if (error === 'wrong') {
      state = 'wrong';
      sub =
        prefix === 'tell'
          ? `I heard “${countAloud.heard || countAloud.wrongCount}”. Oopsie! Count them again and tell me how many!`
          : `I heard “${countAloud.heard || countAloud.wrongCount}”. Oopsie! Let’s say “${targetWord}”!`;
    } else if (countAloud.listening) {
      state = 'listening';
      sub =
        prefix === 'tell'
          ? 'Listening… count them one by one, then say how many!'
          : 'Listening… just say the number — background noise is okay!';
    }

    panel.dataset.state = state;
    subEl.textContent = sub;

    const showBtn = Boolean(error) && error !== 'wrong';
    btn.hidden = !showBtn;
    btn.disabled = error === 'unsupported';
    btn.textContent =
      error === 'permission'
        ? 'Allow microphone'
        : error === 'file' || error === 'insecure'
          ? 'Open the local link'
          : error === 'unsupported'
            ? 'Microphone unavailable'
            : 'Try microphone again';
  }

  function updateCountAloudPanels() {
    renderCountAloudPanel('aankh', aankhSayEl, aankhSayWordEl, aankhSaySubEl, aankhSayBtn);
    renderCountAloudPanel('bazaar', bazaarSayEl, bazaarSayWordEl, bazaarSaySubEl, bazaarSayBtn);
    renderCountAloudPanel('tell', tellSayEl, tellSayWordEl, tellSaySubEl, tellSayBtn);
  }

  async function beginCountAloudRecognition() {
    if (!countAloud.active) return;
    clearCountAloudRestart();
    clearCountAloudStall();
    stopCountAloudRecognizer();
    const token = (countAloud.token += 1);
    if (!SpeechRecognitionCtor) {
      countAloud.error = 'unsupported';
      countAloud.listening = false;
      countAloud.permissionPending = false;
      updateCountAloudPanels();
      return;
    }

    countAloud.error = '';
    countAloud.listening = false;
    countAloud.permissionPending = true;
    updateCountAloudPanels();

    const micError = await ensureCountAloudAudio();
    if (token !== countAloud.token || !countAloud.active) return;
    countAloud.permissionPending = false;
    if (micError) {
      countAloud.error = micError;
      updateCountAloudPanels();
      return;
    }

    let rec;
    try {
      rec = new SpeechRecognitionCtor();
    } catch (err) {
      countAloud.error = 'unavailable';
      countAloud.listening = false;
      updateCountAloudPanels();
      return;
    }
    rec.lang = 'en-IN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 8;

    rec.onstart = () => {
      if (countAloud.recognizer !== rec) return;
      clearCountAloudStall();
      countAloud.listening = true;
      if (countAloud.error && countAloud.error !== 'wrong') countAloud.error = '';
      updateCountAloudPanels();
    };
    rec.onresult = (event) => {
      if (countAloud.recognizer !== rec || !countAloud.active) return;
      clearTrackFallback();
      const transcripts = [];
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        for (let j = 0; j < result.length; j += 1) {
          const alternative = result[j];
          if (alternative && alternative.transcript) transcripts.push(alternative.transcript);
        }
      }
      if (transcripts.length) {
        countAloud.lastTranscripts = transcripts.slice();
        handleSpokenCountAlternatives(transcripts);
      }
    };
    rec.onerror = (event) => {
      if (countAloud.recognizer !== rec || !countAloud.active) return;
      const err = event.error || '';
      if (err === 'aborted') return;
      if (err === 'not-allowed' || err === 'service-not-allowed') {
        countAloud.error = 'permission';
        countAloud.micGranted = false;
        countAloud.listening = false;
        clearCountAloudStall();
        clearCountAloudRestart();
        updateCountAloudPanels();
        return;
      }
      if (err === 'audio-capture') {
        countAloud.error = 'no-mic';
        countAloud.listening = false;
        clearCountAloudStall();
        updateCountAloudPanels();
        return;
      }
      if (err === 'network') {
        countAloud.error = 'network';
        countAloud.listening = false;
        clearCountAloudStall();
        updateCountAloudPanels();
        return;
      }
      if (err === 'language-not-supported') {
        if (rec.lang !== 'en-US') {
          rec.lang = 'en-US';
          clearCountAloudRestart();
          countAloud.restartTimer = window.setTimeout(() => {
            countAloud.restartTimer = null;
            if (countAloud.active && countAloud.recognizer === rec) {
              try {
                rec.start();
              } catch (startErr) {
                countAloud.error = 'unavailable';
                countAloud.listening = false;
                updateCountAloudPanels();
              }
            }
          }, 260);
          return;
        }
        countAloud.error = 'unsupported';
        countAloud.listening = false;
        clearCountAloudStall();
        updateCountAloudPanels();
        return;
      }
      countAloud.listening = false;
    };
    rec.onend = () => {
      if (countAloud.recognizer !== rec) return;
      countAloud.recognizer = null;
      countAloud.listening = false;
      if (!countAloud.active) {
        updateCountAloudPanels();
        return;
      }
      if (['permission', 'no-mic', 'network', 'unsupported', 'unavailable', 'file', 'insecure'].includes(countAloud.error)) {
        updateCountAloudPanels();
        return;
      }
      clearCountAloudRestart();
      countAloud.restartTimer = window.setTimeout(() => {
        countAloud.restartTimer = null;
        if (countAloud.active && !countAloud.recognizer) beginCountAloudRecognition();
      }, 240);
      updateCountAloudPanels();
    };

    countAloud.recognizer = rec;
    try {
      rec.start();
    } catch (err) {
      countAloud.recognizer = null;
      countAloud.error = 'unavailable';
      countAloud.listening = false;
      updateCountAloudPanels();
      return;
    }
    clearCountAloudStall();
    countAloud.stallTimer = window.setTimeout(() => {
      countAloud.stallTimer = null;
      if (!countAloud.active || countAloud.listening || countAloud.error) return;
      countAloud.error = 'stalled';
      countAloud.permissionPending = false;
      stopCountAloudRecognizer();
      updateCountAloudPanels();
    }, 4200);
  }

  function startCountAloudPrompt(activity, target, onMatch) {
    stopCountAloudPrompt();
    countAloud.active = true;
    countAloud.activity = activity;
    countAloud.target = target;
    countAloud.onMatch = onMatch;
    countAloud.listening = false;
    countAloud.error = '';
    countAloud.heard = '';
    countAloud.wrongCount = 0;
    countAloud.lastTranscripts = [];
    // Stop Mummy's voice so the microphone never hears a number from the platform.
    engine.stopVoices();
    updateCountAloudPanels();
    beginCountAloudRecognition();
  }

  function acceptSpokenCount() {
    if (!countAloud.active) return false;
    const callback = countAloud.onMatch;
    countAloud.token += 1;
    clearCountAloudStall();
    countAloud.active = false;
    countAloud.activity = '';
    countAloud.target = 0;
    countAloud.onMatch = null;
    countAloud.listening = false;
    countAloud.error = '';
    countAloud.heard = '';
    countAloud.wrongCount = 0;
    countAloud.permissionPending = false;
    clearCountAloudRestart();
    stopCountAloudRecognizer();
    releaseCountAloudAudio();
    updateCountAloudPanels();
    if (typeof callback === 'function') callback();
    return true;
  }

  function handleSpokenCountAlternatives(transcripts) {
    if (!countAloud.active) return false;
    const isTell = countAloud.activity === 'tell';
    let wrongCount = 0;
    for (const transcript of transcripts) {
      const heardCount = isTell ? lastCountFromTranscript(transcript) : countFromTranscript(transcript);
      if (heardCount <= 0) continue;
      if (heardCount === countAloud.target) return acceptSpokenCount();
      if (!wrongCount) wrongCount = heardCount;
    }
    if (wrongCount > 0) {
      countAloud.wrongCount = wrongCount;
      countAloud.heard = NUMBER_WORDS[wrongCount] || String(wrongCount);
      countAloud.error = 'wrong';
      updateCountAloudPanels();
    }
    return false;
  }

  function handleSpokenCount(transcript) {
    return handleSpokenCountAlternatives([transcript]);
  }

  function retryCountAloudMic() {
    if (!countAloud.active) return;
    if (countAloud.error === 'file' || countAloud.error === 'insecure') {
      window.open('http://localhost:4173/', '_blank', 'noopener');
      return;
    }
    if (!SpeechRecognitionCtor) {
      countAloud.error = 'unsupported';
      updateCountAloudPanels();
      return;
    }
    countAloud.error = '';
    countAloud.heard = '';
    countAloud.wrongCount = 0;
    countAloud.permissionPending = true;
    updateCountAloudPanels();
    beginCountAloudRecognition();
  }

  const timers = new Map();

  /* ────────────────────────────────────────────────────────────
     Small helpers
     ──────────────────────────────────────────────────────────── */

  function sleep(ms) {
    return new Promise((resolve) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        resolve();
      }, ms);
      timers.set(id, resolve);
    });
  }

  function clearTimers() {
    for (const [id, resolve] of timers) {
      window.clearTimeout(id);
      resolve();
    }
    timers.clear();
  }

  function clearConfetti() {
    playConfetti.innerHTML = '';
    partyConfetti.innerHTML = '';
    getConfetti.innerHTML = '';
    aankhConfetti.innerHTML = '';
    bazaarConfetti.innerHTML = '';
    doneConfetti.innerHTML = '';
    partyFlyLayer.innerHTML = '';
    getFlyLayer.innerHTML = '';
    aankhFlyLayer.innerHTML = '';
    bazaarFlyLayer.innerHTML = '';
    tellConfetti.innerHTML = '';
    chartConfetti.innerHTML = '';
  }

  function cancelPending() {
    cueId += 1;
    clearTimers();
    stopCountAloudPrompt();
    engine.stopAll();
    clearConfetti();
    return cueId;
  }

  function pulseClass(el, cls, ms) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    window.setTimeout(() => el.classList.remove(cls), ms);
  }

  function setStatus(text, tone = '') {
    statusLine.textContent = text;
    if (tone) statusLine.dataset.tone = tone;
    else delete statusLine.dataset.tone;
  }

  function setPartyStatus(text, tone = '') {
    partyStatus.textContent = text;
    if (tone) partyStatus.dataset.tone = tone;
    else delete partyStatus.dataset.tone;
  }

  /* ────────────────────────────────────────────────────────────
     Rewards: sticker book + round reward pop
     ──────────────────────────────────────────────────────────── */

  function loadRewards() {
    const base = { stickers: [], stars: 0, rounds: 0 };
    try {
      const raw = window.localStorage.getItem(REWARDS_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      const validIds = new Set(STICKERS.map((sticker) => sticker.id));
      const stickers = [];
      if (Array.isArray(parsed.stickers)) {
        for (const id of parsed.stickers) {
          if (validIds.has(id) && !stickers.includes(id)) stickers.push(id);
        }
      }
      return {
        stickers,
        stars: Number.isFinite(parsed.stars) ? Math.max(0, Math.floor(parsed.stars)) : 0,
        rounds: Number.isFinite(parsed.rounds) ? Math.max(0, Math.floor(parsed.rounds)) : 0,
      };
    } catch (err) {
      return base;
    }
  }

  function saveRewards() {
    try {
      window.localStorage.setItem(REWARDS_KEY, JSON.stringify(rewards));
    } catch (err) {
      /* storage unavailable: keep rewards for this session only */
    }
  }

  function renderStickerBook() {
    const collected = new Set(rewards.stickers);
    stickerGrid.innerHTML = STICKERS.map((sticker) => {
      if (collected.has(sticker.id)) {
        return `
          <button class="sticker-tile" type="button" data-sticker="${sticker.id}" style="--tile:${sticker.soft}" aria-label="${sticker.name} sticker, collected. Tap to say hello!">
            <span class="sticker-tile__art" aria-hidden="true">${stickerArt(sticker.id)}</span>
            <span class="sticker-tile__name">${sticker.name}</span>
          </button>`;
      }
      return `
        <div class="sticker-tile is-locked" style="--tile:#fffaf1" role="img" aria-label="Mystery sticker">
          <span class="sticker-tile__mystery" aria-hidden="true">?</span>
          <span class="sticker-tile__name">Mystery</span>
        </div>`;
    }).join('');

    stickerProgressPill.textContent = `${rewards.stickers.length} / ${STICKERS.length} stickers`;
    if (rewards.stars > 0) {
      sparklePill.hidden = false;
      sparklePill.innerHTML = `${ICONS.sparkle}<span>${rewards.stars} sparkle star${rewards.stars === 1 ? '' : 's'}</span>`;
    } else {
      sparklePill.hidden = true;
      sparklePill.innerHTML = '';
    }
  }

  function awardRoundReward({ clean = false } = {}) {
    rewards.rounds += 1;
    const remaining = STICKERS.filter((sticker) => !rewards.stickers.includes(sticker.id));
    let reward;

    if (remaining.length > 0) {
      const pick = remaining[Math.floor(Math.random() * remaining.length)];
      rewards.stickers.push(pick.id);
      if (clean) rewards.stars += 1;
      reward = { type: 'sticker', sticker: pick, bonusStar: clean };
    } else {
      rewards.stars += 1 + (clean ? 1 : 0);
      reward = { type: 'star', sticker: null, bonusStar: false };
    }

    saveRewards();
    renderStickerBook();
    return reward;
  }

  function showRewardPop(pop, reward) {
    if (!pop || !reward) return;
    const isSticker = reward.type === 'sticker';
    const art = pop.querySelector('.reward-pop__art');
    const label = pop.querySelector('.reward-pop__label');
    const name = pop.querySelector('.reward-pop__name');
    const bonus = pop.querySelector('.reward-pop__bonus');

    art.innerHTML = isSticker ? stickerArt(reward.sticker.id) : stickerArt('sparkle');
    art.style.setProperty('--tile', isSticker ? reward.sticker.soft : '#fff1bf');
    label.textContent = isSticker ? 'New sticker!' : 'Bonus sitara!';
    name.textContent = isSticker ? reward.sticker.name : 'Chamak Sitara';
    bonus.hidden = !(isSticker && reward.bonusStar);

    pop.hidden = false;
    pop.classList.remove('is-popping');
    void pop.offsetWidth;
    pop.classList.add('is-popping');
  }


  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function buildRounds(stageNumber) {
    const cfg = STAGES[stageNumber];
    for (let tries = 0; tries < 600; tries += 1) {
      const picks = [...cfg.required];
      while (picks.length < ROUNDS_PER_STAGE) {
        picks.push(1 + Math.floor(Math.random() * cfg.max));
      }
      shuffle(picks);
      if (picks[0] > 2) continue;
      if (picks.some((value, index) => index > 0 && value === picks[index - 1])) continue;
      return picks;
    }
    if (stageNumber === 1) return [1, 2, 3, 2, 3];
    if (stageNumber === 2) return [2, 1, 3, 4, 2];
    return [1, 2, 3, 4, 5];
  }

  function buildTellRounds() {
    const things = shuffle([...TELL_THINGS]).slice(0, TELL_SESSION_ROUNDS);
    const counts = [];
    for (let i = 0; i < TELL_SESSION_ROUNDS; i += 1) {
      let count = TELL_TARGETS[Math.floor(Math.random() * TELL_TARGETS.length)];
      for (let tries = 0; tries < 20 && i > 0 && count === counts[i - 1]; tries += 1) {
        count = TELL_TARGETS[Math.floor(Math.random() * TELL_TARGETS.length)];
      }
      if (i > 0 && count === counts[i - 1]) {
        const options = TELL_TARGETS.filter((value) => value !== counts[i - 1]);
        count = options[Math.floor(Math.random() * options.length)];
      }
      counts.push(count);
    }
    return things.map((thing, index) => ({
      thing: thing.id,
      singular: thing.singular,
      plural: thing.plural,
      count: counts[index],
      promptText: `How many ${thing.plural} can you see? Count them and tell me!`,
      promptKey: `tell-${thing.id}`,
    }));
  }

  function tellThingSVG(thingId) {
    const thing = TELL_THINGS.find((entry) => entry.id === thingId) || TELL_THINGS[0];
    if (thing.kind === 'animal') return friendSVG(thing.art);
    if (thing.kind === 'sticker') return stickerSVG(thing.art);
    if (['chocolate', 'toy', 'book', 'pencil'].includes(thing.art)) return bazaarItemSVG(thing.art);
    return objectSVG(thing.art);
  }

  function stagePillMarkup(stageNumber) {
    return `${STAGES[stageNumber].pillIcon}<span>${STAGES[stageNumber].name}</span>`;
  }

  /* ────────────────────────────────────────────────────────────
     Screens + rendering
     ──────────────────────────────────────────────────────────── */

  function setScreen(name) {
    menuScreen.hidden = name !== 'menu';
    playScreen.hidden = name !== 'play';
    partyScreen.hidden = name !== 'party';
    getScreen.hidden = name !== 'get';
    aankhScreen.hidden = name !== 'aankh';
    bazaarScreen.hidden = name !== 'bazaar';
    tellScreen.hidden = name !== 'tell';
    chartScreen.hidden = name !== 'chart';
    doneScreen.hidden = name !== 'done';
    currentScreen = name;
    window.scrollTo(0, 0);
  }

  function renderDots() {
    roundDots.innerHTML = rounds
      .map((_, index) => {
        const cls =
          index < roundIndex
            ? 'round-dot is-done'
            : index === roundIndex
              ? 'round-dot is-current'
              : 'round-dot';
        return `<span class="${cls}"></span>`;
      })
      .join('');
    roundDots.setAttribute(
      'aria-label',
      stage === 1
        ? 'Round progress'
        : `Round ${Math.min(roundIndex + 1, rounds.length)} of ${rounds.length}`
    );
  }

  function showNumeral(visible) {
    const on = stage === 3 && visible;
    numeralCard.classList.toggle('is-visible', on);
    if (!on) numeralCard.classList.remove('is-beat');
  }

  function setNumeralValue(value) {
    const text = String(value);
    numeralEl.textContent = text;
    numeralEl.classList.toggle('is-double', text.length > 1);
  }

  function updateRoundUI() {
    playScreen.dataset.state = playState;

    const mood =
      playState === 'prompt'
        ? 'listening'
        : playState === 'celebrate'
          ? 'happy'
          : playState === 'feedback'
            ? 'tryagain'
            : 'idle';
    playMascot.dataset.mood = mood;

    const canTap = playState === 'answer';
    const canCheck = playState === 'answer' && taps > 0;

    checkBtn.disabled = !canCheck;
    checkBtn.classList.toggle('is-ready', canCheck);
    drumBtn.setAttribute('aria-disabled', String(!canTap));
    listenBtn.classList.toggle('is-playing', playState === 'prompt');
    listenBtn.setAttribute('aria-disabled', String(playState !== 'answer'));
    nextBtn.hidden = playState !== 'celebrate';
    if (playState !== 'celebrate') playRewardPop.hidden = true;
  }

  function pulseBeatUI(withNumeral) {
    pulseClass(soundWave, 'is-beat', 300);
    pulseClass(playMascot, 'is-beat', 300);
    if (withNumeral) pulseClass(numeralCard, 'is-beat', 280);
  }

  /* ────────────────────────────────────────────────────────────
     Confetti
     ──────────────────────────────────────────────────────────── */

  function spawnConfetti(container, count = 38) {
    if (!container) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const id = String((burstSeq += 1));
    container.dataset.burst = id;
    container.innerHTML = '';

    const colors = ['#ff6b6b', '#ffd166', '#3ddc97', '#66c2ff', '#b79cff', '#ff9ac1', '#ffb347'];
    const w = window.innerWidth;
    const h = window.innerHeight;
    const spread = Math.min(w * 0.44, 430);
    const frag = document.createDocumentFragment();

    for (let i = 0; i < count; i += 1) {
      const piece = document.createElement('i');
      piece.className =
        i % 5 === 0
          ? 'confetti-piece confetti-piece--round'
          : i % 7 === 0
            ? 'confetti-piece confetti-piece--squiggle'
            : 'confetti-piece';
      const dx = (Math.random() * 2 - 1) * spread;
      const lift = -(Math.random() * Math.min(h * 0.3, 240) + 30);
      const fall = h * (0.58 + Math.random() * 0.35);
      piece.style.setProperty('--c', colors[i % colors.length]);
      piece.style.setProperty('--dx', `${dx.toFixed(0)}px`);
      piece.style.setProperty('--lift', `${lift.toFixed(0)}px`);
      piece.style.setProperty('--fall', `${fall.toFixed(0)}px`);
      piece.style.setProperty('--rot', `${((Math.random() * 2 - 1) * 420).toFixed(0)}deg`);
      piece.style.setProperty('--dur', `${(0.95 + Math.random() * 0.6).toFixed(2)}s`);
      piece.style.setProperty('--delay', `${(Math.random() * 0.1).toFixed(2)}s`);
      frag.appendChild(piece);
    }

    container.appendChild(frag);
    window.setTimeout(() => {
      if (container.dataset.burst === id) container.innerHTML = '';
    }, 2300);
  }

  /* ────────────────────────────────────────────────────────────
     Round flow
     ──────────────────────────────────────────────────────────── */

  function answerPromptText() {
    if (stage === 1) return 'Now tap the drum to match! Then press Done!';
    if (stage === 2) return 'Tap the drum and count out loud! Then press Done!';
    return 'Tap along, count out loud, and watch the numbers pop! Then press Done!';
  }

  function enterAnswerState() {
    playState = 'answer';
    taps = 0;
    if (stage === 3) showNumeral(false);
    updateRoundUI();
    setStatus(answerPromptText(), '');
  }

  async function runPrompt({ slow = false } = {}) {
    cancelPending();
    const myCue = cueId;
    const myStage = stage;
    const count = targetCount;

    playState = 'prompt';
    taps = 0;
    showNumeral(false);
    setNumeralValue('');
    setStatus('Shhh… listen to Chinnu’s beat!', '');
    updateRoundUI();

    try {
      await engine.ready();
    } catch (err) {
      console.warn(err);
    }
    if (myCue !== cueId) return;

    await sleep(420);
    if (myCue !== cueId) return;

    const interval = slow ? (myStage === 1 ? 860 : 1020) : myStage === 1 ? 600 : 760;
    const wordLead = 110;

    for (let i = 1; i <= count; i += 1) {
      if (myCue !== cueId) return;

      engine.playBeat();

      if (myStage === 3) {
        setNumeralValue(i);
        showNumeral(true);
      }
      pulseBeatUI(myStage === 3);

      if (myStage >= 2) {
        await sleep(wordLead);
        if (myCue !== cueId) return;

        const spoken = await engine.speak(`number-${i}`);
        if (myCue !== cueId) return;

        const rest = Math.max(interval - wordLead, spoken * 1000 + 80);
        await sleep(rest);
      } else {
        await sleep(interval);
      }
    }

    if (myCue !== cueId) return;
    await sleep(myStage === 1 ? 220 : 100);
    if (myCue !== cueId) return;
    enterAnswerState();
  }

  function startRound() {
    targetCount = rounds[roundIndex];
    misses = 0;
    taps = 0;
    playState = 'idle';
    setNumeralValue('');
    showNumeral(false);
    renderDots();
    setStatus('Listen…', '');
    updateRoundUI();
    runPrompt({ slow: false });
  }

  function startStage(stageNumber) {
    const nextStage = Number(stageNumber);
    if (!STAGES[nextStage]) return;

    cancelPending();

    stage = nextStage;
    rounds = buildRounds(stage);
    roundIndex = 0;
    targetCount = rounds[0];
    misses = 0;
    taps = 0;
    playState = 'idle';

    playScreen.dataset.stage = String(stage);
    setNumeralValue('');
    stagePill.innerHTML = stagePillMarkup(stage);
    showNumeral(false);
    renderDots();
    setStatus('Listen…', '');
    updateRoundUI();

    setScreen('play');

    // Called synchronously inside the click/tap gesture so audio can start.
    engine.unlock();

    startRound();
  }

  function goMenu() {
    cancelPending();
    playState = 'idle';
    partyState = 'idle';
    getState = 'idle';
    stopAankhWalk();
    aankhState = 'idle';
    aankhPendingPick = null;
    cancelBazaarDrag();
    bazaarPendingId = null;
    bazaarState = 'idle';
    tellState = 'idle';
    chartToken += 1;
    chartState = 'idle';
    playScreen.dataset.state = 'idle';
    partyScreen.dataset.state = 'idle';
    getScreen.dataset.state = 'idle';
    aankhScreen.dataset.state = 'idle';
    bazaarScreen.dataset.state = 'idle';
    tellScreen.dataset.state = 'idle';
    chartScreen.dataset.state = 'idle';
    getObjectsEl.classList.remove('is-locked');
    playMascot.dataset.mood = 'idle';
    setScreen('menu');
  }

  function handleCorrect() {
    cancelPending();
    const myCue = cueId;

    playState = 'celebrate';
    updateRoundUI();
    setStatus(STAGES[stage].celebrate(targetCount), 'celebrate');
    if (stage === 3) {
      setNumeralValue(targetCount);
      showNumeral(true);
      pulseClass(numeralCard, 'is-beat', 280);
    }

    const reward = awardRoundReward({ clean: misses === 0 });
    showRewardPop(playRewardPop, reward);

    engine.playSuccess();
    spawnConfetti(playConfetti, 36);

    const praiseKey = stage === 1 ? 'praise-yay' : `praise-${targetCount}`;
    engine.speak(praiseKey, { delay: 0.42 }).catch(() => {});

    const autoAdvanceMs = stage === 1 ? 6200 : 6600;
    (async () => {
      await sleep(autoAdvanceMs);
      if (myCue === cueId && playState === 'celebrate') goNext();
    })();
  }

  function handleWrong() {
    misses += 1;
    cancelPending();
    const myCue = cueId;

    playState = 'feedback';
    showNumeral(false);
    updateRoundUI();
    setStatus('Oopsie, almost! Come on, listen once more!', 'retry');
    engine.playSoftNo();

    (async () => {
      const duration = await engine.speak('try-again');
      if (myCue !== cueId) return;
      await sleep(duration * 1000 + 180);
      if (myCue !== cueId) return;
      runPrompt({ slow: true });
    })();
  }

  function goNext() {
    if (currentScreen !== 'play' || playState !== 'celebrate') return;
    cancelPending();
    if (roundIndex >= rounds.length - 1) {
      showDone();
      return;
    }
    roundIndex += 1;
    startRound();
  }

  function showDone() {
    cancelPending();
    playState = 'idle';
    playScreen.dataset.state = 'idle';

    const cfg = STAGES[stage];
    doneMode = 'stage';
    doneEyebrow.textContent = 'Stage complete';
    doneTitle.textContent = 'Super job!';
    doneSub.textContent = cfg.doneSub;
    replayBtn.textContent = 'Play this stage again';
    doneStars.innerHTML = Array.from(
      { length: ROUNDS_PER_STAGE },
      (_, i) =>
        `<span class="done-star" style="--i:${i}">${ICONS.star}</span>`
    ).join('');

    if (stage < 3) {
      nextStageBtn.hidden = false;
      nextStageBtn.innerHTML = `<span>Try the next stage</span>${ICONS.arrow}`;
      nextStageBtn.className = 'btn btn--primary';
      replayBtn.hidden = false;
      replayBtn.className = 'btn btn--secondary';
    } else {
      nextStageBtn.hidden = true;
      replayBtn.hidden = false;
      replayBtn.className = 'btn btn--primary';
    }

    doneMascot.dataset.mood = 'idle';
    void doneMascot.offsetWidth;
    doneMascot.dataset.mood = 'happy';

    setScreen('done');

    window.setTimeout(() => {
      if (currentScreen !== 'done' || doneMode !== 'stage') return;
      engine.playDoneJingle();
      engine.speak('done', { delay: 1.25 }).catch(() => {});
      spawnConfetti(doneConfetti, 54);
    }, 180);
  }


  /* ────────────────────────────────────────────────────────────
     Birthday party sharing game
     ──────────────────────────────────────────────────────────── */

  function renderPromoArt() {
    promoFriendsEl.innerHTML = ['bunny', 'bear', 'cat']
      .map(
        (id) =>
          `<span class="promo-friend">${friendSVG(id)}<span class="promo-friend__hat">${itemSVG('hat')}</span></span>`
      )
      .join('');
  }

  function guestCardHTML(friend, index, item) {
    return `
      <button class="guest-card is-entering" type="button" data-index="${index}" style="--i:${index}" aria-label="Give one ${partyRound.itemName} to ${friend.name}">
        <span class="guest-card__bubble" aria-hidden="true">Thanks!</span>
        <span class="guest-card__friend">${friendSVG(friend.id)}</span>
        <span class="guest-card__name">${friend.name}</span>
        <span class="guest-card__plate" aria-hidden="true"><span class="guest-card__gift">${itemSVG(item)}</span></span>
        <span class="guest-card__check" aria-hidden="true">${ICONS.check}</span>
      </button>`;
  }

  function renderPartyDots() {
    partyDots.innerHTML = PARTY_ROUNDS.map((_, index) => {
      const cls =
        index < partyRoundIndex
          ? 'round-dot is-done'
          : index === partyRoundIndex
            ? 'round-dot is-current'
            : 'round-dot';
      return `<span class="${cls}"></span>`;
    }).join('');
    partyDots.setAttribute(
      'aria-label',
      `Party activity ${partyRoundIndex + 1} of ${PARTY_ROUNDS.length}`
    );
  }

  function renderPartyRound() {
    partyRound = PARTY_ROUNDS[partyRoundIndex];
    partyFriends = FRIENDS.slice(0, partyRound.guests);
    partyServed = new Array(partyRound.guests).fill(false);
    partyMistakes = 0;

    partyGuestsEl.style.setProperty('--guests', String(partyRound.guests));
    partyGuestsEl.dataset.count = String(partyRound.guests);
    partyGuestsEl.classList.remove('is-celebrating');
    partyGuestsEl.innerHTML = partyFriends
      .map((friend, index) => guestCardHTML(friend, index, partyRound.item))
      .join('');

    partyTrayPile.innerHTML = [0, 1, 2].map(() => itemSVG(partyRound.item)).join('');
    partyTrayEl.classList.remove('is-giving');
    partyCountBadge.hidden = true;
    partyCountBadge.textContent = '';
    partyNextBtn.hidden = true;
    setPartyStatus(partyRound.giveText, '');
    renderPartyDots();

    partyFriends.forEach((_, index) => {
      window.setTimeout(() => {
        const card = partyGuestsEl.querySelector(`.guest-card[data-index="${index}"]`);
        if (card) card.classList.remove('is-entering');
      }, 640 + index * 70);
    });
  }

  function updatePartyHint() {
    const hintIndex = partyState === 'play' ? partyServed.indexOf(false) : -1;
    partyGuestsEl.querySelectorAll('.guest-card').forEach((card, index) => {
      card.classList.toggle('is-hint', index === hintIndex);
    });
  }

  function updatePartyUI() {
    partyScreen.dataset.state = partyState;
    updatePartyHint();
    partyGuestsEl.classList.toggle('is-celebrating', partyState === 'celebrate');

    const showListen = partyState === 'play' || partyState === 'intro';
    partyListenBtn.hidden = !showListen;
    partyListenBtn.setAttribute('aria-disabled', String(partyState !== 'play'));
    partyNextBtn.hidden = partyState !== 'celebrate';
    if (partyState !== 'celebrate') partyRewardPop.hidden = true;
  }

  function flashPartyStatus(text, ms = 2400) {
    const myCue = cueId;
    setPartyStatus(text, 'retry');
    (async () => {
      await sleep(ms);
      if (myCue === cueId && partyState === 'play' && currentScreen === 'party') {
        setPartyStatus(partyRound.playText, '');
      }
    })();
  }

  async function runPartyRound() {
    cancelPending();
    const myCue = cueId;

    partyState = 'intro';
    renderPartyRound();
    updatePartyUI();
    setPartyStatus(partyRound.giveText, '');

    try {
      await engine.ready();
    } catch (err) {
      console.warn(err);
    }
    if (myCue !== cueId) return;

    await sleep(420);
    if (myCue !== cueId) return;

    const duration = await engine.speak(partyRound.instructionKey);
    if (myCue !== cueId) return;

    await sleep(duration * 1000 + 120);
    if (myCue !== cueId) return;

    partyState = 'play';
    setPartyStatus(partyRound.playText, '');
    updatePartyUI();
  }

  async function replayPartyInstruction() {
    if (currentScreen !== 'party' || partyState !== 'play') return;
    const myCue = cueId;

    partyState = 'intro';
    setPartyStatus(partyRound.giveText, '');
    updatePartyUI();

    const duration = await engine.speak(partyRound.instructionKey);
    if (myCue !== cueId) return;

    await sleep(duration * 1000 + 120);
    if (myCue !== cueId || partyState !== 'intro') return;

    partyState = 'play';
    setPartyStatus(partyRound.playText, '');
    updatePartyUI();
  }

  function flyGiftTo(index) {
    if (REDUCED_MOTION.matches) return;

    const card = partyGuestsEl.querySelector(`.guest-card[data-index="${index}"]`);
    const plate = card && card.querySelector('.guest-card__plate');
    if (!plate) return;

    const from = partyTrayPile.getBoundingClientRect();
    const to = plate.getBoundingClientRect();
    if (!from.width || !to.width) return;

    const size = Math.min(76, Math.max(42, to.width * 0.78));
    const fly = document.createElement('span');
    fly.className = 'flying-gift';
    fly.innerHTML = itemSVG(partyRound.item);
    fly.style.width = `${size}px`;
    fly.style.left = `${from.left + from.width / 2}px`;
    fly.style.top = `${from.top + from.height / 2}px`;
    partyFlyLayer.appendChild(fly);

    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);

    if (typeof fly.animate === 'function') {
      const animation = fly.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0.9) rotate(-8deg)', opacity: 0.95 },
          {
            transform: `translate(calc(-50% + ${(dx * 0.5).toFixed(1)}px), calc(-50% + ${(dy * 0.5 - 46).toFixed(1)}px)) scale(1.18) rotate(10deg)`,
            opacity: 1,
            offset: 0.55,
          },
          {
            transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) scale(0.58) rotate(0deg)`,
            opacity: 0.9,
          },
        ],
        { duration: 480, easing: 'cubic-bezier(0.25, 0.8, 0.35, 1)' }
      );
      animation.onfinish = () => fly.remove();
      animation.oncancel = () => fly.remove();
      window.setTimeout(() => fly.remove(), 820);
    } else {
      fly.remove();
    }
  }

  function partyGive(index) {
    if (currentScreen !== 'party' || partyState !== 'play') return;
    if (!Number.isInteger(index) || !partyFriends[index]) return;

    const card = partyGuestsEl.querySelector(`.guest-card[data-index="${index}"]`);
    if (!card) return;

    if (partyServed[index]) {
      partyMistakes += 1;
      pulseClass(card, 'is-already', 460);
      engine.playBoop();
      engine.speak('party-already').catch(() => {});
      flashPartyStatus('Oopsie! This friend already has one. Find an empty plate!', 2600);
      return;
    }

    partyServed[index] = true;
    card.classList.add('is-served');
    card.classList.remove('is-hint');
    card.setAttribute('aria-label', `${partyFriends[index].name} has a ${partyRound.itemName}`);
    pulseClass(card, 'is-given', 540);
    pulseClass(card, 'show-bubble', 1150);
    flyGiftTo(index);
    pulseClass(partyTrayEl, 'is-giving', 280);

    engine.playGiftChime();
    engine.speak('party-thanks').catch(() => {});
    setPartyStatus(partyRound.playText, '');
    updatePartyHint();

    if (partyServed.every(Boolean)) partyAllServed();
  }

  function partyAllServed() {
    if (partyState !== 'play') return;

    partyState = 'counting';
    updatePartyUI();
    setPartyStatus('Come on, let’s count them together!', '');
    const myCue = cueId;

    (async () => {
      await sleep(480);
      if (myCue !== cueId) return;

      for (let i = 1; i <= partyRound.guests; i += 1) {
        if (myCue !== cueId || partyState !== 'counting') return;

        partyGuestsEl
          .querySelectorAll('.guest-card.is-counting')
          .forEach((card) => card.classList.remove('is-counting'));
        const card = partyGuestsEl.querySelector(`.guest-card[data-index="${i - 1}"]`);
        if (card) card.classList.add('is-counting');

        partyCountBadge.hidden = false;
        partyCountBadge.textContent = String(i);
        pulseClass(partyCountBadge, 'is-pop', 430);

        engine.playCountTone(i);
        const spoken = await engine.speak(`number-${i}`);
        if (myCue !== cueId || partyState !== 'counting') return;
        await sleep(Math.max(560, spoken * 1000 + 300));
      }

      if (myCue !== cueId) return;

      partyGuestsEl
        .querySelectorAll('.guest-card.is-counting')
        .forEach((card) => card.classList.remove('is-counting'));

      partyState = 'celebrate';
      updatePartyUI();
      setPartyStatus(partyRound.doneText, 'celebrate');

      const reward = awardRoundReward({ clean: partyMistakes === 0 });
      showRewardPop(partyRewardPop, reward);

      engine.playSuccess();
      spawnConfetti(partyConfetti, 46);
      engine.speak('party-everyone', { delay: 0.42 }).catch(() => {});

      await sleep(6800);
      if (myCue === cueId && partyState === 'celebrate' && currentScreen === 'party') partyNext();
    })();
  }

  function startParty() {
    cancelPending();
    PARTY_ROUNDS = buildPartyRounds();
    partyRoundIndex = 0;
    partyState = 'idle';
    partyGuestsEl.classList.remove('is-celebrating');
    partyScreen.dataset.state = 'intro';
    setScreen('party');
    engine.unlock();
    runPartyRound();
  }

  function partyNext() {
    if (currentScreen !== 'party' || partyState !== 'celebrate') return;
    cancelPending();
    if (partyRoundIndex >= PARTY_ROUNDS.length - 1) {
      showPartyDone();
      return;
    }
    partyRoundIndex += 1;
    runPartyRound();
  }

  function showPartyDone() {
    cancelPending();
    partyState = 'idle';
    partyScreen.dataset.state = 'idle';
    partyGuestsEl.classList.remove('is-celebrating');

    doneMode = 'party';
    doneEyebrow.textContent = 'Activity complete';
    doneTitle.textContent = 'Party Ready!';
    doneSub.textContent =
      'Wow! Every friend got one — that’s such kind sharing. Chinnu’s birthday party is ready!';
    replayBtn.textContent = 'Play the birthday party again';
    nextStageBtn.hidden = true;
    replayBtn.hidden = false;
    replayBtn.className = 'btn btn--primary';
    doneStars.innerHTML = Array.from(
      { length: ROUNDS_PER_STAGE },
      (_, i) => `<span class="done-star" style="--i:${i}">${ICONS.star}</span>`
    ).join('');

    doneMascot.dataset.mood = 'idle';
    void doneMascot.offsetWidth;
    doneMascot.dataset.mood = 'happy';

    setScreen('done');

    window.setTimeout(() => {
      if (currentScreen !== 'done' || doneMode !== 'party') return;
      engine.playDoneJingle();
      engine.speak('party-done', { delay: 1.25 }).catch(() => {});
      spawnConfetti(doneConfetti, 54);
    }, 180);
  }


  /* ────────────────────────────────────────────────────────────
     Mummy's Tokri: listen, find the object, pick exactly that many
     ──────────────────────────────────────────────────────────── */

  function renderGetPromoArt() {
    getPromoArtEl.innerHTML = `
      <span class="get-promo-request"><span class="get-promo-num">3</span>${objectSVG('mango')}</span>
      <span class="get-promo-basket">${objectSVG('mango')}${objectSVG('mango')}${objectSVG('mango')}</span>`;
  }

  function buildGetObjects(round) {
    const list = [];
    Object.entries(round.table).forEach(([type, count]) => {
      for (let i = 0; i < count; i += 1) list.push({ type });
    });
    return shuffle(list);
  }

  function setGetStatus(text, tone = '') {
    getStatus.textContent = text;
    if (tone) getStatus.dataset.tone = tone;
    else delete getStatus.dataset.tone;
  }

  function renderGetDots() {
    getDots.innerHTML = GET_ROUNDS.map((_, index) => {
      const cls =
        index < getRoundIndex
          ? 'round-dot is-done'
          : index === getRoundIndex
            ? 'round-dot is-current'
            : 'round-dot';
      return `<span class="${cls}"></span>`;
    }).join('');
    getDots.setAttribute('aria-label', `Activity progress, round ${getRoundIndex + 1} of ${GET_ROUNDS.length}`);
  }

  function updateGetUI() {
    getScreen.dataset.state = getState;
    const canPick = getState === 'play';

    getObjectsEl.classList.toggle('is-locked', !canPick);
    getDoneBtn.hidden = getState === 'celebrate';
    getDoneBtn.disabled = !(canPick && getPicks.length > 0);
    getListenBtn.hidden = !(getState === 'play' || getState === 'intro');
    getListenBtn.setAttribute('aria-disabled', String(getState !== 'play'));
    getNextBtn.hidden = getState !== 'celebrate';
    if (getState !== 'celebrate') getRewardPop.hidden = true;
  }

  function renderGetRound() {
    getRound = GET_ROUNDS[getRoundIndex];
    getObjects = buildGetObjects(getRound);
    getPicks = [];

    getObjectsEl.classList.remove('is-locked');
    getObjectsEl.innerHTML = getObjects
      .map(
        (obj, index) =>
          `<button class="get-object is-entering" type="button" data-index="${index}" data-type="${obj.type}" style="--i:${index}" aria-label="${OBJECT_NAMES[obj.type].label}">${objectSVG(obj.type)}</button>`
      )
      .join('');

    getObjects.forEach((_, index) => {
      window.setTimeout(() => {
        const btn = getObjectsEl.querySelector(`.get-object[data-index="${index}"]`);
        if (btn) btn.classList.remove('is-entering');
      }, 620 + index * 35);
    });

    getBasketItemsEl.innerHTML = '';
    getBasketBadge.textContent = '0';
    getBasketBadge.classList.remove('is-pop');
    getTargetNum.textContent = String(getRound.target);
    getTargetIcon.innerHTML = objectSVG(getRound.object);
    setGetStatus(getRound.requestText, '');
    renderGetDots();
  }

  async function runGetRound({ resetMistakes = false } = {}) {
    cancelPending();
    const myCue = cueId;

    if (resetMistakes) getMistakes = 0;
    getState = 'intro';
    getPicks = [];
    renderGetRound();
    updateGetUI();

    try {
      await engine.ready();
    } catch (err) {
      console.warn(err);
    }
    if (myCue !== cueId) return;

    await sleep(420);
    if (myCue !== cueId) return;

    const duration = await engine.speak(getRound.requestKey);
    if (myCue !== cueId) return;

    await sleep(duration * 1000 + 120);
    if (myCue !== cueId) return;

    getState = 'play';
    updateGetUI();
  }

  async function replayGetRequest() {
    if (currentScreen !== 'get' || getState !== 'play') return;
    const myCue = cueId;

    getState = 'intro';
    setGetStatus(getRound.requestText, '');
    updateGetUI();

    const duration = await engine.speak(getRound.requestKey);
    if (myCue !== cueId) return;

    await sleep(duration * 1000 + 120);
    if (myCue !== cueId || getState !== 'intro') return;

    getState = 'play';
    updateGetUI();
  }

  function flashGetStatus(text, ms = 2400) {
    const myCue = cueId;
    setGetStatus(text, 'retry');
    (async () => {
      await sleep(ms);
      if (myCue === cueId && getState === 'play' && currentScreen === 'get') {
        setGetStatus(getRound.requestText, '');
      }
    })();
  }

  function flyGetObject(btn, type) {
    if (REDUCED_MOTION.matches) return;

    const from = btn.getBoundingClientRect();
    const to = getBasketEl.getBoundingClientRect();
    if (!from.width || !to.width) return;

    const size = Math.min(66, Math.max(36, from.width * 0.78));
    const fly = document.createElement('span');
    fly.className = 'flying-gift';
    fly.innerHTML = objectSVG(type);
    fly.style.width = `${size}px`;
    fly.style.left = `${from.left + from.width / 2}px`;
    fly.style.top = `${from.top + from.height / 2}px`;
    getFlyLayer.appendChild(fly);

    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);

    if (typeof fly.animate === 'function') {
      const animation = fly.animate(
        [
          { transform: 'translate(-50%, -50%) scale(1) rotate(-6deg)', opacity: 1 },
          {
            transform: `translate(calc(-50% + ${(dx * 0.5).toFixed(1)}px), calc(-50% + ${(dy * 0.5 - 52).toFixed(1)}px)) scale(1.14) rotate(10deg)`,
            opacity: 1,
            offset: 0.55,
          },
          {
            transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) scale(0.62) rotate(0deg)`,
            opacity: 0.92,
          },
        ],
        { duration: 460, easing: 'cubic-bezier(0.25, 0.8, 0.35, 1)' }
      );
      animation.onfinish = () => fly.remove();
      animation.oncancel = () => fly.remove();
      window.setTimeout(() => fly.remove(), 800);
    } else {
      fly.remove();
    }
  }

  function getPick(index) {
    if (currentScreen !== 'get' || getState !== 'play') return;

    const obj = getObjects[index];
    if (!obj) return;
    const btn = getObjectsEl.querySelector(`.get-object[data-index="${index}"]`);
    if (!btn || btn.disabled) return;

    if (obj.type !== getRound.object) {
      getMistakes += 1;
      pulseClass(btn, 'is-wrong-pick', 460);
      engine.playBoop();
      engine.speak(getRound.wrongKey).catch(() => {});
      flashGetStatus(
        `Oops! That's a ${OBJECT_NAMES[obj.type].singular}. We need ${OBJECT_NAMES[getRound.object].plural}!`,
        2500
      );
      return;
    }

    getPicks.push({ index, type: obj.type });
    btn.classList.add('is-picked');
    btn.disabled = true;
    flyGetObject(btn, obj.type);

    const item = document.createElement('span');
    item.className = 'get-basket__item is-new';
    item.innerHTML = objectSVG(obj.type);
    getBasketItemsEl.appendChild(item);

    const count = getPicks.length;
    getBasketBadge.textContent = String(count);
    pulseClass(getBasketBadge, 'is-pop', 400);

    setGetStatus(getRound.requestText, '');
    engine.playGiftChime();
    if (count <= 10) engine.speak(`number-${count}`).catch(() => {});
    updateGetUI();
  }

  function getSuccess() {
    cancelPending();
    const myCue = cueId;

    getState = 'celebrate';
    updateGetUI();
    setGetStatus(getRound.doneText, 'celebrate');

    const reward = awardRoundReward({ clean: getMistakes === 0 });
    showRewardPop(getRewardPop, reward);

    engine.playSuccess();
    spawnConfetti(getConfetti, 46);
    engine.speak(`praise-${getRound.target}`, { delay: 0.42 }).catch(() => {});

    (async () => {
      await sleep(6800);
      if (myCue === cueId && getState === 'celebrate' && currentScreen === 'get') getNext();
    })();
  }

  function getDone() {
    if (currentScreen !== 'get' || getState !== 'play' || getPicks.length === 0) return;

    if (getPicks.length === getRound.target) {
      getSuccess();
      return;
    }

    getMistakes += 1;
    cancelPending();
    const myCue = cueId;
    const tooMany = getPicks.length > getRound.target;
    const numberWord = NUMBER_WORDS[getRound.target];
    const plural = OBJECT_NAMES[getRound.object].plural;

    getState = 'feedback';
    updateGetUI();
    setGetStatus(
      tooMany
        ? `Whoa, too many! We only need ${numberWord} ${plural}!`
        : `Almost! We need ${numberWord} ${plural}. Come on, try again!`,
      'retry'
    );
    engine.playSoftNo();

    (async () => {
      const duration = await engine.speak(tooMany ? 'get-many' : 'get-few');
      if (myCue !== cueId) return;
      await sleep(duration * 1000 + 180);
      if (myCue !== cueId) return;
      runGetRound({ resetMistakes: false });
    })();
  }

  function startGet() {
    cancelPending();
    GET_ROUNDS = buildGetRounds();
    getRoundIndex = 0;
    getState = 'idle';
    getMistakes = 0;
    getObjectsEl.classList.remove('is-locked');
    getScreen.dataset.state = 'intro';
    setScreen('get');
    engine.unlock();
    runGetRound({ resetMistakes: true });
  }

  function getNext() {
    if (currentScreen !== 'get' || getState !== 'celebrate') return;
    cancelPending();
    if (getRoundIndex >= GET_ROUNDS.length - 1) {
      showGetDone();
      return;
    }
    getRoundIndex += 1;
    runGetRound({ resetMistakes: true });
  }

  function showGetDone() {
    cancelPending();
    getState = 'idle';
    getScreen.dataset.state = 'idle';
    getObjectsEl.classList.remove('is-locked');

    doneMode = 'get';
    doneEyebrow.textContent = 'Activity complete';
    doneTitle.textContent = 'Basket Full!';
    doneSub.textContent =
      'Wow! You listened, found the right things, and counted them all — what a helping star!';
    replayBtn.textContent = "Play Mummy's Tokri again";
    nextStageBtn.hidden = true;
    replayBtn.hidden = false;
    replayBtn.className = 'btn btn--primary';
    doneStars.innerHTML = Array.from(
      { length: ROUNDS_PER_STAGE },
      (_, i) => `<span class="done-star" style="--i:${i}">${ICONS.star}</span>`
    ).join('');

    doneMascot.dataset.mood = 'idle';
    void doneMascot.offsetWidth;
    doneMascot.dataset.mood = 'happy';

    setScreen('done');

    window.setTimeout(() => {
      if (currentScreen !== 'done' || doneMode !== 'get') return;
      engine.playDoneJingle();
      engine.speak('get-done', { delay: 1.25 }).catch(() => {});
      spawnConfetti(doneConfetti, 54);
    }, 180);
  }


  /* ────────────────────────────────────────────────────────────
     Aankh Micholi: drag Chinnu around the garden, find the things
     Mummy asked for, bring them back, and give them to her one by one
     while the child says the numbers aloud (no counting audio).
     ──────────────────────────────────────────────────────────── */

  function renderAankhPromoArt() {
    aankhPromoArtEl.innerHTML = `
      <span class="am-promo-ammi">${ammiFigureSVG()}</span>
      <span class="am-promo-items">${objectSVG('laddoo')}${objectSVG('mango')}${objectSVG('marble')}</span>
      <span class="am-promo-kid">${childFigureSVG()}</span>`;
  }

  function setAankhStatus(text, tone = '') {
    aankhStatus.textContent = text;
    if (tone) aankhStatus.dataset.tone = tone;
    else delete aankhStatus.dataset.tone;
  }

  function aankhHandoverText() {
    return 'Yay! Give them to Mummy one by one — say each number out loud!';
  }

  function aankhLeftPicks() {
    return aankhPicks.filter((pick) => !pick.given);
  }

  function renderAankhDots() {
    aankhDots.innerHTML = AANKH_ROUNDS.map((_, index) => {
      const cls =
        index < aankhRoundIndex
          ? 'round-dot is-done'
          : index === aankhRoundIndex
            ? 'round-dot is-current'
            : 'round-dot';
      return `<span class="${cls}"></span>`;
    }).join('');
    aankhDots.setAttribute(
      'aria-label',
      `Activity progress, round ${aankhRoundIndex + 1} of ${AANKH_ROUNDS.length}`
    );
  }

  function flashAankhStatus(text, ms = 2300, tone = '') {
    const myCue = cueId;
    aankhFlashId += 1;
    const myFlash = aankhFlashId;
    setAankhStatus(text, tone);
    (async () => {
      await sleep(ms);
      if (
        myFlash === aankhFlashId &&
        myCue === cueId &&
        currentScreen === 'aankh' &&
        aankhState === 'seek'
      ) {
        const left = aankhLeftPicks().length;
        setAankhStatus(
          aankhNearAmma && left > 0 ? aankhHandoverText() : aankhRound.requestText,
          ''
        );
      }
    })();
  }

  function stopAankhWalk() {
    aankhDragging = false;
    if (aankhWalkFrame) cancelAnimationFrame(aankhWalkFrame);
    aankhWalkFrame = null;
    aankhPlayerEl.classList.remove('is-walking', 'is-dragging');
  }

  function aankhSetPlayer(x, y) {
    aankhPlayerEl.style.left = `${x}%`;
    aankhPlayerEl.style.top = `${y}%`;
  }

  function aankhUpdateNearAmma() {
    if (currentScreen !== 'aankh' || aankhState !== 'seek') {
      aankhNearAmma = false;
      return;
    }
    const pr = aankhPlayerEl.getBoundingClientRect();
    if (!pr.width) return;
    const px = pr.left + pr.width / 2;
    const py = pr.top + pr.height / 2;
    const margin = Math.max(32, pr.width * 0.55);
    const zones = [
      aankhAmmaEl.getBoundingClientRect(),
      aankhAmmaTokriEl.getBoundingClientRect(),
    ];
    const near = zones.some(
      (z) =>
        px >= z.left - margin &&
        px <= z.right + margin &&
        py >= z.top - margin &&
        py <= z.bottom + margin
    );
    if (near === aankhNearAmma) return;
    aankhNearAmma = near;
    aankhOnNearChange();
  }

  function aankhOnNearChange() {
    if (currentScreen !== 'aankh' || aankhState !== 'seek') return;
    aankhFlashId += 1;
    const left = aankhLeftPicks().length;
    if (aankhNearAmma && left > 0) {
      setAankhStatus(aankhHandoverText(), '');
      if (!aankhAnnouncedReturn) {
        aankhAnnouncedReturn = true;
        engine.speak('aankh-return').catch(() => {});
      }
    } else if (!aankhNearAmma) {
      setAankhStatus(aankhRound.requestText, '');
    }
    updateAankhUI();
  }

  function aankhFlyItem(fromRect, type, targetEl) {
    if (REDUCED_MOTION.matches || !fromRect.width) return;
    const to = targetEl.getBoundingClientRect();
    if (!to.width) return;

    const size = Math.min(60, Math.max(32, Math.min(fromRect.width, fromRect.height) * 0.9));
    const fly = document.createElement('span');
    fly.className = 'flying-gift';
    fly.innerHTML = objectSVG(type);
    fly.style.width = `${size}px`;
    fly.style.left = `${fromRect.left + fromRect.width / 2}px`;
    fly.style.top = `${fromRect.top + fromRect.height / 2}px`;
    aankhFlyLayer.appendChild(fly);

    const dx = to.left + to.width / 2 - (fromRect.left + fromRect.width / 2);
    const dy = to.top + to.height / 2 - (fromRect.top + fromRect.height / 2);

    if (typeof fly.animate === 'function') {
      const animation = fly.animate(
        [
          { transform: 'translate(-50%, -50%) scale(1) rotate(-6deg)', opacity: 1 },
          {
            transform: `translate(calc(-50% + ${(dx * 0.5).toFixed(1)}px), calc(-50% + ${(dy * 0.5 - 44).toFixed(1)}px)) scale(1.16) rotate(10deg)`,
            opacity: 1,
            offset: 0.55,
          },
          {
            transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) scale(0.62) rotate(0deg)`,
            opacity: 0.92,
          },
        ],
        { duration: 430, easing: 'cubic-bezier(0.25, 0.8, 0.35, 1)' }
      );
      animation.onfinish = () => fly.remove();
      animation.oncancel = () => fly.remove();
      window.setTimeout(() => fly.remove(), 760);
    } else {
      fly.remove();
    }
  }

  function aankhAddMyItem(pickIndex, type) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'am-tokri__item is-new';
    item.dataset.pick = String(pickIndex);
    item.setAttribute('aria-label', `Give this ${OBJECT_NAMES[type].singular} to Mummy`);
    item.innerHTML = objectSVG(type);
    aankhMyTokriEl.appendChild(item);
    aankhMyEmptyEl.hidden = true;
    pulseClass(item, 'is-new', 360);
    return item;
  }

  function aankhCollect(obj, objEl) {
    obj.picked = true;
    objEl.classList.add('is-picked');
    pulseClass(objEl, 'is-collected-pop', 420);

    const pickIndex = aankhPicks.length;
    aankhPicks.push({ oid: obj.oid, type: obj.type, given: false, count: 0 });

    aankhFlyItem(objEl.getBoundingClientRect(), obj.type, aankhMyTokriEl);
    aankhAddMyItem(pickIndex, obj.type);

    engine.playGiftChime();
    flashAankhStatus(`Ooh, found a ${OBJECT_NAMES[obj.type].singular}! Pop it in your basket!`, 1200, '');
    updateAankhUI();
  }

  function aankhCheckPickups(now) {
    if (aankhState !== 'seek' || !aankhObjects.length) return;
    const rect = aankhSceneEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = rect.left + (aankhPos.x / 100) * rect.width;
    const py = rect.top + (aankhPos.y / 100) * rect.height;
    const playerW = aankhPlayerEl.getBoundingClientRect().width || 60;

    let nearest = null;
    let nearestEl = null;
    let nearestDist = Infinity;

    for (const obj of aankhObjects) {
      if (obj.picked) continue;
      const el = aankhObjectsEl.querySelector(`.am-object[data-oid="${obj.oid}"]`);
      if (!el) continue;
      const or = el.getBoundingClientRect();
      const ox = or.left + or.width / 2;
      const oy = or.top + or.height / 2;
      const threshold = playerW * 0.27 + or.width * 0.33;
      const dist = Math.hypot(px - ox, py - oy);
      if (dist <= threshold && dist < nearestDist) {
        nearest = obj;
        nearestEl = el;
        nearestDist = dist;
      }
    }

    if (!nearest) return;

    if (nearest.type === aankhRound.object) {
      aankhCollect(nearest, nearestEl);
    } else if (now - (nearest.lastWrong || 0) > 1500) {
      nearest.lastWrong = now;
      aankhMistakes += 1;
      pulseClass(nearestEl, 'is-wrong', 480);
      engine.playBoop();
      engine.speak(aankhRound.wrongKey).catch(() => {});
      flashAankhStatus(
        `Oops! That's a ${OBJECT_NAMES[nearest.type].singular}. We need ${OBJECT_NAMES[aankhRound.object].plural}!`,
        2400,
        'retry'
      );
    }
  }

  function aankhStep(now) {
    aankhWalkFrame = null;
    if (currentScreen !== 'aankh' || aankhState !== 'seek') {
      stopAankhWalk();
      return;
    }
    const rect = aankhSceneEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - aankhLastFrame) / 1000));
    aankhLastFrame = now;
    const dxPx = ((aankhTargetPos.x - aankhPos.x) / 100) * rect.width;
    const dyPx = ((aankhTargetPos.y - aankhPos.y) / 100) * rect.height;
    const dist = Math.hypot(dxPx, dyPx);

    if (dist > 0.8) {
      const speed = 600;
      const stepPx = Math.min(dist, speed * dt);
      aankhPos.x += ((dxPx / dist) * stepPx / rect.width) * 100;
      aankhPos.y += ((dyPx / dist) * stepPx / rect.height) * 100;
      aankhPos.x = Math.max(4, Math.min(96, aankhPos.x));
      aankhPos.y = Math.max(10, Math.min(90, aankhPos.y));
      aankhPlayerEl.classList.add('is-walking');
      aankhSetPlayer(aankhPos.x, aankhPos.y);
      aankhWalkFrame = requestAnimationFrame(aankhStep);
      return;
    }

    aankhPlayerEl.classList.remove('is-walking');
    aankhSetPlayer(aankhPos.x, aankhPos.y);
    aankhUpdateNearAmma();
    aankhCheckPickups(now);
  }

  function aankhEnsureWalk() {
    if (aankhWalkFrame == null) {
      aankhLastFrame = performance.now();
      aankhWalkFrame = requestAnimationFrame(aankhStep);
    }
  }

  function aankhPointFromEvent(event) {
    const rect = aankhSceneEl.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    return {
      x: Math.max(4, Math.min(96, x)),
      y: Math.max(10, Math.min(90, y)),
    };
  }

  function aankhPointerDown(event) {
    if (currentScreen !== 'aankh' || aankhState !== 'seek' || aankhPendingPick !== null) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const pt = aankhPointFromEvent(event);
    aankhTargetPos.x = pt.x;
    aankhTargetPos.y = pt.y;
    aankhDragging = true;
    aankhSceneEl.classList.add('has-moved', 'is-dragging');
    aankhPlayerEl.classList.add('is-dragging');
    try {
      aankhSceneEl.setPointerCapture(event.pointerId);
    } catch (err) {
      /* pointer capture is optional */
    }
    event.preventDefault();
    aankhEnsureWalk();
  }

  function aankhPointerMove(event) {
    if (!aankhDragging || aankhState !== 'seek') return;
    const pt = aankhPointFromEvent(event);
    aankhTargetPos.x = pt.x;
    aankhTargetPos.y = pt.y;
    aankhEnsureWalk();
  }

  function aankhPointerUp(event) {
    if (!aankhDragging) return;
    aankhDragging = false;
    aankhSceneEl.classList.remove('is-dragging');
    aankhPlayerEl.classList.remove('is-dragging');
    try {
      aankhSceneEl.releasePointerCapture(event.pointerId);
    } catch (err) {
      /* ignore */
    }
  }

  function aankhKeyDown(event) {
    if (currentScreen !== 'aankh' || aankhState !== 'seek' || aankhPendingPick !== null) return;
    const moves = { ArrowLeft: [-7, 0], ArrowRight: [7, 0], ArrowUp: [0, -7], ArrowDown: [0, 7] };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    aankhTargetPos.x = Math.max(4, Math.min(96, aankhPos.x + move[0]));
    aankhTargetPos.y = Math.max(10, Math.min(90, aankhPos.y + move[1]));
    aankhSceneEl.classList.add('has-moved');
    aankhEnsureWalk();
  }

  function updateAankhUI() {
    aankhScreen.dataset.state = aankhState;
    const left = aankhLeftPicks().length;
    const canGive =
      aankhState === 'seek' && aankhNearAmma && left > 0 && aankhPendingPick === null;

    aankhMyTokriEl.querySelectorAll('.am-tokri__item').forEach((btn) => {
      btn.disabled = !canGive;
      btn.classList.toggle('is-pending', Number(btn.dataset.pick) === aankhPendingPick);
    });
    aankhMyEmptyEl.hidden = left > 0 || aankhGivenCount > 0;
    aankhAmmaEmptyEl.hidden = aankhGivenCount > 0;

    aankhAmmaTokriEl.classList.toggle('is-ready', canGive);
    aankhAmmaEl.classList.toggle(
      'is-calling',
      aankhState === 'seek' && !aankhNearAmma && left > 0 && aankhPicks.length > 0
    );
    aankhAmmaEl.classList.toggle('is-happy', aankhState === 'celebrate');
    aankhPlayerEl.classList.toggle('is-happy', aankhState === 'celebrate');

    aankhListenBtn.hidden = !(aankhState === 'seek' || aankhState === 'intro');
    aankhListenBtn.setAttribute(
      'aria-disabled',
      String(aankhState !== 'seek' || aankhPendingPick !== null)
    );
    aankhNextBtn.hidden = aankhState !== 'celebrate';
    if (aankhState !== 'celebrate') aankhRewardPop.hidden = true;

    aankhCountBadge.hidden = !(
      aankhGivenCount > 0 ||
      aankhState === 'checking' ||
      aankhState === 'celebrate'
    );
    aankhCountBadge.textContent = String(aankhGivenCount);

    let hint = 'Walk Chinnu around the garden and find what Mummy asked for!';
    if (aankhState === 'intro') hint = 'Shhh… listen to Mummy!';
    else if (aankhPendingPick !== null) {
      const nextWord = NUMBER_WORDS[aankhGivenCount + 1] || String(aankhGivenCount + 1);
      hint = `Say “${nextWord}” out loud — then watch it hop to Mummy!`;
    } else if (canGive) hint = 'Tap a thing in My Basket, then say its number out loud to give it to Mummy!';
    else if (aankhState === 'seek' && left > 0) hint = 'Yay! Now walk Chinnu back to Mummy with the basket!';
    else if (aankhState === 'checking' || aankhState === 'celebrate') hint = 'Yay! You said the numbers — high five!';
    else if (aankhState === 'feedback') hint = 'Oopsie! Come on, listen to Mummy and try again!';
    aankhDockHintEl.textContent = hint;
    aankhDockHintEl.dataset.tone = canGive || aankhPendingPick !== null ? 'ready' : '';
  }

  function renderAankhRound() {
    aankhRound = AANKH_ROUNDS[aankhRoundIndex];
    aankhFlashId += 1;
    aankhPicks = [];
    aankhGivenCount = 0;
    aankhPendingPick = null;
    aankhNearAmma = false;
    aankhAnnouncedReturn = false;

    const types = [];
    Object.entries(aankhRound.objects).forEach(([type, count]) => {
      for (let i = 0; i < count; i += 1) types.push(type);
    });
    const spots = shuffle([...AANKH_POSITIONS]);
    aankhObjects = shuffle(types).map((type, index) => ({
      oid: index,
      type,
      x: spots[index].x,
      y: spots[index].y,
      picked: false,
      lastWrong: 0,
    }));

    aankhObjectsEl.innerHTML = aankhObjects
      .map(
        (obj, index) =>
          `<div class="am-object" data-oid="${obj.oid}" data-type="${obj.type}" style="left:${obj.x}%;top:${obj.y}%;--i:${index}"><span class="am-object__art">${objectSVG(obj.type)}</span></div>`
      )
      .join('');

    aankhMyTokriEl.querySelectorAll('.am-tokri__item').forEach((el) => el.remove());
    aankhMyEmptyEl.hidden = false;
    aankhAmmaTokriEl.querySelectorAll('.am-tokri__item').forEach((el) => el.remove());
    aankhAmmaEmptyEl.hidden = false;
    aankhAmmaTokriEl.classList.remove('is-ready', 'is-receiving');
    aankhAmmaEl.classList.remove('is-calling', 'is-happy', 'is-receiving');
    aankhPlayerEl.classList.remove('is-happy');

    aankhCountBadge.hidden = true;
    aankhCountBadge.textContent = '0';
    aankhCountBadge.classList.remove('is-pop');

    aankhTargetNum.textContent = String(aankhRound.target);
    aankhTargetIcon.innerHTML = objectSVG(aankhRound.object);
    setAankhStatus(aankhRound.requestText, '');
    renderAankhDots();

    stopAankhWalk();
    aankhPos.x = AANKH_START.x;
    aankhPos.y = AANKH_START.y;
    aankhTargetPos.x = AANKH_START.x;
    aankhTargetPos.y = AANKH_START.y;
    aankhSetPlayer(aankhPos.x, aankhPos.y);
    aankhSceneEl.classList.remove('has-moved', 'is-dragging');
  }

  async function runAankhRound({ resetMistakes = false } = {}) {
    cancelPending();
    stopAankhWalk();
    const myCue = cueId;

    if (resetMistakes) aankhMistakes = 0;
    aankhState = 'intro';
    renderAankhRound();
    updateAankhUI();

    try {
      await engine.ready();
    } catch (err) {
      console.warn(err);
    }
    if (myCue !== cueId) return;

    await sleep(420);
    if (myCue !== cueId) return;

    const duration = await engine.speak(aankhRound.requestKey);
    if (myCue !== cueId) return;

    await sleep(duration * 1000 + 140);
    if (myCue !== cueId) return;

    aankhState = 'seek';
    aankhFlashId += 1;
    setAankhStatus(aankhRound.requestText, '');
    updateAankhUI();
    aankhUpdateNearAmma();
  }

  async function replayAankhRequest() {
    if (currentScreen !== 'aankh' || aankhState !== 'seek' || aankhPendingPick !== null) return;
    const myCue = cueId;

    stopAankhWalk();
    aankhState = 'intro';
    setAankhStatus(aankhRound.requestText, '');
    updateAankhUI();

    const duration = await engine.speak(aankhRound.requestKey);
    if (myCue !== cueId) return;

    await sleep(duration * 1000 + 140);
    if (myCue !== cueId || aankhState !== 'intro') return;

    aankhState = 'seek';
    setAankhStatus(
      aankhNearAmma && aankhLeftPicks().length > 0 ? aankhHandoverText() : aankhRound.requestText,
      ''
    );
    updateAankhUI();
  }

  function aankhGivePick(pickIndex) {
    if (
      currentScreen !== 'aankh' ||
      aankhState !== 'seek' ||
      !aankhNearAmma ||
      aankhDragging ||
      aankhPendingPick !== null
    ) {
      return;
    }
    const pick = aankhPicks[pickIndex];
    if (!pick || pick.given) return;
    const btn = aankhMyTokriEl.querySelector(`.am-tokri__item[data-pick="${pickIndex}"]`);
    if (!btn || btn.disabled) return;

    aankhPendingPick = pickIndex;
    const nextCount = aankhGivenCount + 1;
    const nextWord = NUMBER_WORDS[nextCount] || String(nextCount);
    aankhFlashId += 1;
    setAankhStatus(`Say “${nextWord}” out loud — then the ${OBJECT_NAMES[pick.type].label.toLowerCase()} hops to Mummy!`, '');
    updateAankhUI();
    startCountAloudPrompt('aankh', nextCount, () => aankhCommitGive(pickIndex));
  }

  function aankhCommitGive(pickIndex) {
    if (
      currentScreen !== 'aankh' ||
      aankhState !== 'seek' ||
      !aankhNearAmma ||
      aankhPendingPick !== pickIndex
    ) {
      return;
    }
    const pick = aankhPicks[pickIndex];
    if (!pick || pick.given) return;
    const btn = aankhMyTokriEl.querySelector(`.am-tokri__item[data-pick="${pickIndex}"]`);
    if (!btn) return;

    aankhPendingPick = null;
    btn.classList.remove('is-pending');
    pick.given = true;
    aankhGivenCount += 1;
    pick.count = aankhGivenCount;

    aankhFlyItem(btn.getBoundingClientRect(), pick.type, aankhAmmaTokriEl);
    btn.remove();

    aankhAmmaEmptyEl.hidden = true;
    pulseClass(aankhAmmaTokriEl, 'is-receiving', 440);

    // The platform stays quiet here on purpose — the child says 1, 2, 3… aloud.
    engine.playGiftChime();
    pulseClass(aankhAmmaEl, 'is-receiving', 460);
    aankhCountBadge.hidden = false;
    aankhCountBadge.textContent = String(pick.count);
    pulseClass(aankhCountBadge, 'is-pop', 400);

    const left = aankhLeftPicks().length;
    aankhFlashId += 1;
    setAankhStatus(aankhHandoverText(), '');
    updateAankhUI();

    if (left > 0) return;

    stopAankhWalk();
    aankhState = 'checking';
    updateAankhUI();
    const myCue = cueId;
    (async () => {
      await sleep(650);
      if (myCue !== cueId || aankhState !== 'checking') return;
      if (aankhPicks.length === aankhRound.target) aankhSuccess();
      else aankhMismatch();
    })();
  }

  function aankhSuccess() {
    cancelPending();
    stopAankhWalk();
    const myCue = cueId;

    aankhState = 'celebrate';
    updateAankhUI();
    setAankhStatus(aankhRound.doneText, 'celebrate');

    const reward = awardRoundReward({ clean: aankhMistakes === 0 });
    showRewardPop(aankhRewardPop, reward);

    engine.playSuccess();
    engine.speak('aankh-yay', { delay: 0.42 }).catch(() => {});
    spawnConfetti(aankhConfetti, 46);

    (async () => {
      await sleep(7200);
      if (myCue === cueId && aankhState === 'celebrate' && currentScreen === 'aankh') aankhNext();
    })();
  }

  function aankhMismatch() {
    const tooMany = aankhPicks.length > aankhRound.target;
    const askedWord = NUMBER_WORDS[aankhRound.target];
    const countedWord = NUMBER_WORDS[aankhPicks.length] || String(aankhPicks.length);
    aankhMistakes += 1;
    cancelPending();
    stopAankhWalk();
    const myCue = cueId;

    aankhState = 'feedback';
    updateAankhUI();
    setAankhStatus(
      `Oopsie! You gave ${countedWord}, but Mummy asked for ${askedWord}. Come on, let’s try again!`,
      'retry'
    );
    engine.playSoftNo();

    (async () => {
      const duration = await engine.speak(tooMany ? 'get-many' : 'get-few');
      if (myCue !== cueId) return;
      await sleep(duration * 1000 + 200);
      if (myCue !== cueId) return;
      runAankhRound({ resetMistakes: false });
    })();
  }

  function startAankh() {
    cancelPending();
    stopAankhWalk();
    AANKH_ROUNDS = buildAankhRounds();
    aankhRoundIndex = 0;
    aankhState = 'idle';
    aankhMistakes = 0;
    aankhPendingPick = null;
    aankhScreen.dataset.state = 'intro';
    setScreen('aankh');
    engine.unlock();
    runAankhRound({ resetMistakes: true });
  }

  function aankhNext() {
    if (currentScreen !== 'aankh' || aankhState !== 'celebrate') return;
    cancelPending();
    stopAankhWalk();
    if (aankhRoundIndex >= AANKH_ROUNDS.length - 1) {
      showAankhDone();
      return;
    }
    aankhRoundIndex += 1;
    runAankhRound({ resetMistakes: true });
  }

  function showAankhDone() {
    cancelPending();
    stopAankhWalk();
    aankhState = 'idle';
    aankhScreen.dataset.state = 'idle';

    doneMode = 'aankh';
    doneEyebrow.textContent = 'Activity complete';
    doneTitle.textContent = 'Super job!';
    doneSub.textContent =
      'Wow! You searched the garden, found the right things, and gave every one to Mummy while counting out loud — what a superstar!';
    replayBtn.textContent = 'Play Aankh Micholi again';
    nextStageBtn.hidden = true;
    replayBtn.hidden = false;
    replayBtn.className = 'btn btn--primary';
    doneStars.innerHTML = Array.from(
      { length: ROUNDS_PER_STAGE },
      (_, i) => `<span class="done-star" style="--i:${i}">${ICONS.star}</span>`
    ).join('');

    doneMascot.dataset.mood = 'idle';
    void doneMascot.offsetWidth;
    doneMascot.dataset.mood = 'happy';

    setScreen('done');

    window.setTimeout(() => {
      if (currentScreen !== 'done' || doneMode !== 'aankh') return;
      engine.playDoneJingle();
      engine.speak('aankh-done', { delay: 1.25 }).catch(() => {});
      spawnConfetti(doneConfetti, 54);
    }, 180);
  }

  /* ────────────────────────────────────────────────────────────
     Super Bazaar: find the listed items on the shelves, drag each
     one into the trolley, and say the numbers aloud while packing.
     The platform stays silent on counting; Checkout checks the total.
     ──────────────────────────────────────────────────────────── */

  function renderBazaarPromoArt() {
    bazaarPromoArtEl.innerHTML = `
      <span class="bz-promo-trolley">
        <span class="bz-promo-basket">${bazaarItemSVG('chocolate')}${bazaarItemSVG('toy')}${bazaarItemSVG('book')}${bazaarItemSVG('pencil')}</span>
      </span>
      <span class="bz-promo-float bz-promo-float--a">${bazaarItemSVG('chocolate')}</span>
      <span class="bz-promo-float bz-promo-float--b">${bazaarItemSVG('pencil')}</span>`;
  }

  function setBazaarStatus(text, tone = '') {
    bazaarStatus.textContent = text;
    if (tone) bazaarStatus.dataset.tone = tone;
    else delete bazaarStatus.dataset.tone;
  }

  function flashBazaarStatus(text, ms = 2400, tone = '') {
    const myCue = cueId;
    bazaarFlashId += 1;
    const myFlash = bazaarFlashId;
    setBazaarStatus(text, tone);
    (async () => {
      await sleep(ms);
      if (
        myFlash === bazaarFlashId &&
        myCue === cueId &&
        currentScreen === 'bazaar' &&
        bazaarState === 'seek'
      ) {
        setBazaarStatus(bazaarRound.requestText, '');
      }
    })();
  }

  function renderBazaarDots() {
    bazaarDots.innerHTML = BAZAAR_ROUNDS.map((_, index) => {
      const cls =
        index < bazaarRoundIndex
          ? 'round-dot is-done'
          : index === bazaarRoundIndex
            ? 'round-dot is-current'
            : 'round-dot';
      return `<span class="${cls}"></span>`;
    }).join('');
    bazaarDots.setAttribute(
      'aria-label',
      `Activity progress, round ${bazaarRoundIndex + 1} of ${BAZAAR_ROUNDS.length}`
    );
  }

  function bazaarHintText() {
    const plural = BAZAAR_ITEMS[bazaarRound.object].plural;
    if (bazaarState === 'intro') return 'Shhh… listen to Mummy!';
    if (bazaarState === 'seek') {
      if (bazaarPendingId !== null) {
        const nextWord = NUMBER_WORDS[bazaarPicks.length + 1] || String(bazaarPicks.length + 1);
        return `Say “${nextWord}” out loud — then it hops into the trolley!`;
      }
      return bazaarPicks.length === 0
        ? `Find the ${plural} on the shelves. Drag or tap one, then say its number out loud to pack it!`
        : 'Say each number out loud as it lands in the trolley. Tap Checkout when you’re ready!';
    }
    if (bazaarState === 'checking' || bazaarState === 'celebrate') {
      return 'Yay! You said the numbers — high five!';
    }
    if (bazaarState === 'feedback') return 'Oopsie! Come on, listen to Mummy and try again!';
    return '';
  }

  function updateBazaarUI() {
    bazaarScreen.dataset.state = bazaarState;
    const count = bazaarPicks.length;
    const canCheckout =
      bazaarState === 'seek' && count > 0 && bazaarPendingId === null;

    bazaarCheckoutBtn.disabled = !canCheckout;
    bazaarCheckoutBtn.classList.toggle('is-ready', canCheckout);
    bazaarListenBtn.hidden = !(bazaarState === 'seek' || bazaarState === 'intro');
    bazaarListenBtn.setAttribute(
      'aria-disabled',
      String(bazaarState !== 'seek' || bazaarPendingId !== null)
    );
    bazaarNextBtn.hidden = bazaarState !== 'celebrate';
    if (bazaarState !== 'celebrate') bazaarRewardPop.hidden = true;

    bazaarCountBadge.hidden = count === 0;
    bazaarCountBadge.textContent = String(count);
    bazaarTrolleyEmptyEl.hidden = count > 0;

    bazaarHintEl.textContent = bazaarHintText();
    bazaarHintEl.dataset.tone = canCheckout ? 'ready' : '';
  }

  function renderBazaarStore() {
    bazaarStoreEl.innerHTML = BAZAAR_ZONES.map((type) => {
      const items = bazaarItems.filter((item) => item.type === type);
      if (!items.length) return '';
      const cat = BAZAAR_ITEMS[type];
      return `
        <section class="bz-zone bz-zone--${type}" style="--zone-soft:${cat.soft}" aria-label="${cat.zone} shelf">
          <div class="bz-zone__head">
            <span class="bz-zone__icon" aria-hidden="true">${bazaarItemSVG(type)}</span>
            <span class="bz-zone__name">${cat.zone}</span>
          </div>
          <div class="bz-shelf">
            ${items
              .map(
                (item, index) =>
                  `<button class="bz-item" type="button" data-id="${item.id}" data-type="${item.type}" style="--i:${index}" aria-label="${cat.singular}">${bazaarItemSVG(item.type)}</button>`
              )
              .join('')}
          </div>
        </section>`;
    }).join('');
  }

  function renderBazaarRound() {
    bazaarRound = BAZAAR_ROUNDS[bazaarRoundIndex];
    bazaarFlashId += 1;
    bazaarPicks = [];
    bazaarPendingId = null;
    cancelBazaarDrag();

    bazaarItems = [];
    let nextId = 0;
    BAZAAR_ZONES.forEach((type) => {
      const count = bazaarRound.objects[type] || 0;
      const ids = Array.from({ length: count }, () => ({ id: nextId++, type, taken: false }));
      bazaarItems.push(...shuffle(ids));
    });
    renderBazaarStore();

    bazaarTrolleyItemsEl.innerHTML = '';
    bazaarTrolleyEl.classList.remove('is-over');
    bazaarCountBadge.hidden = true;
    bazaarCountBadge.textContent = '0';
    bazaarCountBadge.classList.remove('is-pop');
    bazaarTrolleyEmptyEl.hidden = false;
    bazaarCheckoutBtn.classList.remove('is-ready');
    bazaarCheckoutBtn.disabled = true;

    bazaarTargetNum.textContent = String(bazaarRound.target);
    bazaarTargetIcon.innerHTML = bazaarItemSVG(bazaarRound.object);
    setBazaarStatus(bazaarRound.requestText, '');
    renderBazaarDots();
    updateBazaarUI();
  }

  async function runBazaarRound({ resetMistakes = false } = {}) {
    cancelPending();
    cancelBazaarDrag();
    const myCue = cueId;

    if (resetMistakes) bazaarMistakes = 0;
    bazaarState = 'intro';
    renderBazaarRound();
    updateBazaarUI();

    try {
      await engine.ready();
    } catch (err) {
      console.warn(err);
    }
    if (myCue !== cueId) return;

    await sleep(420);
    if (myCue !== cueId) return;

    const duration = await engine.speak(bazaarRound.requestKey);
    if (myCue !== cueId) return;

    await sleep(duration * 1000 + 140);
    if (myCue !== cueId) return;

    if (!bazaarHowPlayed) {
      bazaarHowPlayed = true;
      const howDuration = await engine.speak('bazaar-how');
      if (myCue !== cueId) return;
      await sleep(howDuration * 1000 + 140);
      if (myCue !== cueId) return;
    }

    bazaarState = 'seek';
    bazaarFlashId += 1;
    setBazaarStatus(bazaarRound.requestText, '');
    updateBazaarUI();
  }

  async function replayBazaarRequest() {
    if (currentScreen !== 'bazaar' || bazaarState !== 'seek' || bazaarPendingId !== null) return;
    const myCue = cueId;

    cancelBazaarDrag();
    bazaarFlashId += 1;
    bazaarState = 'intro';
    setBazaarStatus(bazaarRound.requestText, '');
    updateBazaarUI();

    const duration = await engine.speak(bazaarRound.requestKey);
    if (myCue !== cueId) return;

    await sleep(duration * 1000 + 140);
    if (myCue !== cueId || bazaarState !== 'intro') return;

    bazaarState = 'seek';
    bazaarFlashId += 1;
    setBazaarStatus(bazaarRound.requestText, '');
    updateBazaarUI();
  }

  function bazaarPointInTrolley(x, y) {
    const rect = bazaarTrolleyEl.getBoundingClientRect();
    const margin = 24;
    return (
      x >= rect.left - margin &&
      x <= rect.right + margin &&
      y >= rect.top - margin &&
      y <= rect.bottom + margin
    );
  }

  function cancelBazaarDrag() {
    if (bazaarDrag) {
      if (bazaarDrag.ghost) bazaarDrag.ghost.remove();
      if (bazaarDrag.btn) bazaarDrag.btn.classList.remove('is-dragging');
      bazaarDrag = null;
    }
    if (bazaarTrolleyEl) bazaarTrolleyEl.classList.remove('is-over');
  }

  function bazaarStartDrag(event) {
    if (currentScreen !== 'bazaar' || bazaarState !== 'seek' || bazaarPendingId !== null) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const btn = event.target.closest('.bz-item');
    if (!btn || btn.disabled || btn.classList.contains('is-taken')) return;
    const item = bazaarItems.find((entry) => entry.id === Number(btn.dataset.id));
    if (!item || item.taken) return;

    event.preventDefault();
    cancelBazaarDrag();
    bazaarDrag = {
      id: item.id,
      type: item.type,
      btn,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      moved: false,
      ghost: null,
    };
    try {
      btn.setPointerCapture(event.pointerId);
    } catch (err) {
      /* optional */
    }
  }

  function bazaarMoveDrag(event) {
    if (!bazaarDrag || event.pointerId !== bazaarDrag.pointerId) return;
    const drag = bazaarDrag;
    drag.x = event.clientX;
    drag.y = event.clientY;
    const dist = Math.hypot(drag.x - drag.startX, drag.y - drag.startY);
    if (!drag.moved && dist > 6) {
      drag.moved = true;
      drag.btn.classList.add('is-dragging');
      const ghost = document.createElement('span');
      ghost.className = 'bz-ghost';
      ghost.innerHTML = `<span class="bz-ghost__art">${bazaarItemSVG(drag.type)}</span>`;
      bazaarFlyLayer.appendChild(ghost);
      drag.ghost = ghost;
    }
    if (!drag.ghost) return;
    drag.ghost.style.left = `${drag.x}px`;
    drag.ghost.style.top = `${drag.y}px`;
    const over = bazaarPointInTrolley(drag.x, drag.y);
    bazaarTrolleyEl.classList.toggle('is-over', over);
    event.preventDefault();
  }

  function bazaarEndDrag(event) {
    if (!bazaarDrag) return;
    if (event && event.pointerId !== undefined && event.pointerId !== bazaarDrag.pointerId) return;
    const drag = bazaarDrag;
    const x = event && Number.isFinite(event.clientX) ? event.clientX : drag.x;
    const y = event && Number.isFinite(event.clientY) ? event.clientY : drag.y;
    const cancelled = event && event.type === 'pointercancel';
    const dropOnTrolley = drag.moved ? bazaarPointInTrolley(x, y) : true;

    if (drag.ghost) drag.ghost.remove();
    drag.btn.classList.remove('is-dragging');
    bazaarTrolleyEl.classList.remove('is-over');
    bazaarDrag = null;
    try {
      drag.btn.releasePointerCapture(drag.pointerId);
    } catch (err) {
      /* ignore */
    }

    if (cancelled) return;
    if (dropOnTrolley) bazaarAddItem(drag.id);
  }

  function bazaarKeyDown(event) {
    if (bazaarPendingId !== null) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const btn = event.target.closest('.bz-item');
    if (!btn || btn.disabled) return;
    event.preventDefault();
    bazaarAddItem(Number(btn.dataset.id));
  }

  function bazaarFlyItem(fromRect, type, targetEl) {
    if (REDUCED_MOTION.matches || !fromRect.width) return;
    const to = targetEl.getBoundingClientRect();
    if (!to.width) return;

    const size = Math.min(62, Math.max(32, Math.min(fromRect.width, fromRect.height) * 0.9));
    const fly = document.createElement('span');
    fly.className = 'flying-gift';
    fly.innerHTML = bazaarItemSVG(type);
    fly.style.width = `${size}px`;
    fly.style.left = `${fromRect.left + fromRect.width / 2}px`;
    fly.style.top = `${fromRect.top + fromRect.height / 2}px`;
    bazaarFlyLayer.appendChild(fly);

    const dx = to.left + to.width / 2 - (fromRect.left + fromRect.width / 2);
    const dy = to.top + to.height / 2 - (fromRect.top + fromRect.height / 2);

    if (typeof fly.animate === 'function') {
      const animation = fly.animate(
        [
          { transform: 'translate(-50%, -50%) scale(1) rotate(-6deg)', opacity: 1 },
          {
            transform: `translate(calc(-50% + ${(dx * 0.5).toFixed(1)}px), calc(-50% + ${(dy * 0.5 - 44).toFixed(1)}px)) scale(1.16) rotate(10deg)`,
            opacity: 1,
            offset: 0.55,
          },
          {
            transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) scale(0.58) rotate(0deg)`,
            opacity: 0.92,
          },
        ],
        { duration: 430, easing: 'cubic-bezier(0.25, 0.8, 0.35, 1)' }
      );
      animation.onfinish = () => fly.remove();
      animation.oncancel = () => fly.remove();
      window.setTimeout(() => fly.remove(), 760);
    } else {
      fly.remove();
    }
  }

  function bazaarAddItem(id) {
    if (currentScreen !== 'bazaar' || bazaarState !== 'seek' || bazaarPendingId !== null) return;
    const item = bazaarItems.find((entry) => entry.id === id);
    if (!item || item.taken) return;
    const btn = bazaarStoreEl.querySelector(`.bz-item[data-id="${id}"]`);
    if (!btn) return;
    const cat = BAZAAR_ITEMS[item.type];

    if (item.type !== bazaarRound.object) {
      bazaarMistakes += 1;
      pulseClass(btn, 'is-wrong', 480);
      engine.playBoop();
      engine.speak(bazaarRound.wrongKey).catch(() => {});
      flashBazaarStatus(
        `Oops! That's a ${cat.singular}. We need ${BAZAAR_ITEMS[bazaarRound.object].plural}!`,
        2500,
        'retry'
      );
      return;
    }

    bazaarPendingId = id;
    btn.classList.add('is-pending');
    const nextCount = bazaarPicks.length + 1;
    const nextWord = NUMBER_WORDS[nextCount] || String(nextCount);
    bazaarFlashId += 1;
    setBazaarStatus(`Say “${nextWord}” out loud — then the ${cat.singular} hops into the trolley!`, '');
    updateBazaarUI();
    startCountAloudPrompt('bazaar', nextCount, () => bazaarCommitItem(id));
  }

  function bazaarCommitItem(id) {
    if (currentScreen !== 'bazaar' || bazaarState !== 'seek' || bazaarPendingId !== id) return;
    const item = bazaarItems.find((entry) => entry.id === id);
    if (!item || item.taken) return;
    const btn = bazaarStoreEl.querySelector(`.bz-item[data-id="${id}"]`);
    if (!btn) return;

    bazaarPendingId = null;
    btn.classList.remove('is-pending');
    item.taken = true;
    btn.classList.add('is-taken');
    btn.disabled = true;
    bazaarPicks.push({ id: item.id, type: item.type });
    bazaarFlashId += 1;
    setBazaarStatus(bazaarRound.requestText, '');

    bazaarFlyItem(btn.getBoundingClientRect(), item.type, bazaarTrolleyEl);

    const mini = document.createElement('span');
    mini.className = 'bz-trolley__item is-new';
    mini.innerHTML = bazaarItemSVG(item.type);
    bazaarTrolleyItemsEl.appendChild(mini);
    pulseClass(mini, 'is-new', 340);

    // Quiet on numbers by design — the child says each count aloud while packing.
    engine.playGiftChime();
    updateBazaarUI();
    bazaarCountBadge.textContent = String(bazaarPicks.length);
    pulseClass(bazaarCountBadge, 'is-pop', 380);
  }

  function bazaarSuccess() {
    cancelPending();
    cancelBazaarDrag();
    const myCue = cueId;

    bazaarState = 'celebrate';
    updateBazaarUI();
    setBazaarStatus(bazaarRound.doneText, 'celebrate');

    const reward = awardRoundReward({ clean: bazaarMistakes === 0 });
    showRewardPop(bazaarRewardPop, reward);

    engine.playSuccess();
    engine.speak('bazaar-yay', { delay: 0.42 }).catch(() => {});
    spawnConfetti(bazaarConfetti, 46);

    (async () => {
      await sleep(7400);
      if (myCue === cueId && bazaarState === 'celebrate' && currentScreen === 'bazaar') bazaarNext();
    })();
  }

  function bazaarCheckout() {
    if (
      currentScreen !== 'bazaar' ||
      bazaarState !== 'seek' ||
      bazaarPicks.length === 0 ||
      bazaarPendingId !== null
    ) {
      return;
    }
    cancelBazaarDrag();
    const count = bazaarPicks.length;
    const target = bazaarRound.target;
    const cat = BAZAAR_ITEMS[bazaarRound.object];

    if (count === target) {
      bazaarSuccess();
      return;
    }

    bazaarMistakes += 1;
    cancelPending();
    const myCue = cueId;
    const tooMany = count > target;
    const countedWord = NUMBER_WORDS[count] || String(count);
    const askedWord = NUMBER_WORDS[target];

    bazaarState = 'feedback';
    updateBazaarUI();
    setBazaarStatus(
      tooMany
        ? `Oopsie, too many! You have ${countedWord} ${cat.plural}, but Mummy asked for ${askedWord}. Come on, let’s try again!`
        : `Oopsie! You have ${countedWord} ${count === 1 ? cat.singular : cat.plural}, but Mummy asked for ${askedWord}. Come on, let’s try again!`,
      'retry'
    );
    engine.playSoftNo();

    (async () => {
      const duration = await engine.speak(tooMany ? 'get-many' : 'get-few');
      if (myCue !== cueId) return;
      await sleep(duration * 1000 + 200);
      if (myCue !== cueId) return;
      runBazaarRound({ resetMistakes: false });
    })();
  }

  function startBazaar() {
    cancelPending();
    cancelBazaarDrag();
    BAZAAR_ROUNDS = buildBazaarRounds();
    bazaarRoundIndex = 0;
    bazaarState = 'idle';
    bazaarMistakes = 0;
    bazaarPendingId = null;
    bazaarHowPlayed = false;
    bazaarScreen.dataset.state = 'intro';
    setScreen('bazaar');
    engine.unlock();
    runBazaarRound({ resetMistakes: true });
  }

  function bazaarNext() {
    if (currentScreen !== 'bazaar' || bazaarState !== 'celebrate') return;
    cancelPending();
    cancelBazaarDrag();
    if (bazaarRoundIndex >= BAZAAR_ROUNDS.length - 1) {
      showBazaarDone();
      return;
    }
    bazaarRoundIndex += 1;
    runBazaarRound({ resetMistakes: true });
  }

  function showBazaarDone() {
    cancelPending();
    cancelBazaarDrag();
    bazaarState = 'idle';
    bazaarScreen.dataset.state = 'idle';

    doneMode = 'bazaar';
    doneEyebrow.textContent = 'Activity complete';
    doneTitle.textContent = 'Super job!';
    doneSub.textContent =
      'Wow! You filled the trolley, packed the right number every time, and said every count out loud — what a bazaar superstar!';
    replayBtn.textContent = 'Play Super Bazaar again';
    nextStageBtn.hidden = true;
    replayBtn.hidden = false;
    replayBtn.className = 'btn btn--primary';
    doneStars.innerHTML = Array.from(
      { length: ROUNDS_PER_STAGE },
      (_, i) => `<span class="done-star" style="--i:${i}">${ICONS.star}</span>`
    ).join('');

    doneMascot.dataset.mood = 'idle';
    void doneMascot.offsetWidth;
    doneMascot.dataset.mood = 'happy';

    setScreen('done');

    window.setTimeout(() => {
      if (currentScreen !== 'done' || doneMode !== 'bazaar') return;
      engine.playDoneJingle();
      engine.speak('bazaar-done', { delay: 1.25 }).catch(() => {});
      spawnConfetti(doneConfetti, 54);
    }, 180);
  }

  /* ────────────────────────────────────────────────────────────
     Count & Tell: show a random set of identical things, let the
     child count them, and hear the total they say aloud.
     ──────────────────────────────────────────────────────────── */

  function renderTellPromoArt() {
    tellPromoArtEl.innerHTML = `
      <span class="tell-promo-row">
        <span class="tell-promo-item tell-promo-item--a">${tellThingSVG('star')}</span>
        <span class="tell-promo-item tell-promo-item--b">${tellThingSVG('star')}</span>
        <span class="tell-promo-item tell-promo-item--c">${tellThingSVG('star')}</span>
      </span>
      <span class="tell-promo-q" aria-hidden="true">?</span>`;
  }

  function setTellStatus(text, tone = '') {
    tellStatus.textContent = text;
    if (tone) tellStatus.dataset.tone = tone;
    else delete tellStatus.dataset.tone;
  }

  function renderTellDots() {
    tellDots.innerHTML = TELL_ROUNDS.map((_, index) => {
      const cls =
        index < tellRoundIndex
          ? 'round-dot is-done'
          : index === tellRoundIndex
            ? 'round-dot is-current'
            : 'round-dot';
      return `<span class="${cls}"></span>`;
    }).join('');
    tellDots.setAttribute(
      'aria-label',
      `Activity progress, round ${tellRoundIndex + 1} of ${TELL_ROUNDS.length}`
    );
  }

  function renderTellBoard() {
    const count = tellRound.count;
    const cols = Math.min(count, 5);
    tellBoardEl.style.setProperty('--tell-cols', String(cols));
    tellBoardEl.innerHTML = Array.from(
      { length: count },
      (_, index) =>
        `<span class="tell-item" style="--i:${index}" aria-hidden="true">${tellThingSVG(tellRound.thing)}</span>`
    ).join('');
    tellBoardEl.setAttribute('aria-label', `Things to count: ${tellRound.plural}`);
    pulseClass(tellBoardEl, 'is-dealing', 520);
  }

  function updateTellUI() {
    renderTellDots();
    tellScreen.dataset.state = tellState;
    tellListenBtn.disabled = tellState === 'intro' || tellState === 'celebrate';
    tellNextBtn.hidden = tellState !== 'celebrate';
    tellAnswerBadge.hidden = tellState !== 'celebrate';

    if (tellState === 'idle') {
      tellHintEl.textContent = 'Count them one by one, then tell me how many!';
    } else if (tellState === 'intro') {
      tellHintEl.textContent = 'Look carefully at all of them… get ready to count!';
    } else if (tellState === 'answer') {
      tellHintEl.textContent = 'Point and count every one, then say how many out loud!';
    } else if (tellState === 'celebrate') {
      tellHintEl.textContent = 'You counted them all! Tap Next for another surprise!';
    }
  }

  function tellSuccess(myCue) {
    if (myCue !== cueId || currentScreen !== 'tell' || tellState !== 'answer') return;
    const word = NUMBER_WORDS[tellRound.count] || String(tellRound.count);
    tellState = 'celebrate';
    setTellStatus(`Yes! There are ${word} ${tellRound.plural}!`, 'celebrate');
    tellAnswerNum.textContent = String(tellRound.count);
    tellAnswerLabel.textContent = tellRound.plural;
    updateTellUI();

    const reward = awardRoundReward({ clean: true });
    showRewardPop(tellRewardPop, reward);

    engine.playSuccess();
    engine.speak('tell-yay', { delay: 0.42 }).catch(() => {});
    spawnConfetti(tellConfetti, 46);

    (async () => {
      await sleep(7200);
      if (myCue === cueId && tellState === 'celebrate' && currentScreen === 'tell') tellNext();
    })();
  }

  async function runTellRound() {
    cancelPending();
    const myCue = cueId;
    tellRound = TELL_ROUNDS[tellRoundIndex];
    tellState = 'intro';
    tellRewardPop.hidden = true;
    tellAnswerBadge.hidden = true;
    setTellStatus(tellRound.promptText, '');
    renderTellBoard();
    updateTellUI();

    try {
      await engine.ready();
    } catch (err) {
      console.warn(err);
    }
    if (myCue !== cueId) return;

    await sleep(360);
    if (myCue !== cueId) return;

    const duration = await engine.speak(tellRound.promptKey);
    if (myCue !== cueId) return;

    await sleep(duration * 1000 + 160);
    if (myCue !== cueId) return;

    tellState = 'answer';
    updateTellUI();
    startCountAloudPrompt('tell', tellRound.count, () => tellSuccess(myCue));
  }

  async function replayTellRequest() {
    if (
      currentScreen !== 'tell' ||
      (tellState !== 'answer' && tellState !== 'intro') ||
      tellState === 'celebrate'
    ) {
      return;
    }
    const myCue = cueId;
    if (countAloud.active) stopCountAloudPrompt();
    tellState = 'intro';
    setTellStatus(tellRound.promptText, '');
    updateTellUI();

    const duration = await engine.speak(tellRound.promptKey);
    if (myCue !== cueId) return;

    await sleep(duration * 1000 + 160);
    if (myCue !== cueId) return;

    tellState = 'answer';
    updateTellUI();
    startCountAloudPrompt('tell', tellRound.count, () => tellSuccess(myCue));
  }

  function startTell() {
    cancelPending();
    TELL_ROUNDS = buildTellRounds();
    tellRoundIndex = 0;
    tellState = 'idle';
    tellScreen.dataset.state = 'intro';
    setScreen('tell');
    engine.unlock();
    runTellRound();
  }

  function tellNext() {
    if (currentScreen !== 'tell' || tellState !== 'celebrate') return;
    cancelPending();
    if (tellRoundIndex >= TELL_ROUNDS.length - 1) {
      showTellDone();
      return;
    }
    tellRoundIndex += 1;
    runTellRound();
  }

  function showTellDone() {
    cancelPending();
    tellState = 'idle';
    tellScreen.dataset.state = 'idle';

    doneMode = 'tell';
    doneEyebrow.textContent = 'Activity complete';
    doneTitle.textContent = 'Super counting!';
    doneSub.textContent =
      'Wow! You counted every group of animals, toys, stars and treats all by yourself!';
    replayBtn.textContent = 'Play Count & Tell again';
    nextStageBtn.hidden = true;
    replayBtn.hidden = false;
    replayBtn.className = 'btn btn--primary';
    doneStars.innerHTML = Array.from(
      { length: ROUNDS_PER_STAGE },
      (_, i) => `<span class="done-star" style="--i:${i}">${ICONS.star}</span>`
    ).join('');

    doneMascot.dataset.mood = 'idle';
    void doneMascot.offsetWidth;
    doneMascot.dataset.mood = 'happy';

    setScreen('done');

    window.setTimeout(() => {
      if (currentScreen !== 'done' || doneMode !== 'tell') return;
      engine.playDoneJingle();
      engine.speak('tell-done', { delay: 1.25 }).catch(() => {});
      spawnConfetti(doneConfetti, 54);
    }, 180);
  }

  /* ────────────────────────────────────────────────────────────
     Number Chart 1–50: every numeral is paired with its word.
     The chart reads the words in order and highlights/broadens
     the matching card as each one is spoken.
     ──────────────────────────────────────────────────────────── */

  function renderChartPromoArt() {
    chartPromoArtEl.innerHTML = `
      <span class="chart-promo-row">
        <span class="chart-promo-card">1<small>one</small></span>
        <span class="chart-promo-card is-lit">2<small>two</small></span>
        <span class="chart-promo-card">3<small>three</small></span>
      </span>`;
  }

  function renderChart() {
    chartGridEl.innerHTML = Array.from({ length: CHART_SIZE }, (_, index) => {
      const n = index + 1;
      const word = NUMBER_WORDS[n];
      return `<button class="chart-card" type="button" data-index="${index}" data-number="${n}" aria-label="${n}, ${word}">
        <span class="chart-card__num">${n}</span>
        <span class="chart-card__word">${word}</span>
      </button>`;
    }).join('');
    chartCards = Array.from(chartGridEl.querySelectorAll('.chart-card'));
  }

  function setChartStatus(text, tone = '') {
    chartStatus.textContent = text;
    if (tone) chartStatus.dataset.tone = tone;
    else delete chartStatus.dataset.tone;
  }

  function ensureChartCardVisible(card) {
    if (!card) return;
    const rect = card.getBoundingClientRect();
    if (rect.top < 76 || rect.bottom > window.innerHeight - 14) {
      card.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
    }
  }

  function setChartActive(index) {
    for (const card of chartCards) card.classList.remove('is-speaking');
    const card = chartCards[index];
    if (!card) return;
    card.classList.add('is-speaking');
    ensureChartCardVisible(card);
  }

  function clearChartActive() {
    for (const card of chartCards) card.classList.remove('is-speaking');
  }

  function updateChartControls() {
    chartScreen.dataset.state = chartState;
    if (chartState === 'playing') {
      chartPlayBtn.textContent = 'Pause';
      chartPlayBtn.setAttribute('aria-label', 'Pause number reading');
    } else if (chartState === 'paused') {
      chartPlayBtn.textContent = 'Resume';
      chartPlayBtn.setAttribute('aria-label', 'Resume number reading');
    } else if (chartState === 'done') {
      chartPlayBtn.textContent = 'Read again';
      chartPlayBtn.setAttribute('aria-label', 'Read all numbers again');
    } else {
      chartPlayBtn.textContent = 'Play 1–50';
      chartPlayBtn.setAttribute('aria-label', 'Read numbers 1 to 50 aloud');
    }
  }

  function chartSpeakKey(index) {
    const n = index + 1;
    return n <= 10 ? `number-${n}` : `chart-${n}`;
  }

  function stopChartReading() {
    chartToken += 1;
    engine.stopVoices();
  }

  async function chartReadStep(token) {
    if (token !== chartToken || currentScreen !== 'chart' || chartState !== 'playing') return;
    if (chartIndex >= CHART_SIZE) {
      finishChart(token);
      return;
    }

    const n = chartIndex + 1;
    const word = NUMBER_WORDS[n];
    const card = chartCards[chartIndex];
    setChartActive(chartIndex);
    setChartStatus(`Reading ${n} of ${CHART_SIZE} — ${word}`, '');
    updateChartControls();

    const duration = await engine.speak(chartSpeakKey(chartIndex));
    if (token !== chartToken || currentScreen !== 'chart' || chartState !== 'playing') return;

    await sleep(duration * 1000 + (n <= 10 ? 300 : 240));
    if (token !== chartToken || currentScreen !== 'chart' || chartState !== 'playing') return;

    if (card) card.classList.add('is-read');
    chartIndex += 1;
    chartReadStep(token);
  }

  function startChartReading(startIndex = 0) {
    if (!chartCards.length) renderChart();
    chartIndex = Math.max(0, Math.min(CHART_SIZE - 1, startIndex));
    chartToken += 1;
    chartState = 'playing';
    setChartStatus(`Reading ${chartIndex + 1} of ${CHART_SIZE}…`, '');
    updateChartControls();
    chartReadStep(chartToken);
  }

  function pauseChart() {
    if (chartState !== 'playing') return;
    chartToken += 1;
    chartState = 'paused';
    engine.stopVoices();
    const n = Math.min(CHART_SIZE, chartIndex + 1);
    setChartStatus(`Paused at ${n}. Tap Resume to keep listening!`, '');
    updateChartControls();
  }

  function playChart() {
    if (chartState === 'playing') {
      pauseChart();
      return;
    }
    if (chartState === 'done') {
      for (const card of chartCards) card.classList.remove('is-read', 'is-speaking');
      chartIndex = 0;
      chartState = 'idle';
    }
    if (chartIndex >= CHART_SIZE) chartIndex = 0;
    startChartReading(chartIndex);
  }

  function restartChart() {
    if (currentScreen !== 'chart') return;
    chartToken += 1;
    engine.stopVoices();
    for (const card of chartCards) card.classList.remove('is-read', 'is-speaking');
    chartIndex = 0;
    chartState = 'idle';
    setChartStatus('Listen carefully! Watch each number card grow as its word is read.', '');
    updateChartControls();
    startChartReading(0);
  }

  function finishChart(token) {
    if (token !== chartToken || currentScreen !== 'chart') return;
    chartState = 'done';
    clearChartActive();
    for (const card of chartCards) card.classList.add('is-read');
    setChartStatus(`All done! You heard every number from 1 to ${CHART_SIZE}.`, 'celebrate');
    chartScreen.dataset.state = 'done';
    updateChartControls();
    engine.playDoneJingle();
    spawnConfetti(chartConfetti, 64);
  }

  function chartCardTap(event) {
    if (currentScreen !== 'chart') return;
    const card = event.target.closest('.chart-card');
    if (!card || !chartGridEl.contains(card)) return;
    const index = Number(card.dataset.index);
    if (!Number.isInteger(index) || index < 0 || index >= CHART_SIZE) return;

    const n = index + 1;
    const word = NUMBER_WORDS[n];
    chartToken += 1;
    const token = chartToken;
    engine.stopVoices();
    chartState = 'paused';
    chartIndex = index;
    clearChartActive();
    card.classList.add('is-speaking');
    ensureChartCardVisible(card);
    setChartStatus(`This is ${n} — ${word}.`, '');
    updateChartControls();

    (async () => {
      const duration = await engine.speak(chartSpeakKey(index));
      if (token !== chartToken || currentScreen !== 'chart') return;
      await sleep(duration * 1000 + 220);
      if (token !== chartToken || currentScreen !== 'chart') return;
      card.classList.add('is-read');
      chartIndex = Math.min(CHART_SIZE, index + 1);
      if (chartIndex >= CHART_SIZE) {
        chartState = 'done';
        setChartStatus(`All done! You heard every number from 1 to ${CHART_SIZE}.`, 'celebrate');
        engine.playDoneJingle();
        spawnConfetti(chartConfetti, 48);
      } else {
        setChartStatus(`That's ${n} — ${word}. Tap Resume to keep going!`, '');
      }
      updateChartControls();
    })();
  }

  function startChart() {
    cancelPending();
    chartToken += 1;
    chartState = 'idle';
    chartIndex = 0;
    renderChart();
    setChartStatus('Listen carefully! Watch each number card grow as its word is read.', '');
    chartScreen.dataset.state = 'intro';
    setScreen('chart');
    engine.unlock();
    updateChartControls();
    window.setTimeout(() => {
      if (currentScreen === 'chart' && chartState === 'idle') startChartReading(0);
    }, 420);
  }

  /* ────────────────────────────────────────────────────────────
     Events
     ──────────────────────────────────────────────────────────── */

  renderPromoArt();
  renderGetPromoArt();
  renderAankhPromoArt();
  renderBazaarPromoArt();
  renderTellPromoArt();
  renderChartPromoArt();
  renderStickerBook();

  stickerGrid.addEventListener('click', (event) => {
    const tile = event.target.closest('button.sticker-tile');
    if (!tile) return;
    pulseClass(tile, 'is-wiggle', 520);
    engine
      .unlock()
      .then(() => engine.playGiftChime())
      .catch(() => {});
  });

  const activityInfoButtons = Array.from(document.querySelectorAll('.card-info-btn'));

  function setActivityInfoOpen(button, open) {
    const card = button.closest('.activity-card');
    if (!card) return;
    card.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    button.textContent = open ? 'Hide details' : 'Details';
    const label = button.getAttribute('aria-label') || 'activity';
    button.setAttribute(
      'aria-label',
      `${open ? 'Hide' : 'Show'} description for ${label.replace(/^(Show|Hide) description for /, '')}`
    );
  }

  activityInfoButtons.forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const card = button.closest('.activity-card');
      const willOpen = Boolean(card && !card.classList.contains('is-open'));
      activityInfoButtons.forEach((other) => {
        if (other !== button) setActivityInfoOpen(other, false);
      });
      setActivityInfoOpen(button, willOpen);
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    activityInfoButtons.forEach((button) => {
      if (button.getAttribute('aria-expanded') === 'true') setActivityInfoOpen(button, false);
    });
  });

  document.querySelectorAll('.stage-card').forEach((card) => {
    card.addEventListener('click', () => startStage(Number(card.dataset.stage)));
  });

  openPartyBtn.addEventListener('click', startParty);
  openGetBtn.addEventListener('click', startGet);
  getBackBtn.addEventListener('click', goMenu);
  getNextBtn.addEventListener('click', getNext);
  getListenBtn.addEventListener('click', replayGetRequest);
  getDoneBtn.addEventListener('click', getDone);
  getObjectsEl.addEventListener('click', (event) => {
    const btn = event.target.closest('.get-object');
    if (!btn || !getObjectsEl.contains(btn)) return;
    getPick(Number(btn.dataset.index));
  });
  openAankhBtn.addEventListener('click', startAankh);
  aankhBackBtn.addEventListener('click', goMenu);
  aankhNextBtn.addEventListener('click', aankhNext);
  aankhListenBtn.addEventListener('click', replayAankhRequest);
  aankhSceneEl.addEventListener('pointerdown', aankhPointerDown);
  aankhSceneEl.addEventListener('pointermove', aankhPointerMove);
  aankhSceneEl.addEventListener('pointerup', aankhPointerUp);
  aankhSceneEl.addEventListener('pointercancel', aankhPointerUp);
  window.addEventListener('pointerup', aankhPointerUp);
  window.addEventListener('pointercancel', aankhPointerUp);
  aankhSceneEl.addEventListener('keydown', aankhKeyDown);
  aankhMyTokriEl.addEventListener('click', (event) => {
    const btn = event.target.closest('.am-tokri__item');
    if (!btn || !aankhMyTokriEl.contains(btn) || btn.disabled) return;
    aankhGivePick(Number(btn.dataset.pick));
  });
  openBazaarBtn.addEventListener('click', startBazaar);
  bazaarBackBtn.addEventListener('click', goMenu);
  bazaarNextBtn.addEventListener('click', bazaarNext);
  bazaarListenBtn.addEventListener('click', replayBazaarRequest);
  aankhSayBtn.addEventListener('click', retryCountAloudMic);
  bazaarSayBtn.addEventListener('click', retryCountAloudMic);
  openTellBtn.addEventListener('click', startTell);
  tellBackBtn.addEventListener('click', goMenu);
  tellNextBtn.addEventListener('click', tellNext);
  tellListenBtn.addEventListener('click', replayTellRequest);
  tellSayBtn.addEventListener('click', retryCountAloudMic);
  openChartBtn.addEventListener('click', startChart);
  chartBackBtn.addEventListener('click', goMenu);
  chartPlayBtn.addEventListener('click', playChart);
  chartRestartBtn.addEventListener('click', restartChart);
  chartGridEl.addEventListener('click', chartCardTap);
  bazaarCheckoutBtn.addEventListener('click', bazaarCheckout);
  bazaarStoreEl.addEventListener('pointerdown', bazaarStartDrag);
  window.addEventListener('pointermove', bazaarMoveDrag);
  window.addEventListener('pointerup', bazaarEndDrag);
  window.addEventListener('pointercancel', bazaarEndDrag);
  bazaarStoreEl.addEventListener('keydown', bazaarKeyDown);
  partyBackBtn.addEventListener('click', goMenu);
  partyNextBtn.addEventListener('click', partyNext);
  partyListenBtn.addEventListener('click', replayPartyInstruction);
  partyGuestsEl.addEventListener('click', (event) => {
    const card = event.target.closest('.guest-card');
    if (!card || !partyGuestsEl.contains(card)) return;
    partyGive(Number(card.dataset.index));
  });

  backBtn.addEventListener('click', goMenu);

  listenBtn.addEventListener('click', () => {
    if (currentScreen !== 'play' || playState !== 'answer') return;
    runPrompt({ slow: misses > 0 });
  });

  drumBtn.addEventListener('click', () => {
    if (currentScreen !== 'play' || playState !== 'answer') return;
    taps += 1;
    engine.playDrumTap();
    if ((stage === 2 || stage === 3) && taps <= 10) {
      engine.speak(`number-${taps}`).catch(() => {});
    }
    if (stage === 3) {
      setNumeralValue(taps);
      showNumeral(true);
      pulseClass(numeralCard, 'is-beat', 260);
    }
    pulseClass(drumBtn, 'is-hit', 200);
    if (taps === 1) setStatus(answerPromptText(), '');
    updateRoundUI();
  });

  checkBtn.addEventListener('click', () => {
    if (currentScreen !== 'play' || playState !== 'answer') return;

    if (taps === 0) {
      pulseClass(drumBtn, 'is-nudge', 440);
      setStatus('Give the drum a little tap first!', 'retry');
      engine.playBoop();
      engine.speak('tap-first').catch(() => {});
      return;
    }

    if (taps === targetCount) handleCorrect();
    else handleWrong();
  });

  nextBtn.addEventListener('click', goNext);

  nextStageBtn.addEventListener('click', () => {
    if (stage < 3) startStage(stage + 1);
  });

  replayBtn.addEventListener('click', () => {
    if (doneMode === 'party') startParty();
    else if (doneMode === 'get') startGet();
    else if (doneMode === 'aankh') startAankh();
    else if (doneMode === 'bazaar') startBazaar();
    else if (doneMode === 'tell') startTell();
    else startStage(stage);
  });

  doneHomeBtn.addEventListener('click', goMenu);

  /* ────────────────────────────────────────────────────────────
     Debug hook (only with ?debug in the URL) — handy for tests
     ──────────────────────────────────────────────────────────── */

  if (new URLSearchParams(window.location.search).has('debug')) {
    window.__beatBuddy = {
      getState() {
        return {
          screen: currentScreen,
          stage,
          roundIndex,
          target: targetCount,
          state: playState,
          taps,
          misses,
          rounds: rounds.slice(),
          dots: roundDots.children.length,
          numeralVisible: numeralCard.classList.contains('is-visible'),
          numeralText: numeralEl.textContent,
          buffersLoaded: engine.buffers.size,
          audioState: engine.ctx ? engine.ctx.state : 'none',
          stagePill: stagePill.textContent.trim(),
          status: statusLine.textContent,
          checkDisabled: checkBtn.disabled,
          nextHidden: nextBtn.hidden,
          playText: playScreen.innerText.replace(/\s+/g, ' ').trim(),
          voiceLog: engine.voiceLog.slice(),
          numberVoicesSpoken: engine.numberVoicesSpoken,
          speech: {
            active: countAloud.active,
            activity: countAloud.activity,
            target: countAloud.target,
            targetWord: NUMBER_WORDS[countAloud.target] || '',
            listening: countAloud.listening,
            error: countAloud.error,
            heard: countAloud.heard,
            wrongCount: countAloud.wrongCount,
            supported: Boolean(SpeechRecognitionCtor),
            aankhPanelHidden: aankhSayEl.hidden,
            bazaarPanelHidden: bazaarSayEl.hidden,
            tellPanelHidden: tellSayEl.hidden,
            aankhPanelState: aankhSayEl.dataset.state || '',
            bazaarPanelState: bazaarSayEl.dataset.state || '',
            tellPanelState: tellSayEl.dataset.state || '',
            aankhSayWord: aankhSayWordEl.textContent,
            bazaarSayWord: bazaarSayWordEl.textContent,
            tellSayWord: tellSayWordEl.textContent,
            aankhSaySub: aankhSaySubEl.textContent,
            bazaarSaySub: bazaarSaySubEl.textContent,
            tellSaySub: tellSaySubEl.textContent,
            micTrackInput: false,
            micTrackSupported: supportsRecognitionTrack(),
            micMode: 'default',
            micBoost: 0,
            lastTranscripts: countAloud.lastTranscripts.slice(),
          },
          party: {
            state: partyState,
            roundIndex: partyRoundIndex,
            rounds: PARTY_ROUNDS.length,
            guests: partyRound.guests,
            served: partyServed.slice(),
            friends: partyFriends.map((friend) => friend.id),
            item: partyRound.item,
            status: partyStatus.textContent,
            statusTone: partyStatus.dataset.tone || '',
            hintIndex: Array.from(partyGuestsEl.querySelectorAll('.guest-card')).findIndex((card) =>
              card.classList.contains('is-hint')
            ),
            countBadgeHidden: partyCountBadge.hidden,
            countBadge: partyCountBadge.textContent,
            listenHidden: partyListenBtn.hidden,
            nextHidden: partyNextBtn.hidden,
            dots: partyDots.children.length,
            flyCount: partyFlyLayer.children.length,
            text: partyScreen.innerText.replace(/\s+/g, ' ').trim(),
          },
          get: {
            state: getState,
            roundIndex: getRoundIndex,
            rounds: GET_ROUNDS.length,
            target: getRound.target,
            object: getRound.object,
            picks: getPicks.map((pick) => pick.type),
            objects: getObjects.map((obj) => obj.type),
            targetNum: getTargetNum.textContent,
            basketBadge: getBasketBadge.textContent,
            status: getStatus.textContent,
            statusTone: getStatus.dataset.tone || '',
            doneDisabled: getDoneBtn.disabled,
            doneHidden: getDoneBtn.hidden,
            nextHidden: getNextBtn.hidden,
            listenHidden: getListenBtn.hidden,
            dots: getDots.children.length,
            mistakes: getMistakes,
            rewardPopHidden: getRewardPop.hidden,
            rewardPopLabel: getRewardPop.querySelector('.reward-pop__label').textContent,
            rewardPopName: getRewardPop.querySelector('.reward-pop__name').textContent,
            rewardPopBonusHidden: getRewardPop.querySelector('.reward-pop__bonus').hidden,
            flyCount: getFlyLayer.children.length,
            text: getScreen.innerText.replace(/\s+/g, ' ').trim(),
          },
          aankh: {
            state: aankhState,
            roundIndex: aankhRoundIndex,
            rounds: AANKH_ROUNDS.length,
            target: aankhRound.target,
            object: aankhRound.object,
            objects: aankhObjects.map((obj) => ({
              oid: obj.oid,
              type: obj.type,
              x: obj.x,
              y: obj.y,
              picked: obj.picked,
            })),
            picks: aankhPicks.map((pick) => pick.type),
            picksGiven: aankhPicks
              .filter((pick) => pick.given)
              .map((pick) => ({ type: pick.type, count: pick.count })),
            leftPicks: aankhLeftPicks().length,
            myTokriItems: aankhMyTokriEl.querySelectorAll('.am-tokri__item').length,
            myTokriDisabled: Array.from(aankhMyTokriEl.querySelectorAll('.am-tokri__item')).every(
              (btn) => btn.disabled
            ),
            ammiTokriItems: aankhGivenCount,
            givenCount: aankhGivenCount,
            pendingPick: aankhPendingPick,
            countBadge: aankhCountBadge.hidden ? '' : aankhCountBadge.textContent,
            countBadgeHidden: aankhCountBadge.hidden,
            targetNum: aankhTargetNum.textContent,
            player: { x: Number(aankhPos.x.toFixed(1)), y: Number(aankhPos.y.toFixed(1)) },
            nearAmma: aankhNearAmma,
            dragging: aankhDragging,
            walking: aankhPlayerEl.classList.contains('is-walking'),
            status: aankhStatus.textContent,
            statusTone: aankhStatus.dataset.tone || '',
            nextHidden: aankhNextBtn.hidden,
            listenHidden: aankhListenBtn.hidden,
            myEmptyHidden: aankhMyEmptyEl.hidden,
            ammiEmptyHidden: aankhAmmaEmptyEl.hidden,
            dockHint: aankhDockHintEl.textContent,
            dockHintTone: aankhDockHintEl.dataset.tone || '',
            ammiClass: aankhAmmaEl.className,
            hasMoved: aankhSceneEl.classList.contains('has-moved'),
            dots: aankhDots.children.length,
            mistakes: aankhMistakes,
            rewardPopHidden: aankhRewardPop.hidden,
            rewardPopLabel: aankhRewardPop.querySelector('.reward-pop__label').textContent,
            rewardPopName: aankhRewardPop.querySelector('.reward-pop__name').textContent,
            rewardPopBonusHidden: aankhRewardPop.querySelector('.reward-pop__bonus').hidden,
            text: aankhScreen.innerText.replace(/\s+/g, ' ').trim(),
          },
          bazaar: {
            state: bazaarState,
            roundIndex: bazaarRoundIndex,
            rounds: BAZAAR_ROUNDS.length,
            target: bazaarRound.target,
            object: bazaarRound.object,
            targetNum: bazaarTargetNum.textContent,
            items: bazaarItems.map((item) => ({ id: item.id, type: item.type, taken: item.taken })),
            picks: bazaarPicks.map((pick) => pick.type),
            picksCount: bazaarPicks.length,
            pendingId: bazaarPendingId,
            trolleyItems: bazaarTrolleyItemsEl.querySelectorAll('.bz-trolley__item').length,
            countBadge: bazaarCountBadge.hidden ? '' : bazaarCountBadge.textContent,
            countBadgeHidden: bazaarCountBadge.hidden,
            status: bazaarStatus.textContent,
            statusTone: bazaarStatus.dataset.tone || '',
            hint: bazaarHintEl.textContent,
            hintTone: bazaarHintEl.dataset.tone || '',
            checkoutDisabled: bazaarCheckoutBtn.disabled,
            checkoutReady: bazaarCheckoutBtn.classList.contains('is-ready'),
            nextHidden: bazaarNextBtn.hidden,
            listenHidden: bazaarListenBtn.hidden,
            trolleyEmptyHidden: bazaarTrolleyEmptyEl.hidden,
            dragging: Boolean(bazaarDrag),
            dots: bazaarDots.children.length,
            mistakes: bazaarMistakes,
            rewardPopHidden: bazaarRewardPop.hidden,
            rewardPopLabel: bazaarRewardPop.querySelector('.reward-pop__label').textContent,
            rewardPopName: bazaarRewardPop.querySelector('.reward-pop__name').textContent,
            rewardPopBonusHidden: bazaarRewardPop.querySelector('.reward-pop__bonus').hidden,
            text: bazaarScreen.innerText.replace(/\s+/g, ' ').trim(),
          },
          tell: {
            state: tellState,
            roundIndex: tellRoundIndex,
            rounds: TELL_ROUNDS.length,
            thing: tellRound.thing,
            singular: tellRound.singular,
            plural: tellRound.plural,
            target: tellRound.count,
            count: tellRound.count,
            boardItems: tellBoardEl.children.length,
            boardLabels: Array.from(tellBoardEl.querySelectorAll('.tell-item svg')).length,
            answerBadgeHidden: tellAnswerBadge.hidden,
            answerNum: tellAnswerNum.textContent,
            answerLabel: tellAnswerLabel.textContent,
            status: tellStatus.textContent,
            statusTone: tellStatus.dataset.tone || '',
            hint: tellHintEl.textContent,
            listenDisabled: tellListenBtn.disabled,
            nextHidden: tellNextBtn.hidden,
            dots: tellDots.children.length,
            rewardPopHidden: tellRewardPop.hidden,
            rewardPopLabel: tellRewardPop.querySelector('.reward-pop__label').textContent,
            rewardPopName: tellRewardPop.querySelector('.reward-pop__name').textContent,
            rewardPopBonusHidden: tellRewardPop.querySelector('.reward-pop__bonus').hidden,
            session: TELL_ROUNDS.map((round) => ({ thing: round.thing, count: round.count })),
            text: tellScreen.innerText.replace(/\s+/g, ' ').trim(),
          },
          chart: {
            state: chartState,
            index: chartIndex,
            size: CHART_SIZE,
            gridCards: chartGridEl.children.length,
            readCards: chartGridEl.querySelectorAll('.chart-card.is-read').length,
            highlighted: chartGridEl.querySelectorAll('.chart-card.is-speaking').length,
            activeNumber: chartCards[chartIndex] ? Number(chartCards[chartIndex].dataset.number) : 0,
            activeWord: chartCards[chartIndex]
              ? chartCards[chartIndex].querySelector('.chart-card__word').textContent
              : '',
            firstNumber: chartCards[0] ? chartCards[0].dataset.number : '',
            lastNumber: chartCards[CHART_SIZE - 1] ? chartCards[CHART_SIZE - 1].dataset.number : '',
            firstWord: chartCards[0] ? chartCards[0].querySelector('.chart-card__word').textContent : '',
            lastWord: chartCards[CHART_SIZE - 1]
              ? chartCards[CHART_SIZE - 1].querySelector('.chart-card__word').textContent
              : '',
            status: chartStatus.textContent,
            statusTone: chartStatus.dataset.tone || '',
            hint: chartHintEl.textContent,
            playLabel: chartPlayBtn.textContent,
            restartLabel: chartRestartBtn.textContent,
            text: chartScreen.innerText.replace(/\s+/g, ' ').trim(),
          },
          doneMode,
          doneEyebrow: doneEyebrow.textContent,
          doneTitle: doneTitle.textContent,
          doneSub: doneSub.textContent,
          rewards: {
            stickers: rewards.stickers.slice(),
            stars: rewards.stars,
            rounds: rewards.rounds,
            bookPill: stickerProgressPill.textContent,
            sparkle: sparklePill.hidden ? '' : sparklePill.textContent,
            collectedTiles: stickerGrid.querySelectorAll('button.sticker-tile').length,
            lockedTiles: stickerGrid.querySelectorAll('.sticker-tile.is-locked').length,
            playPopHidden: playRewardPop.hidden,
            playPopLabel: playRewardPop.querySelector('.reward-pop__label').textContent,
            playPopName: playRewardPop.querySelector('.reward-pop__name').textContent,
            playPopBonusHidden: playRewardPop.querySelector('.reward-pop__bonus').hidden,
            partyPopHidden: partyRewardPop.hidden,
            partyPopLabel: partyRewardPop.querySelector('.reward-pop__label').textContent,
            partyPopName: partyRewardPop.querySelector('.reward-pop__name').textContent,
            partyPopBonusHidden: partyRewardPop.querySelector('.reward-pop__bonus').hidden,
          },
        };
      },
      resetRewards() {
        rewards = { stickers: [], stars: 0, rounds: 0 };
        saveRewards();
        renderStickerBook();
        return rewards;
      },
      hear(text) {
        return handleSpokenCount(text);
      },
      hearAlternatives(texts) {
        return handleSpokenCountAlternatives(Array.isArray(texts) ? texts.slice() : [String(texts || '')]);
      },
    };
    window.__tenaliTots = window.__beatBuddy;
  }
})();
