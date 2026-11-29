// Gender-specific explicit layer for a man/woman couple (used only when both players pick a gender and they differ).
// Keys: the doer's sex. {M} = the doer, {P} = the partner. Same tags and rules as FORFEITS: a card with r is a house-rule badge.
(function () {
  const f = (t, tags, sec, r, n) => ({ t, tags: tags || [], sec: sec || 0, r: r || null, n: n || 1 });
  window.SEXED = {
    forfeits: {
      2: {
        m: [
          f('Unhook {P}’s bra with one hand and kiss every inch you uncover.', ['strip'], 45),
          f('Kiss down {P}’s stomach to her panties and breathe on her through the fabric.', [], 45),
          f('Slide your hand inside {P}’s panties — fingertips only, slow circles.', [], 45),
          f('Suck {P}’s nipples, one each, until the timer ends.', ['oral'], 45),
          f('Press {P} against the wall and grind into her until she moans.', [], 45),
          f('Spank {P}’s bare ass five times — she counts out loud.', ['restraint'], 20),
          f('Play the next game in just your boxers, and she gets to palm you whenever she likes.', ['strip'], 0, '{M} in boxers, {P}’s hands free 😈'),
        ],
        f: [
          f('Unzip {P} with your teeth and rub him through his underwear until he’s rock hard.', ['strip'], 45),
          f('Kiss down {P}’s chest to his waistband and breathe on him through the fabric.', [], 45),
          f('Straddle {P} in your underwear and grind on his lap until the timer ends.', ['strip'], 45),
          f('Lick and bite {P}’s nipples while your hand rubs him over his pants.', ['oral'], 30),
          f('Take {P}’s hand and put it exactly where you want it.', [], 30),
          f('Bra off — play the next game topless, and he may touch whenever he likes.', ['strip'], 0, '{M} topless, {P}’s hands free 👀'),
          f('Bend over in front of {P}, take your panties off slowly, and hand them to him.', ['strip'], 30),
        ],
      },
      3: {
        m: [
          f('Go down on {P} — lick her clit slowly until the timer ends.', ['oral'], 60),
          f('Finger {P} with two fingers while she sets the pace.', [], 60),
          f('Eat {P} out while she holds your head exactly where she wants it.', ['oral'], 60),
          f('Bend {P} over the couch and tease her with your cock — no entry yet.', [], 45),
          f('Send {P} a photo of how hard you are right now.', ['photos'], 60),
          f('Play the next game with your cock out — {P} may stroke it whenever she likes.', ['strip'], 0, '{M}’s cock out, {P}’s toy 🍆'),
          f('Use a vibrator on {P}’s clit while you kiss her neck.', ['toys'], 60),
          f('Lick {P} from behind while she’s on all fours.', ['oral'], 60),
          f('Suck {P}’s toes and kiss up her legs during the whole next game.', [], 0, '{M} worships {P}’s legs all game 🦶', 1),
        ],
        f: [
          f('Suck {P}’s cock for 30 seconds — eye contact the whole time.', ['oral'], 30),
          f('Stroke {P} slowly with lube or spit. Stop if he gets too close.', [], 60),
          f('Lick {P} from base to tip five times, painfully slowly.', ['oral'], 30),
          f('Sit on {P}’s face until the timer ends.', ['oral'], 60),
          f('Send {P} a topless photo — or a 10-second video of you touching yourself.', ['photos'], 60),
          f('Play the next game topless on {P}’s lap, his hands on your breasts.', ['strip'], 0, '{M} topless on {P}’s lap 🔥'),
          f('Rub your breasts against {P}’s cock — no hands.', [], 45),
          f('Touch yourself in front of {P} with your legs open. He only watches.', ['self'], 60),
          f('Keep a hand on {P}’s cock for the next 2 games — slow strokes when he scores.', [], 0, '{M}’s hand on {P} 2 games 🍆', 2),
        ],
      },
      4: {
        m: [
          f('Fuck {P} from behind for 60 seconds — as hard as she asks.', [], 60),
          f('Lay {P} on her back and eat her out until she comes or the timer ends.', ['oral'], 120),
          f('Fuck {P} missionary, slow and deep, until the timer ends.', [], 90),
          f('Pin {P}’s wrists above her head and fuck her for 60 seconds.', ['restraint'], 60),
          f('Make {P} come with your fingers and tongue before the next game starts.', ['oral'], 0),
          f('Film 15 seconds of you fucking {P}. Delete it together unless you both say keep.', ['photos'], 30),
          f('Bend {P} over, spank her twice, then fuck her for 45 seconds.', ['restraint'], 45),
          f('Cum wherever {P} tells you.', [], 0),
          f('Next 2 games: every point you lose, {P} rides your face for 10 seconds.', ['oral'], 0, '{M} lost point = {P} sits on his face 🔞', 2),
          f('Play the next game naked, cock inside {P} while she sits on your lap.', ['strip'], 0, '{M} inside {P} the whole game 🔞'),
        ],
        f: [
          f('Deepthroat {P} as far as you can for 30 seconds. No hands.', ['oral'], 30),
          f('Ride {P} reverse cowgirl until the timer ends.', [], 90),
          f('Ride {P} cowgirl — grind slow, then bounce hard for the last 20 seconds.', [], 90),
          f('Get on all fours. {P} fucks you from behind for 60 seconds.', [], 60),
          f('Suck {P} until he’s close, then stop. Do it twice.', ['oral'], 0),
          f('Let {P} cum wherever he wants.', [], 0),
          f('Next 2 games: every point you lose, suck {P} for 10 seconds.', ['oral'], 0, '{M} lost point = 10 s sucking {P} 🔞', 2),
          f('Film 15 seconds of you sucking {P}. Delete it together unless you both say keep.', ['photos', 'oral'], 30),
          f('Tie {P}’s hands and ride his face until the timer ends.', ['restraint', 'oral'], 90),
          f('Play the next game naked, sitting on {P}’s cock.', ['strip'], 0, '{M} riding {P} the whole game 🔞'),
        ],
      },
    },
    // Body parts by the TARGET’s sex (Wild and XXX dice/Memory moments)
    places: {
      3: { f: ['{P}’s breasts', '{P}’s nipples', '{P}’s inner thigh', '{P}’s ass', '{P}’s clit', '{P}’s neck'], m: ['{P}’s cock', '{P}’s balls', '{P}’s nipples', '{P}’s inner thigh', '{P}’s ass', '{P}’s neck'] },
      4: { f: ['{P}’s clit', '{P}’s pussy', '{P}’s nipples', '{P}’s ass', '{P}’s breasts', 'between {P}’s legs'], m: ['{P}’s cock', '{P}’s balls', 'the tip of {P}’s cock', '{P}’s nipples', '{P}’s ass', '{P}’s inner thigh'] },
    },
    // Triggers by the doer’s sex: [text, tags]
    bust: {
      3: { m: ['{M} goes down on {P} for 20 seconds 🔥', ['oral']], f: ['{M} sucks {P}’s cock for 20 seconds 🔥', ['oral']] },
      4: { m: ['{M} fucks {P} for 30 seconds — her choice of position 🔞', []], f: ['{M} rides {P} for 30 seconds 🔞', []] },
    },
    sunk: {
      2: { m: ['{M} loses his shirt and {P} gets 20 seconds of hands down his pants 🔥', ['strip']], f: ['{M} loses her top and {P} gets 20 seconds on her breasts 🔥', ['strip']] },
      3: { m: ['{M} strips and eats {P} out for 15 seconds 🔥', ['strip', 'oral']], f: ['{M} strips and sucks {P} for 15 seconds 🔥', ['strip', 'oral']] },
      4: { m: ['{M}: 45 seconds fucking {P} however she orders 🔞', []], f: ['{M}: 45 seconds riding {P} 🔞', []] },
    },
  };
})();
