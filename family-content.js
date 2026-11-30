// Family Game Night: the all-ages content pack.
// Loaded instead of content.js / forfeits.js / sexed.js / evening-deck.js / camera-prompts.js /
// pose-cards.js, so the family page never downloads or holds any adult card text.
// The engine still expects the same global shapes — every deck below is complete but wholesome.
(function () {
  const card = (t, sec) => ({ t, tags: [], sec: sec || 0 });
  const tie = (t, sec) => ({ t, tags: [], sec: sec || 30, alt: null, kind: 'tie' });

  window.LEVELS = [
    { name: 'Warm-up', emoji: '🌱', hue: 'mild' },
    { name: 'Silly', emoji: '😄', hue: 'mild' },
    { name: 'Party', emoji: '🎉', hue: 'mild' },
    { name: 'Wild', emoji: '🌀', hue: 'mild' },
    { name: 'Champion', emoji: '🏆', hue: 'mild' },
  ];
  window.TAGS = [];
  window.TAG_DEFAULT_OFF = [];
  window.TAG_SETUP_HIDDEN = [];

  // ---- Truth / dare / would-you-rather / match-up / send banks (kept for engine paths) ----
  window.DECK = {
    truth: [
      [card('What’s the best film you’ve seen this year — and why?'), card('Which food combination do you love that everyone else finds weird?'), card('What’s your dream holiday, day by day?'), card('What’s a talent you have that most people here don’t know about?'), card('What’s the funniest thing that happened to you this month?'), card('What’s the best present you’ve ever been given?')],
      [card('Which song do you sing loudly when nobody is listening?'), card('What’s the worst haircut you’ve ever had?'), card('What did you want to be when you grew up?'), card('What’s something you tried once and will never do again?'), card('Who is your celebrity lookalike, according to other people?'), card('What’s your most useless talent?')],
      [card('What’s a small thing that instantly ruins your mood?'), card('What’s your guiltiest pleasure?'), card('What’s the most spontaneous thing you’ve ever done?'), card('How would you spend a completely free day, no obligations?'), card('What’s the strangest dream you can remember?'), card('What’s the last thing that made you cry with laughter?')],
      [card('If you could change one rule in the world, what would it be?'), card('What would your villain origin story be?'), card('What’s a skill you’d love to master?'), card('What’s your spirit animal — and why?'), card('What’s the best advice anyone has given you?'), card('What would you tell your ten-year-old self?')],
      [card('Describe your perfect day from morning to night.'), card('What are you proudest of that isn’t on a CV?'), card('What’s one thing you want to learn this year?'), card('Who shaped you most, and how?'), card('What would you do with a million, no strings attached?'), card('What do you hope people say about you when you’re not in the room?')],
    ],
    dare: [
      [card('Speak in a robot voice until your next turn.', 30), card('Give the room a ten-second standing ovation.', 10), card('Do your best impression of an animal.', 15), card('Sing “Happy Birthday” to everyone, like you mean it.', 20), card('Tell a joke — the worse, the better.', 20), card('Balance a spoon on your nose for ten seconds.', 10)],
      [card('Talk in an accent until your next turn.', 30), card('Do ten jumping jacks.', 15), card('Dance for twenty seconds with no music.', 20), card('Say the alphabet backwards.', 20), card('Kindly impersonate someone in the room.', 20), card('Make up a rhyme about the player on your left.', 20)],
      [card('Hold a plank for twenty seconds.', 20), card('Sing the chorus of any song you know.', 20), card('Do a runway walk across the room.', 15), card('Tell a thirty-second story with a plot twist.', 30), card('Speak only in questions until your next turn.', 30), card('Do your best celebrity impression.', 20)],
      [card('Perform a twenty-second interpretive dance of “doing laundry”.', 20), card('Invent a superhero name and power for yourself.', 20), card('Do a magic trick — real or invented.', 20), card('Recite a nursery rhyme like a Shakespearean actor.', 20), card('Hold a wall sit for twenty seconds.', 20), card('Talk like a pirate for one round.', 30)],
      [card('Perform a thirty-second advert for an ordinary object nearby.', 30), card('Do a stand-up bit about your day.', 30), card('Lead the group in a twenty-second stretch.', 20), card('Beatbox for fifteen seconds.', 15), card('Act out your morning routine in mime.', 30), card('Give a dramatic reading of a snack label.', 20)],
    ],
    wyr: [
      [['Beach holiday', 'Mountain cabin'], ['Pizza night', 'Taco night'], ['Early bird', 'Night owl'], ['Film at home', 'Cinema trip'], ['Board games', 'Video games'], ['Snow', 'Sunshine']],
      [['Sweet breakfast', 'Savoury breakfast'], ['Texting', 'Phone calls'], ['Window seat', 'Aisle seat'], ['Cat person', 'Dog person'], ['One big gift', 'Lots of small gifts'], ['Plan everything', 'Wing it']],
      [['Read the book', 'Watch the film'], ['Fame', 'Fortune'], ['Time travel to the past', 'Time travel to the future'], ['Never lose your keys', 'Never lose your phone'], ['Always be five minutes early', 'Always be five minutes late'], ['Cook every meal', 'Never cook again']],
      [['Be the funniest person in the room', 'Be the smartest'], ['Live by the sea', 'Live in the city'], ['Have a robot butler', 'Have a self-driving car'], ['Speak every language', 'Play every instrument'], ['Always tell the truth', 'Never hurt anyone’s feelings'], ['Win the lottery', 'Find your dream job']],
      [['A week with no screens', 'A week with no sugar'], ['Know your future', 'Change your past'], ['Be a great leader', 'Be a great friend'], ['Travel for a year', 'Own your dream home'], ['Instant mastery of one skill', 'A year of perfect health'], ['A quiet life', 'An adventurous one']],
    ],
    match: [
      [card('A film night with popcorn'), card('A picnic in the park'), card('A board-game afternoon'), card('A bike ride'), card('Baking something together'), card('A day at the beach')],
      [card('A karaoke night'), card('A road trip'), card('A museum day'), card('A cooking challenge'), card('A hike'), card('A games tournament')],
      [card('A camping weekend'), card('A theme-park day'), card('A pottery class'), card('A city break'), card('A quiz night'), card('A garden project')],
      [card('A stargazing night'), card('A long train journey'), card('A volunteer day'), card('A photography walk'), card('A street-food tour'), card('A puzzle marathon')],
      [card('A surprise day out'), card('A family talent show'), card('A homemade escape room'), card('A beach sunrise'), card('A big reunion meal'), card('A year of monthly adventures')],
    ],
    dice: {
      act: [['High-five', 'Compliment', 'Cheer for', 'Bow to'], ['High-five', 'Compliment', 'Cheer for', 'Bow to'], ['High-five', 'Compliment', 'Cheer for', 'Bow to'], ['High-five', 'Compliment', 'Cheer for', 'Bow to']],
      place: [['{P}’s best joke', '{P}’s dance move', '{P}’s choice of snack', '{P}’s last win']],
      sec: [10, 15, 20, 30],
    },
    send: [
      [card('Tell {M} your favourite thing about them — one sentence.', 20), card('Give {M} a high five and a compliment.', 10), card('Sing one line of a song to {M}.', 15), card('Do a ten-second happy dance for {M}.', 10), card('Tell {M} a joke.', 20), card('Draw {M} a tiny portrait in the air.', 20)],
      [card('Do your best impression of {M}.', 20), card('Make up a nickname for {M} and explain it.', 20), card('Give {M} a thirty-second shoulder massage.', 30), card('Dedicate a song to {M} — just the title.', 15), card('Tell {M} about the first time you met them.', 30), card('Do a celebratory lap for {M}.', 15)],
      [card('Give {M} a two-minute story about your best day together.', 60), card('Teach {M} a silly handshake.', 30), card('Do a dramatic reading of {M}’s last text.', 20), card('Compliment {M} in three different accents.', 30), card('Draw {M} a thank-you card on your phone.', 45), card('Perform {M}’s victory dance with them.', 20)],
      [card('Let {M} choose your next snack.', 10), card('Let {M} pick your ringtone for an hour.', 10), card('Let {M} give you a silly hairstyle.', 30), card('Let {M} choose your next game.', 10), card('Let {M} read out your last search history — you choose the item.', 30), card('Swap seats with {M} for the next game.', 30)],
      [card('Give a toast to {M} — thirty seconds, make it good.', 30), card('Write {M} a two-line poem on the spot.', 45), card('Present {M} with an imaginary award.', 20), card('Do a full lap of honour for {M}.', 20), card('Give {M} the floor for one minute to brag.', 60), card('End the night by thanking {M} for playing.', 20)],
    ],
    cuddle: 'Group photo! Everyone squeeze in for one picture — then pick the next game. 📸',
  };

  // ---- Forfeits: playful, never spicy, and only reachable if a save arrives half-configured ----
  window.FORFEITS = [
    [card('Do ten star jumps. The room counts out loud.', 20), card('Sing the chorus of any song, standing on one leg.', 20), card('Tell a joke — if nobody laughs, tell another.', 25), card('Speak in a robot voice until your next turn.', 30), card('Give everyone in the room a compliment.', 20), card('Do your best animal impression.', 15), card('Balance a spoon on your nose for ten seconds.', 10), card('Do a ten-second victory dance.', 10)],
    [card('Do fifteen jumping jacks while spelling your name.', 25), card('Talk in an accent until your next turn.', 30), card('Make up a rhyme about the last game.', 25), card('Act out your favourite film in thirty seconds.', 30), card('Hold a plank for twenty seconds.', 20), card('Say the alphabet backwards.', 20), card('Do a runway walk across the room.', 15), card('Laugh like a villain for ten seconds.', 10)],
    [card('Perform an interpretive dance of the last game.', 30), card('Tell a story that starts “No way, this actually happened…”.', 40), card('Do your best celebrity impression.', 20), card('Sing a song but replace every word with “banana”.', 30), card('Do twenty squats while reciting a nursery rhyme.', 40), card('Speak only in questions until your next turn.', 30), card('Do a magic trick — real or invented.', 20), card('Give a dramatic reading of a snack label.', 25)],
    [card('Perform a one-minute stand-up set about your day.', 60), card('Invent a superhero and present their origin story.', 45), card('Do a thirty-second weather report for the room.', 30), card('Teach the group a dance move, then perform it together.', 40), card('Read out a text message like a Shakespearean monologue.', 30), card('Do a wall sit for thirty seconds while telling a joke.', 40), card('Host a thirty-second quiz question for the group.', 30), card('Speak like a sports commentator for the next round.', 60)],
    [card('Give a two-minute acceptance speech for an imaginary award.', 120), card('Perform a full advert for an object in the room.', 45), card('Do a whole lap of honour with a victory song.', 30), card('Let the group choose a talent for you to perform — within reason.', 60), card('Do a dramatic reading of the game rules.', 40), card('Host a one-question trivia round and reveal the answer dramatically.', 45), card('Sing the national anthem of an imaginary country you invent.', 40), card('Take a silly group photo — everyone must pose.', 30)],
  ];

  // ---- Tie cards: a real deck, all-ages ----
  window.TIE_CARDS = [
    [tie('Tie! Rock-paper-scissors — winner picks the next game.'), tie('Tie! Both name your favourite moment of the night so far.', 30), tie('Tie! Trade one compliment each.', 20), tie('Tie! Do a simultaneous victory pose. Hold it for ten seconds.', 10), tie('Tie! Both hum the same song — see if you match.', 20), tie('Tie! Give each other a high five and say “good game”.', 10), tie('Tie! Both invent a handshake for the night.', 30), tie('Tie! Each pick a snack for the other.', 15)],
    [tie('Tie! Best-of-three thumb war — winner chooses the next game.', 20), tie('Tie! Both tell a one-line joke. The room votes.', 30), tie('Tie! Speed-round rock-paper-scissors: first to three.', 20), tie('Tie! Both do ten seconds of your best dance.', 10), tie('Tie! Trade a fun fact nobody here knows.', 20), tie('Tie! Both draw the same animal in ten seconds — compare.', 20), tie('Tie! Coin flip: winner picks the next game, loser picks the snack.', 10), tie('Tie! Both say the alphabet backwards — first to finish wins.', 20)],
    [tie('Tie! Sudden death: one round of rock-paper-scissors for the next pick.', 15), tie('Tie! Both balance on one leg — last one standing picks.', 30), tie('Tie! Both do a plank — longest holds picks the next game.', 30), tie('Tie! Both try to make the other laugh in twenty seconds.', 20), tie('Tie! Best impression of an animal wins the pick.', 20), tie('Tie! Both sing one line — the room picks the winner.', 20), tie('Tie! Rock-paper-scissors, best of five.', 30), tie('Tie! Both tell a story in three words. Room votes.', 30)],
    [tie('Tie! One-minute talent showdown — the room picks the winner.', 60), tie('Tie! Both do your best superhero landing. Hold it.', 20), tie('Tie! Both invent a new game in thirty seconds and pitch it.', 30), tie('Tie! Both do a dramatic reading of the same line.', 30), tie('Tie! Both draw the same scene with your eyes closed.', 30), tie('Tie! Dance-off: fifteen seconds each, room votes.', 30), tie('Tie! Both make up a rap about the night — one verse each.', 40), tie('Tie! Both do a cartwheel or your best attempt. Room decides.', 20)],
    [tie('Tie! Grand final: rock-paper-scissors, best of seven.', 40), tie('Tie! Both give a thirty-second victory speech — room votes.', 60), tie('Tie! Both perform a full lap of honour.', 20), tie('Tie! Both do your best impression of the other player.', 30), tie('Tie! Both invent and perform a new celebration dance.', 30), tie('Tie! Both answer “what was the funniest moment tonight?” — room picks.', 30), tie('Tie! Both balance a spoon on your nose — longest wins.', 20), tie('Tie! Both take a dramatic group photo pose. Room votes.', 30)],
  ];
  window.TIE_X = [];
  window.TIE_TAGS = [Array(8).fill([[], []]), Array(8).fill([[], []]), Array(8).fill([[], []]), Array(8).fill([[], []]), Array(8).fill([[], []])];

  // ---- Wild cards at every third game ----
  window.WILDS = [
    [card('Dance break: everyone stand up and dance for twenty seconds.', 20), card('Snack break — everyone grab a drink.', 30), card('Group selfie, silly faces only.', 30), card('Everyone swap seats.', 10), card('Compliment circle: one compliment each.', 20), card('Ten-second stretch break.', 10)],
    [card('Air-guitar solo — fifteen seconds, full commitment.', 15), card('Everyone does their best animal noise.', 10), card('Tell the room one thing that made you laugh today.', 20), card('Group high five, everyone at once.', 10), card('Choose the next game by rock-paper-scissors.', 15), card('Do a group victory pose.', 15)],
    [card('Talent break: anyone who wants to, show one trick.', 30), card('Everyone invent a new rule for the next game.', 30), card('Group dance to one chorus.', 20), card('Tell a joke, anyone, now.', 20), card('Everyone balance on one leg — last wins a point.', 20), card('Swap phones and read out your last notification (only if you’re comfortable).', 30)],
    [card('One-minute group story: each player adds a sentence.', 60), card('Everyone perform a group stretch.', 20), card('Impromptu karaoke: one chorus, everyone joins.', 30), card('Choose a team name for the night.', 20), card('Do a group cartwheel attempt (safely).', 20), card('Photo break: recreate a famous film poster.', 30)],
    [card('Champion’s challenge: the leader picks a group dance move.', 30), card('Everyone gives the leader a round of applause.', 15), card('Group photo with the scoreboard.', 30), card('One-minute group dance party.', 60), card('Everyone shares their favourite moment of the night.', 30), card('Final group high five — then back to the games.', 10)],
  ];

  // ---- Triggers (only used when a game calls a bust/sunk toast) ----
  const line = (t) => ({ t });
  window.TRIGGERS = {
    bust: [line('Bust! So close.'), line('Bust — the next game is yours to pick.'), line('Bust! Shake it off and go again.'), line('Bust — dramatic pause, then carry on.'), line('Bust! The room demands a rematch.')],
    sunk: [line('Sunk! Great shot.'), line('Sunk — take a bow.'), line('Sunk! The crowd goes wild.'), line('Sunk — that one counts double in style.'), line('Sunk! New personal best.')],
    bustTags: [[[], []], [[], []], [[], []], [[], []], [[], []]],
    sunkTags: [[[], []], [[], []], [[], []], [[], []], [[], []]],
  };
  window.HM_TOASTS = {};
  window.HM_REQUESTS = [
    [card('Pick the next game for the group.', 10), card('Choose the next snack.', 10), card('Pick a song for the next round.', 10), card('Choose your seat for the next game.', 10), card('Pick a celebration dance for the winner.', 10), card('Choose the next round’s team names.', 10)],
    [card('Ask the group for a compliment.', 15), card('Ask for a thirty-second shoulder massage from the player on your right.', 30), card('Ask someone to tell their best joke.', 20), card('Ask for a glass of water — delivered with a bow.', 15), card('Ask the group to sing one line of a song.', 20), card('Ask for a dramatic reading of your last message.', 20)],
    [card('Ask for a one-minute story from the player on your left.', 60), card('Ask for a group dance break.', 30), card('Ask someone to draw your portrait in thirty seconds.', 30), card('Ask for a round of applause.', 10), card('Ask the group to invent a nickname for you.', 20), card('Ask for a snack of your choice.', 20)],
    [card('Ask for a two-minute talent show from anyone willing.', 120), card('Ask for a group photo in silly poses.', 30), card('Ask someone to teach you a dance move.', 40), card('Ask for a dramatic reading of the game rules.', 30), card('Ask for a victory lap from the last winner.', 20), card('Ask the group to vote on your best quality.', 20)],
    [card('Ask for a toast in your honour.', 30), card('Ask for a group bow.', 10), card('Ask for a one-minute victory speech.', 60), card('Ask the group to create a new house rule.', 30), card('Ask for a group dance party.', 60), card('Ask for a final group photo.', 30)],
  ];
  window.HM_MEDIA = { photo: [[], [], [], [], []], video: [[], [], [], [], []] };

  // Engine paths that read EVENING expect the same shape.
  window.EVENING = { wilds: window.WILDS, dares: window.FORFEITS };

  // ---- Charades bank: 120 actable all-ages prompts ----
  const CHARADES = [
    'Cat', 'Dog', 'Elephant', 'Kangaroo', 'Penguin', 'Monkey', 'Robot', 'Superhero', 'Chef', 'Doctor',
    'Astronaut', 'Firefighter', 'Teacher', 'Singer', 'Dancer', 'Footballer', 'Swimmer', 'Magician', 'Pirate', 'Ninja',
    'Brushing teeth', 'Tying shoelaces', 'Riding a bike', 'Flying a kite', 'Making a sandwich', 'Blowing out candles', 'Wrapping a present', 'Taking a selfie', 'Sneezing', 'Yawning',
    'Laughing', 'Crying', 'Sleeping', 'Waking up late', 'Running for a bus', 'Hiccups', 'Sunburn', 'A snowball fight', 'Hula hooping', 'Jumping rope',
    'A cartwheel', 'Push-ups', 'Yoga', 'Fishing', 'Gardening', 'Washing dishes', 'Vacuuming', 'An alarm clock', 'Lost keys', 'A phone battery dying',
    'Wi-Fi not working', 'Ice cream melting', 'Popcorn popping', 'A balloon animal', 'A paper plane', 'An origami frog', 'A tornado', 'A volcano', 'A rainbow', 'Lightning',
    'A full moon', 'A campfire', 'A beach day', 'Building a snowman', 'Decorating a tree', 'A birthday cake', 'A wedding', 'A rollercoaster', 'A Ferris wheel', 'A carousel',
    'A trampoline', 'A pillow fight', 'Hide and seek', 'Tag', 'Musical chairs', 'Simon says', 'Karaoke', 'Movie night', 'Board game night', 'A picnic',
    'A barbecue', 'A road trip', 'An airport', 'A hotel', 'A taxi', 'A traffic jam', 'Grocery shopping', 'The dentist', 'A haircut', 'Eye drops',
    'Sunscreen', 'A mosquito', 'A spider', 'A snake', 'A dolphin', 'An octopus', 'A dinosaur', 'A unicorn', 'A dragon', 'A ghost',
    'A wizard', 'A knight', 'A castle', 'A treasure map', 'An erupting volcano', 'A shipwreck', 'A lighthouse', 'A windmill', 'A bridge', 'A rocket launch',
    'An alien', 'A planet', 'A telescope', 'A microscope', 'A pencil', 'A paintbrush', 'Scissors', 'A backpack', 'A sandwich', 'Popcorn',
    'A donut', 'A lollipop', 'A birthday card', 'A snow globe', 'A music box', 'A jack-in-the-box', 'A rubber duck', 'A teddy bear', 'A kite string tangled', 'A puddle',
  ];
  // Engine paths read [level] only; the same big bank is safe at every tier.
  window.HM_FAMILY_WORDS = [CHARADES, CHARADES, CHARADES, CHARADES, CHARADES];

  // ---- Draw bank: 120 sketchable prompts ----
  const DRAW = [
    'House', 'Tree', 'Sun', 'Moon', 'Star', 'Cloud', 'Rain', 'Umbrella', 'Rainbow', 'Mountain',
    'River', 'Boat', 'Car', 'Bus', 'Train', 'Plane', 'Rocket', 'Bicycle', 'Skateboard', 'Balloon',
    'Kite', 'Gift', 'Cake', 'Candle', 'Cupcake', 'Ice cream', 'Pizza', 'Apple', 'Banana', 'Strawberry',
    'Watermelon', 'Fish', 'Cat', 'Dog', 'Bird', 'Butterfly', 'Bee', 'Spider', 'Octopus', 'Dinosaur',
    'Robot', 'Snowman', 'Ghost', 'Crown', 'Hat', 'Shoe', 'Glasses', 'Phone', 'Laptop', 'Camera',
    'Clock', 'Key', 'Door', 'Window', 'Chair', 'Table', 'Bed', 'Lamp', 'TV', 'Guitar',
    'Drum', 'Piano', 'Football', 'Basketball', 'Tennis racket', 'Goal', 'Swings', 'Slide', 'Pool', 'Beach',
    'Palm tree', 'Campfire', 'Tent', 'Map', 'Compass', 'Treasure chest', 'Anchor', 'Lighthouse', 'Windmill', 'Bridge',
    'Castle', 'Rocket launch', 'Alien', 'Planet', 'Telescope', 'Microscope', 'Pencil', 'Paintbrush', 'Scissors', 'Backpack',
    'Sandwich', 'Popcorn', 'Donut', 'Lollipop', 'Cup of tea', 'Milkshake', 'Pancake stack', 'Cookie', 'Cheese', 'Carrot',
    'Snowflake', 'Pine tree', 'Flower', 'Cactus', 'Mushroom', 'Snail', 'Frog', 'Owl', 'Fox', 'Panda',
    'Lion', 'Giraffe', 'Pirate ship', 'Submarine', 'Helicopter', 'Hot-air balloon', 'Traffic light', 'Mailbox', 'Bench', 'Fountain',
  ];
  window.HM_FAMILY_DRAWS = [DRAW, DRAW, DRAW, DRAW, DRAW];

  // ---- Quiz: five clean question sets ----
  const Q = (q, opts) => [q, opts];
  window.HM_FAMILY_QUIZ = [
    [Q('What’s {S}’s favourite pizza topping?', ['Pepperoni', 'Mushroom', 'Pineapple', 'Just cheese']), Q('Which season does {S} like best?', ['Spring', 'Summer', 'Autumn', 'Winter']), Q('What’s {S}’s ideal weekend?', ['A lie-in', 'An adventure', 'Friends over', 'A quiet film']), Q('Which pet would {S} choose?', ['Dog', 'Cat', 'Fish', 'None']), Q('What does {S} order at a café?', ['Coffee', 'Tea', 'Hot chocolate', 'Just water'])],
    [Q('Is {S} a morning person or a night owl?', ['Morning', 'Night', 'Both', 'Neither']), Q('Tea or coffee for {S}?', ['Tea', 'Coffee', 'Neither', 'Depends']), Q('Beach or mountains for {S}?', ['Beach', 'Mountains', 'City', 'Countryside']), Q('Text or call?', ['Text', 'Call', 'Voice note', 'In person']), Q('Sweet or savoury?', ['Sweet', 'Savoury', 'Both', 'Neither'])],
    [Q('What’s {S}’s hidden talent?', ['Music', 'Sport', 'Cooking', 'Nothing hidden — all on show']), Q('What’s {S}’s biggest fear?', ['Spiders', 'Heights', 'Public speaking', 'Being late']), Q('What did {S} want to be as a child?', ['Astronaut', 'Teacher', 'Footballer', 'Artist']), Q('Which chore does {S} dread most?', ['Washing up', 'Laundry', 'Cleaning the bathroom', 'Ironing']), Q('Which superpower would {S} pick?', ['Flying', 'Invisibility', 'Time travel', 'Super strength'])],
    [Q('Who is most likely to be late?', ['{S}', '{O}', 'Both', 'Neither']), Q('Who cries at films?', ['{S}', '{O}', 'Both', 'Neither']), Q('Who is the better cook?', ['{S}', '{O}', 'A tie', 'Neither']), Q('Who is funnier?', ['{S}', '{O}', 'A tie', 'Neither']), Q('Who is more adventurous?', ['{S}', '{O}', 'A tie', 'Neither'])],
    [Q('What makes {S} laugh hardest?', ['A silly joke', 'A funny story', 'A film', 'A friend']), Q('What’s {S} proudest of?', ['Family', 'Friends', 'Work', 'A personal goal']), Q('What would {S} do with a free afternoon?', ['Read', 'Sleep', 'Go out', 'Make something']), Q('How would {S} describe themselves in one word?', ['Curious', 'Kind', 'Funny', 'Calm']), Q('What’s {S}’s idea of a perfect evening?', ['Film night', 'Games night', 'A meal out', 'A walk'])],
  ];

  // ---- Spicy Wordle replacement: clean five-letter words, all from the on-screen key dictionary ----
  // Every word is five letters and typed with the same on-screen keyboard, so guesses always validate.
  window.HM_FAMILY_WORDLE = [
    ['apple', 'A fruit that keeps the doctor away'], ['beach', 'Sand, waves and a towel'], ['dance', 'What you do when the music starts'],
    ['eagle', 'A bird with a sharp eye'], ['fairy', 'A tiny winged storybook character'], ['ghost', 'A friendly sheet at Halloween'],
    ['happy', 'The mood after a good game'], ['igloo', 'A house made of ice'], ['lemon', 'A sour yellow fruit'],
    ['magic', 'Tricks and spells'], ['ninja', 'A silent shadow warrior'], ['ocean', 'The big blue wet thing'],
    ['panda', 'Black-and-white bamboo fan'], ['queen', 'A crown wears this person'], ['robot', 'A machine that beeps'],
    ['sunny', 'Weather for a picnic'], ['tiger', 'A striped big cat'], ['vivid', 'Bright and full of colour'],
    ['whale', 'The biggest singer in the sea'], ['zebra', 'A striped African horse'], ['baker', 'The person behind the bread'],
    ['chess', 'The game of kings'], ['dream', 'A story in your sleep'], ['frost', 'A cold white morning'],
    ['giant', 'Very, very big'], ['laugh', 'The sound of a good joke'], ['mango', 'A sweet orange tropical fruit'],
    ['noble', 'Honourable and kind'], ['opera', 'Singing a story on stage'], ['piano', 'Black and white keys'],
    ['rainy', 'Umbrella weather'], ['smile', 'The curve that says hello'], ['tulip', 'A spring flower'],
    ['under', 'Below something'], ['waltz', 'A smooth dance in threes'], ['yacht', 'A fancy boat'],
    ['zesty', 'Full of flavour and energy'], ['brave', 'Not afraid'], ['crisp', 'A crunchy snack or cold air'],
    ['dough', 'What bread starts as'], ['flame', 'The bright part of a fire'], ['globe', 'A round map of the world'],
    ['horse', 'A galloping friend'], ['jelly', 'A wobbly dessert'], ['light', 'The opposite of dark'],
    ['night', 'When the stars come out'], ['olive', 'A small green fruit'], ['pearl', 'A treasure from an oyster'],
    ['quiet', 'Almost silent'], ['stone', 'A small rock'], ['wheat', 'The grain in bread'],
    ['yummy', 'Delicious'], ['cloud', 'A fluffy sky shape'], ['eager', 'Very keen'],
    ['fudge', 'A sweet treat'], ['grape', 'Small and purple'], ['hotel', 'A place to stay'],
    ['juice', 'A drink from fruit'], ['lucky', 'Good fortune'], ['movie', 'A story on a screen'],
    ['otter', 'A playful river swimmer'], ['pizza', 'A round cheesy favourite'], ['robin', 'A red-breasted bird'],
    ['sugar', 'Sweet and white'], ['toast', 'Bread, browned'], ['villa', 'A holiday house'],
    ['whisk', 'Beats eggs'], ['koala', 'A sleepy Australian tree-hugger'], ['kitty', 'A very small cat'],
    ['llama', 'A mountain animal with wool'], ['moose', 'The biggest deer in the woods'], ['hippo', 'A big river animal'],
    ['hello', 'The first thing you say'],
  ];

  // Word Hunt 7-letter bonus words, all-ages and all inside the game dictionary (validated on trace).
  window.HM_FAMILY_BONUS = ('kitchen picture writing teacher classic fortune honesty charity reunion contest endless genuine library morning holiday dolphin journey venture mystery').split(' ');
})();
