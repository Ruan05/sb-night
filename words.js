// Hot Moves: word games pack. Word Hunt (Boggle-style drag-trace race) + Spicy Wordle.
// Both are real-time race-model games: every phone plays the same seeded puzzle and shares
// only compact progress (score / guesses). One-phone mode splits the screen (Word Hunt)
// or hands the phone over (Wordle). All dynamic strings pass through esc(); all peer data
// is coerced; the dictionary is an embedded compact blob (tasteful tease tier only —
// no anatomy terms; spicy effects ride the engine's moment/trig helpers).
(function () {
  const H = () => window.HM;
  const FAMILY = () => !!window.HM_FAMILY;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mulberry = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const N = (v, d, lo, hi) => { const n = v === null || v === '' ? NaN : Number(v); return Number.isFinite(n) ? clamp(n, lo == null ? -1e12 : lo, hi == null ? 1e12 : hi) : d; };
  const KK = ['h', 'g'];
  const now = () => Date.now();
  const typing = e => { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); };

  // Tracks every timer and listener so destroy() can clear them all.
  function life() {
    const iv = [], to = new Set(), ls = []; let raf = 0, alive = true;
    return {
      get alive() { return alive; },
      every(fn, ms) { iv.push(setInterval(() => { if (alive) fn(); }, ms)); },
      after(fn, ms) { const id = setTimeout(() => { to.delete(id); if (alive) fn(); }, ms); to.add(id); },
      on(t, ty, fn, o) { t.addEventListener(ty, fn, o); ls.push([t, ty, fn, o]); },
      kill() { alive = false; iv.forEach(clearInterval); to.forEach(clearTimeout); to.clear(); ls.forEach(([t, ty, fn, o]) => t.removeEventListener(ty, fn, o)); cancelAnimationFrame(raf); },
    };
  }

  // ======================= DICTIONARY (embedded compact blob) =======================
  // ~1.7k common 3–7 letter words, curated: real, spellable, in good taste.
  const BLOB = `
ace act add age ago aid ail aim air ale all and ant any ape apt arc are arm art ash ask ate awe axe aye
bad bag ban bar bat bay bed bee beg bet bid bin bit boa bow box boy bra bud bug bun bus but buy
cab can cap car cat cob cod cog con coo cop cot cow coy cry cub cue cup cut
dab dad dam day den dew did die dig dim din dip doe dog don dot dry dub dud due dug duo dye
ear eat eel egg ego elf elk elm emu end era err eve ewe eye
fad fan far fat fax fed fee few fig fin fir fit fix flu fly foe fog for fox fry fun fur
gag gap gas gel gem get gig gin god goo got gum gun gut gym
had ham has hat hay hem hen her hew hex hid him hip his hit hoe hog hop hot how hub hue hug hum hut
ice icy ill imp ink inn ion its ivy
jab jam jar jaw jay jet jig job jog jot joy jug
keg key kid kin kit
lab lad lag lap law lax lay led leg let lid lie lip lit lob log lot low
mad man map mar mat maw may men met mid mix mob mod mop mow mud mug
nap nay net new nib nil nip nit nod nor not nun nut
oak oar oat odd ode off oil old one opt orb ore our out owe owl own
pad pal pan par pat paw pay pea peg pen pep per pet pew pie pig pin pit ply pod pot pro pry pub pug pun pup put
rag ram ran rap rat raw ray red rib rid rig rim rip rob rod roe rot row rub rue rug rum run rut rye
sad sag sap sat saw say sea see set sew she shy sin sip sir sit six ski sky sly sob sod son sow soy spa spy sty sub sue sum sun
tab tad tag tan tap tar tax tea ten the thy tie tin tip toe ton too top tot tow toy try tub tug two
urn use van vat vex via vie vow
wad wag war was wax way web wed wee wet who why wig win wit woe wok won woo wow
yak yam yes yet yew you zap zip zoo
ache acid acre ahoy aide ally also alto amid area army away
baby back bake bald ball band bank bare bark barn base bath beam bean bear beat beef been beer bell belt bend bent best bike bill bind bird bite blew blob blot blow blue boat body bold bolt bomb bond bone book boom boot bore born boss both bowl brew brim brow buck bulb bulk bull bump burn bush bust busy
cage cake calf call calm came camp cane cape card care carp cart case cash cask cave cell cent chap chat chef chew chin chip chop cite city clad clam clan clap claw clay clip club clue coal coat code coil coin cold colt comb come cone cook cool cope copy cord core cork corn cost cove crab cram crew crib crop crow cube cute
dare dark dart dash data date dawn dead deaf deal dear debt deck deed deep deer deft dice diet dime dine dirt dish disk dive dock does dole doll dome done doom door dose dove down doze drag draw drew drip drop drum dual duck duct dude duel dull dune dusk dust duty
each earl earn ease east easy echo eddy edge edit emit envy epic euro even ever evil exam exit
face fact fade fail fair fake fall fame fang farm fast fate fear feat feed feel feet fell felt fern feud file fill film find fine fire firm fish fist five flag flap flat flaw flea fled flee flew flip flow foam foil fold folk fond food fool foot ford form fort foul four fowl free frog from fuel full fume fund funk fury fuse fuss
gain gale game gang gasp gate gave gaze gear gene germ gift girl gist give glad glen glow glue goal goat goes gold golf gone gong good gown grab gram gray grew grey grid grim grin grip grit grow gulf gull gulp guru gust
hair half hall halt hand hang hard hare harm harp hash hate haul have hawk head heal heap hear heat heel heir held hell helm help hemp herd here hero hers hide high hike hill hilt hint hive hoax hold hole holy home hone hood hoof hook hoop hope horn hose host hour huge hung hunt hurl hurt hymn
icon idea idle inch into iron isle itch item
jade jail jazz jeep joke jolt judo
keel keen keep kelp kept kick kind king kiss kite knee knew knit knob knot know
lace lack lady lake lamb lame lamp land lane lark lash lass last late lava lawn lazy lead leaf leak lean leap left lend lens lent less lest liar lick life lift like lily limb lime limp line link lint lion list live load loaf loan lock loft logo lone long look loom loop lord lose loss lost loud love luck lump lure
made maid mail main make male mall malt mane many mare mark mash mask mass mast mate math maze meal mean meat meek meet melt memo mend menu mere mesh mild mile milk mill mind mine mint miss mist mite moat mock mode mold mole monk mood moon more moss most moth move much mule muse must myth
nail name navy near neat neck need neon nest news next nice nine node none noon norm nose note noun
oath obey odds oily okay omen omit once only onto ooze opal open oven over
pace pack pact page pain pair palm pane park part pass past path peak pear peat peck peek peel peer pelt perk pest pick pier pike pile pill pine pink pint pipe pith pity plan play plea plod plot plow plug plum plus poem poet pole poll pond pony pool poor pore port pose posh post pour pray prey prim prod prop pull pulp pump punk pure push quit quiz
race rack racy raft rage raid rail rain rake ramp rank rare rash rate rave read real rear redo reef rein rely rest rice rich ride riff rift ripe rise risk rite road roam roar robe rock rode role roll roof rook room root rope rose rude ruin rule rung ruse rush rust
sack safe sage said sail sale salt same sand sane save scan scar seal seam sear seat sect seed seek seem seen self sell send sent shed shin ship shoe shop shot show shut sick side sift sigh sign silk sill silt sing sink site size skew skin skip slab slam slap sled slew slid slim slip slit slot slow slug slur snap snip snob snow snug soak soap soar sock soda sofa soft soil sold sole solo some song soon sore sort soul sour span spar spat spin spit spot spun spur stab star stay stem step stir stop stub stud stun suit sulk sure surf swam swan swap swat sway swim
tab tack tact tail take tale talk tall tame tank tape task taxi team tear tech tell tempo tend tent term test text than that thaw them then they thin this thud thus tick tide tidy tile till tilt time tint tiny tire toad tofu toga toil told toll tomb tone took tool tore torn toss tour town trap tray trek trim trio trot true tuba tube tuck tuna tune turf turn tusk twig twin type
ugly undo unit upon urge used user
vain vane vase vast veal veil vein vent verb very vest veto vial vice view vile vine visa void volt vote
wade waft wage wait wake walk wall wand wane want ward ware warm warn wash wasp wave wavy weak wear weed week weep well went wept were west what when whim whip whom wick wide wife wild will wilt wind wine wing wink wipe wire wise wish wisp with woke wolf wood wool word wore work worm worn wrap
yank yard yarn yawn year yell yoga yoke yolk your zeal zero zest zinc zone zoom
abide admit adobe adopt adult after again agent agree ahead aisle alarm album alert alien alike alive allow alloy alone along aloud alpha altar alter amaze amber amend among ample amuse angel anger angle ankle apart apple apply apron arbor ardor argue arise armor aroma arose array arrow aside asset atlas audio audit avail avert awake award aware awful axiom
bacon badge bagel baker basic basil basin batch beach beard beast being belly below bench berry birch birth bison black blade blame bland blank blast blaze bleak blend bless blimp blind blink bliss blitz bloom blown blues blunt board boast bonus boost booth botch bough bound boxed brave bread break bribe brick bride brief brisk broad broke brook broom brown brush build built bunch burnt burst
cabin cable camel cameo canal candy canoe cargo carol carve catch cause cease cedar chain chair chalk champ chant chaos chase chasm cheap cheat check cheek cheer chess chest chick chief child chili chime chirp choir choke chord chose chunk churn chute cider circa civic civil claim clamp clang clash clasp class clean clear clerk click cliff climb cling cloak clock clone close cloth cloud clown clump clung coach coast cobra cocoa colon color comic comma conch condo coral could count cover cramp crank crash crate crawl craze crazy cream creed creek creep crept crest crime crisp croak crook cross crowd crude cruel crumb crush crust crypt cubic curly curse curve cycle
daily dairy daisy dance datum dealt debit debut decay decor delay delta delve demon denim dense depot depth deter diary digit diner dirty disco ditch dizzy dodge doing donor donut doubt dough dozen draft drain drama drank drape drawn dread dream dress dried drift drill drink drive droll drone drove drown dummy dwarf dwell dying
eager eagle early earth eaten eight elbow elder elect elite email ember empty enact ended enemy enjoy enter entry equal equip erase erect error essay ethic event every exact exert
fable faint fairy faith false fancy fatal fault favor feast ferry fetch fever fewer fiber field fiery fifth fifty fight final finch first fishy fixed fjord flake flame flank flare flash flask fleet flesh flick flint float flock flood floor flour flush flute foggy folly forge forty forum found frame freak freed fresh fried frill front frost froze fruit fudge fully fungi funny fuzzy
gamer gamut gauge gaunt gauze genre ghost giant given glade glare glass glaze gleam glide glint gloat globe gloom glory gloss glove gnome goofy goose gorge gouge grace grade graft grain grand grant grape graph grasp grass grate grave gravy graze great greed green greet grief grill grind gripe growl grown gross group grove gruff guard guess guest guide guilt gully gusto
habit hairy handy happy harsh haste hasty hatch haunt haven havoc hazel heart heavy hedge hefty heist hello herald heron hidden hinge hippo hitch hoard hobby hoist honey honor horde horse hotel hound house hover human humid humor hunch hurry husky hutch hydro hyena
icing ideal idiom idiot igloo image imply incur index inept inert infer inlay inner input intro irony issue itchy ivory
jaunt jazzy jelly jerky jetty jewel jiffy joint joker jolly joust judge juice juicy jumbo jumpy
kayak kebab khaki kiosk kitty knack knead kneel knelt knife knock knoll known koala
label labor ladle lager lance lanky lapel lapse large larva lasso latch later latte laugh layer leafy leapt learn lease leash least leave ledge leech legal lemon lemur level lever light liken lilac limbo limit linen liner lingo liter lithe llama loath lobby local lodge lofty logic login loser lucid lucky lumpy lunar lunch lunge lyric
macho macro madam madly magic magma maize major maker mango mania manic manor maple march marsh match maxim maybe mayor meant medal media melon menace mercy merry metal meter metro micro midst might milky mimic mince miner minor minus mirth modal model modem moist money month moody moose motel motif motor motto mound mount mourn mouth movie mower muddy mummy mural mushy music musty
nasal nasty naval needy nerdy nerve never newer newly nicer niche niece nifty night ninja ninth noble nobly noisy notch novel nudge nutty nylon
oasis occur ocean octave offer often olive omega onion onset opera optic orbit order other otter ought ounce outdo outer owner oxide ozone
paddy pagan paint panda panel panic pansy paper parka party pasta paste patch patio patty pause peace peach pearl pedal penny perch peril pesto petal petty phase phone phony photo piano picky piece piety pious pitch pithy pivot pixel pixie pizza place plaid plain plane plank plant plate plaza plead plume plunk plush podium poise poker polar polka porch posse pouch pound power prank prawn press price pride prime print prior probe promo prone proof prose proud prove prowl proxy prune psalm puffin pulpy punch puree purge pushy putty
quart queen query queue quick quiet quill quilt quirk quite quota quote
rabid radar radio rainy raise rally ranch range rapid ratio raven razor reach react ready realm rebel recap reign relax relay relic repay repel reply resin retro rhyme rider ridge rifle right rigid rinse ripen risen roast robin robot rocky rodeo rogue roman rough round rouse route rover rowdy royal ruddy rugby ruler rumba rumor rural rusty
saint salad salsa salty sandy sassy sauce sauna savor scale scaly scant scarf scary scene scent scoff scold scone scoop scoot scope score scorn scout scowl scrap screw scrub scuba sedan seedy seize sense serif setup seven sever sewer shack shade shaft shake shaky shale shall shame shape shard share shark sharp shave shawl sheaf sheen sheep sheer sheet shelf shell shine shiny shirt shock shone shook shoot shore short shout shove shown showy shred shrew shrub shrug siege sieve sight sigma silky silly since siren sixth sixty skate skier skiff skill skirt skull slate sleek sleep sleet slice slick slide slime slimy sling slope small smart smash smear smell smelt smile smirk smith smoke smoky snack snail snake snarl sneak snide sniff snore snort snowy snuck soapy sober soggy solar solid solve sonar sonic sorry sound south space spade spare spark spawn speak spear speck speed spell spend spent spiky spill spine spiny spire spite splat split spoil spoke spoof spool spoon spore sport spout spray spree sprig squat stack staff stage stake stale stalk stall stamp stand stare stark start state steal steam steed steel steep steer stern stick stiff still stilt sting stink stint stock stoic stoke stole stomp stone stony stood stool stoop store stork storm story stout stove strap straw stray strip strut stuck study stump stung stunt style suave sugar suite sulky sunny super surge surly swamp sweat sweep sweet swell swept swift swing swirl swish swoon swoop sword swore sworn syrup
table taboo taunt tawny teach teary tempo tenet tenor tense tenth tepid theft their theme there these thick thief thing think third thorn those three throw thump tiara tidal tiger tight timer timid tipsy toast today token topic torch total totem tough towel tower toxic trace track trade trail train trait tramp trash treat trend triad tribe trick tripe trite troll troop trout truce truck truly trunk trust truth tulip tunic turbo tutor twang tweak tweed tweet twice twine twirl twist tying
ultra uncle undue unfit unify union unite unity until upset urban usage usher usual utter
vague valet valid valor value valve vapid vapor vault venue verge verse verve vigil vigor villa vinyl viola viper viral virus visit visor vista vital vivid vocal vodka vogue voice waive waltz waste watch water weary weave wedge weigh weird whale wharf wheat wheel where which while whine whirl whisk white whole whose widen width wield wimpy wince winch windy wiser witty woken woman woody wordy world worse worst worth would woven wrath wreak wreck wring write wrong wrote wrung wryly
yacht yearn yeast yield young yours yummy zebra zesty zonal
absorb accent accept access accord across acting action active actual advice affair afford afraid agency agenda almost always amount animal annual answer anyone anyway appeal appear around arrest arrive artist aspect assist assume attach attack attend august author autumn avenue
ballet banana banner barely barrel basket battle beauty become before behalf behave behind belief belong beside better beyond bikini binary bishop bistro blouse border boring borrow bottle bottom bounce branch breath bridge bright bronze bubble budget buffet bundle burden bureau butter button
camera cancel candle cannot canvas carbon career carpet carrot castle casual caught celery cellar cement census center cereal change charge cheese cherry choice choose church circus citrus clothe closed clover coffee collar column combat comedy coming common comply cookie copper corner costly county couple course cousin covert cradle create credit crisis critic crunch custom
damage danger debate decade decide decode defeat defend define degree delete demand depend derive desert design desire detail detect device differ dinner direct divide divine doctor dollar domain donkey double drawer driver during
easily editor effect effort either eleven empire enable ending energy engage enough ensure entire entity equity errand estate ethics excite excuse exist expect expert expire export expose extend extent
fabric facing factor fairly fallen family famous fasten father fellow figure filter finish flavor flower flying follow forest forget formal format fossil foster fought fourth freeze french friend frozen future
gadget galaxy garage garden garlic gather gender gentle gently ginger glance global glossy golden ground growth guitar
handle happen harbor hardly hazard health hidden holder hollow honest horror hunger hunter hurdle
import impose income indeed indoor insist intact intend invest invite island itself
jacket jaguar jargon jersey jingle jockey jungle junior
keeper kitten knight
ladder lagoon latest latter launch lawyer leader league legacy legend length lesson letter liable likely linear liquid listen little living locker longer loving luxury
mainly manage manner mantle manual marble margin marine market master matter mature meadow medium member memory mental mentor merely method metric mingle minute mirror mobile modern modest module moment monkey mosaic mostly mother motion motive murmur mutual myself
narrow nation nature nearby nearly needle nephew nickel nobody normal notice notion number
object oblige obtain occupy office offset online option orange origin outfit output oyster
paddle palace parade parent parish passage passive pastel pastry patent patrol pattern pencil people pepper period permit person phrase picnic pigeon pillar pillow pirate planet plaque please pledge plenty pocket poetry police policy polish portal porter poster potato powder praise prayer prefer pretty priest prince profit prompt proper public pursue puzzle python
rabbit radish rarely rather reason recall recent recipe record reduce reform refuse regard regime region relate relief remain remark remote remove render rental repair repeat reply report rescue resort result retail retain retire return reveal review reward rhythm ribbon rocket roster rubber rubble runner
saddle safari safety sample sandal saving saying scheme school scream screen script second secret sector secure select senior sensor sequel serene sermon settle severe shadow shield shiver signal silent silver simple singer single sister sketch slight smooth soccer social socket soften softly solely sought source sparse speech sphere spider spirit splash spoken sponge spread spring sprint square squash stable stadium stance staple statue status stereo sticky stifle studio stupid subtle suburb subway sudden suffer summer summit sunset supply surely survey switch symbol system
tackle target tavern teapot temple tenant tender tennis theory thirty thread threat thrive throne thrown ticket timber timely timing tissue toffee tomato tonight toward trauma travel treaty tremor trench trifle trophy troupe tunnel turkey turtle twelve twenty
unfold unique unless unlike update upload urgent useful
vacuum valley vanish velvet vendor verify versus vessel viable victory village violin virtue vision visual voyage
waffle walnut wander warmth washer wealth weapon weekly weight window winter wisdom within wizard wonder wooden worker worthy wrench writer
yellow zenith zigzag zombie
ability absence account achieve acquire address advance adverse advisor airline alcohol already amazing analyze ancient another anxious applaud apparel arrange arrival article athlete attempt auction average awesome
balance bargain barrier battery bedroom benefit bicycle biggest billion biology biscuit blended blessing booster brigade builder
capable caption capture careful carrier caution ceiling certain chamber channel chapter charity citizen classic climate collect college combine comfort command comment compact company compare compete complex concern concert conduct confirm connect consist contact contain content contest context control convert cottage courage crystal customer
darling decades declare decline default deficit deliver density deposit desktop despite dessert destroy develop devoted diamond digital dilemma discuss disease distant doctrine dolphin drastic dynamic
earlier earnest easiest economy edition elderly elegant element embrace emotion enhance endless engaged entirely expense explain explore
failure fantasy fashion fatigue feather feature federal feeling fifteen fighter fitness forever formula fortune forward founded fragile frantic freedom
gallery gateway general genuine gesture gigantic goddess granite gravity grocery grocery harvest healthy hearing heavens heavily helpful herself highway history holiday honesty horizon hundred husband
identify imagine immense impact impress improve incident instead intense invited isolate
joining journal journey justify
kitchen knowing
largely lasting lecture lessons liberty library license lighter limited machine manager mandate mansion maximum meaning measure medical mention message million mineral miracle mistake mixture mockery morsel morning mystery
natural nearest nervous network nothing nowhere nuclear
obscure observe offered offline officer ongoing operate opinion optical organic outcome outdoor outside overall
package pardon paradise payment penalty pending pension percent perfect perform perhaps persist phrasing physics picture pigment pioneer playful pointed popular portion possess postal poultry prepare present prevent primary printer privacy private problem proceed process produce product profile program project promise promote protect protein provide public publish purpose pursuit
quality quarter quench quitter
radical railway reality receipt receive recover reflect regular related release remains remedy remind removed repeats reserve residue respect respond restore retiree return reunion revenue reverse reviews rhythm ribbons romance roughly routines running
sabotage sandals satisfy scatter science scratch seconds secrets section serious service session setting several seventh shorten shoulder showing shuttle silence sincere skilled smitten society softly sparrow squalls station staying stretch student subject succeed suggest summary support suppose supreme surface surplus swallow sweeper sweetie system
teacher temples? tension thermal thorough thought tickets together tonight totally touched tourism towards tragedy trained transit travel trouble twinkle trusted
unclear undergo uniform unknown unusual upgrade
variety vehicle venture version vertical veteran vintage visible visitor
warming warrior weather website wedding welcome welfare whisper widely willing witness wrapper writing
younger zealous`
    .trim().split(/\s+/).filter(Boolean);

  // Tasteful tease tier — attraction/teasing words only, no anatomy. Found = ×2 points,
  // and at Hot+ the finder triggers a moment line (level-aware, neutral below Hot).
  const HM_FAMILY_DICT_DENY = new Set(['hell', 'kiss', 'screw']);
  const NAUGHTY = ('kiss want lust fling flirt tease adore crave charm blush saucy lusty spicy touch ' +
    'desire steamy allure seduce flirty passion romance smitten longing embrace').split(' ');
  // 7-letter bonus candidates — one is always secretly planted on the Word Hunt board.
  const BONUS = (FAMILY() && Array.isArray(window.HM_FAMILY_BONUS) ? window.HM_FAMILY_BONUS
    : ('romance kissing teasing candles forever darling holding hugging flowers partner tempted snuggle squeeze sensual longing embrace smitten sweetie whisper twinkle giggled cuddled tickled sparkle delight morning kitchen sunshine rainbow').split(' '));
  // Spicy Wordle word tiers (both exactly 5 letters).
  const WORD5 = ('about alert alien alive alone along angel angry ankle apple apron arrow atlas bacon badge bagel baker basil basin batch beach beard beast being belly below bench berry birch birth black blade blame blank blast blaze blend bliss bloom board boast bonus boost brave bread break bribe brick bride brief brisk broad broke brook broom brown brush build cabin cable camel canal canoe cargo carol cause cedar chain chair chalk champ chant chaos cheap cheat check cheek cheer chess chest chick chief child chili chime choir chord chunk cider civil claim clamp class clean clear clerk cliff climb cloak clock clone close cloth cloud coach coast cobra cocoa color comic condo coral could count cover crank crash crazy cream creek crime crisp cross crowd crown crush crust daily dairy daisy dance delta demon denim depth diary digit diner dirty disco ditch dizzy donut doubt dough dozen draft drain drama dream dress drift drink drive drone dwarf dying eager eagle early earth elbow elder elite ember empty enemy enjoy enter entry equal error essay event every exact faint fairy faith fancy fatal favor feast fever fiber field fiery fifth fifty fight final finch first flame fleet flesh flock flood floor flour flush flute forge forty forum frame freak fresh front frost fruit fudge funny gauge genre ghost giant glass gleam glide globe gloom glory glove grace grand grant grape grass gravy great green grief grill group guard guess guest guide habit happy harsh hasty hatch hazel heart heavy hedge hello heron hinge hippo hobby hoist horse hotel hound house human humid humor hurry husky icing ideal idiom igloo image index inner input irony issue ivory jelly jerky jetty jewel joint judge juice jumbo kayak khaki kitty knife knock known koala label labor lance large larva lasso latch latte laugh layer learn leash leave ledge legal lemon level light lilac limit linen liter llama lobby local lodge logic loser lucky lunar lunch lyric magic maize major mango mania maple march marsh match maybe mayor medal media melon mercy merry metal meter metro midst might milky mimic minor minus model modem moist money month moose motel motif motor motto mound mount mouth movie muddy mummy mural music naval nerve never niche niece nifty night ninja ninth noble noisy novel nudge oasis ocean offer olive omega onion opera orbit order other otter ounce outer owner ozone paint panda panel panic paper parka party pasta patch patio pause peace peach pearl pedal penny perch peril petty phase phone photo piano picky piece pitch pivot pixel pixie pizza place plaid plain plane plank plant plate plaza plead plush poker polar porch pouch pound power prank press price pride prime print prior probe prone proof proud prove proxy prune queen query quick quiet quill quilt quirk quite quota quote radar radio rainy raise rally ranch range rapid ratio raven razor reach react ready realm rebel reign relax relay reply retro rhyme ridge right rinse roast robin robot rocky rodeo rogue roman rough round route royal rugby ruler rumor rural rusty saint salad salsa salty sandy sauce sauna scale scarf scary scene scent scone scoop scope score scout scrap screw scrub sedan seize sense setup seven sewer shack shade shaft shake shaky shale shall shape share shark sharp shave sheep sheet shelf shell shine shiny shirt shock shore short shout showy siege sight silky silly since siren sixty skate skill skirt slate sleek sleep slice slick slide slime slope small smart smash smell smile smirk smoke snack snail snake snowy soapy sober solar solid solve sorry sound south space spare spark speak spear speed spell spend sport spout spray squad stack staff stage stake stale stalk stall stamp stand stare stark start state steam steel steep steer stern stick still sting stock stone stood stool store stork storm story stove strap straw strip strut study stump stunt style sugar suite sunny super surge swamp sweat sweet swell swift swing swirl swoop sword syrup table taboo taunt tawny teach tempo tenet tenor tense tenth tepid theft theme there these thick thief thing think third thorn those three throw thump tidal tiger tight timer timid tipsy toast today token topic torch total totem tough towel tower toxic track trade trail train trait trash treat trend tribe trick troll troop trout truck truly trunk trust truth tulip tunic turbo tutor twice twine twirl twist ultra uncle unity until upset urban usual vague valid valor value vapor vault venue verse vigor villa vinyl viral virus visit vista vital vivid vocal vodka vogue voice waltz waste watch water weary weave weigh weird whale wheat wheel where which while whine whirl whisk white whole width wimpy windy witty woman world worse worst worth would wrath wreck write wrong yacht yearn yeast yield young yours yummy zebra zesty').split(' ');
  // Spicy Wordle pools: every word carries its own hand-written clue, tiered by heat.
  // Mild/Flirty are playful and clothed; Hot is bold; Wild/XXX is shameless.
  // The clue line is shown from the first guess — the game always explains what to hunt.
  const SPICY_MILD = [
    ['tease', 'Almost a kiss, on purpose'],
    ['flirt', 'The game you two are already playing'],
    ['blush', 'What cheeks do when caught staring'],
    ['charm', 'How they won you over'],
    ['winks', 'A one-eyed signal across the room'],
    ['honey', 'The pet name that stuck'],
    ['smile', 'The giveaway on a first date'],
    ['kissy', 'Lip service, playfully'],
    ['adore', 'Worship, minus the altar'],
    ['heart', 'The suit this app keeps playing with'],
    ['dance', 'Chest to chest, clothes on'],
    ['giddy', 'Butterflies, grown-up edition'],
    ['peach', 'A fruit, and a compliment'],
    ['angel', 'The pet name for the well-behaved'],
    ['crush', 'What you had before the ring'],
    ['sweet', 'How the night tastes at Mild'],
    ['tummy', 'Where the butterflies live'],
  ];
  const SPICY_HOT = [
    ['crave', 'Wanting it before you have it'],
    ['lusty', 'How the second act feels'],
    ['saucy', 'Cheeky, with a raised eyebrow'],
    ['steam', 'What the bathroom mirror does'],
    ['naked', 'The dress code after this round'],
    ['strip', 'What losers do here, one layer at a time'],
    ['thigh', 'The softest real estate'],
    ['grind', 'The slow dance that isn’t dancing'],
    ['kinky', 'Off the ordinary menu'],
    ['moans', 'The soundtrack of a good idea'],
    ['gasps', 'Small, sharp, honest'],
    ['heels', 'Taller, louder, sharper'],
    ['satin', 'The sheet upgrade'],
    ['rough', 'How the third act plays'],
    ['fever', 'Hot, with no cold in sight'],
    ['risky', 'The fun kind of wrong'],
    ['booty', 'What playful smacks land on'],
    ['sheer', 'See-through intentions'],
    ['laces', 'One tug undoes it all'],
    ['spank', 'What brats earn at this heat'],
  ];
  const SPICY_WILD = [
    ['thong', 'Almost underwear'],
    ['horny', 'The opposite of subtle'],
    ['grope', 'Hands with intentions'],
    ['bared', 'Nothing left to guess'],
    ['groan', 'A moan, an octave lower'],
    ['urges', 'What tonight keeps feeding'],
    ['bonds', 'Ribbons, ropes or promises'],
    ['purrs', 'Contented and dangerous'],
    ['edged', 'Held at the brink, on purpose'],
    ['needy', 'Clingy, in the best way'],
    ['vixen', 'A fox with worse intentions'],
    ['roped', 'Wrapped like a present'],
    ['moist', 'The weather report in here'],
    ['adult', 'The section you two live in'],
    ['ready', 'The only word that matters at the door'],
  ];
  const spicyTier = lvl => (FAMILY() && Array.isArray(window.HM_FAMILY_WORDLE)) ? window.HM_FAMILY_WORDLE : lvl >= 3 ? SPICY_WILD : lvl >= 2 ? SPICY_HOT : SPICY_MILD;

  const DICT = new Set(FAMILY() ? BLOB.filter(w => !HM_FAMILY_DICT_DENY.has(w)) : BLOB);
  for (const w of (FAMILY() ? [] : NAUGHTY)) DICT.add(w);
  for (const w of BONUS) DICT.add(w);
  const NAUGHTY_SET = new Set(FAMILY() ? [] : NAUGHTY);

  // ======================= scoped styles =======================
  const CSS = `
.wd{position:relative;background:#121213;border-radius:14px;padding:14px 10px 16px;box-shadow:0 10px 30px -10px #000;max-width:440px;margin:0 auto;width:100%;display:flex;flex-direction:column;gap:12px;touch-action:manipulation}
.wd-clue{text-align:center;font:600 13px/1.35 -apple-system,system-ui;color:#f4d06f;background:rgba(244,208,111,.08);border:1px solid rgba(244,208,111,.35);border-radius:8px;padding:7px 10px;margin:0}
.wd-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;width:100%;max-width:320px;margin:0 auto}
.wd-t{aspect-ratio:1;display:flex;align-items:center;justify-content:center;border:2px solid #3a3a3c;border-radius:4px;font:700 clamp(22px,7vw,30px)/1 -apple-system,system-ui;color:#fff;text-transform:uppercase;transition:transform .22s ease-in;background:transparent}
.wd-t.f{border-color:#565758}
.wd-t.wd-in{transform:rotateX(90deg)}
.wd-t.wd-out{transition:transform .22s ease-out}
.wd-t.g{background:#538d4e;border-color:#538d4e}
.wd-t.y{background:#b59f3b;border-color:#b59f3b}
.wd-t.x{background:#3a3a3c;border-color:#3a3a3c}
.wd-t.wd-shake{animation:wdshake .45s}
@keyframes wdshake{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
.wd-t.wd-hop{animation:wdhop .9s both}
@keyframes wdhop{0%,100%{transform:none}35%{transform:translateY(-14px)}}
.wd-note{min-height:20px;text-align:center;color:#d7dadc;font:600 14px -apple-system,system-ui}
.wd-kb{display:flex;flex-direction:column;gap:6px;width:100%;max-width:370px;margin:0 auto}
.wd-kbrow{display:flex;gap:5px;justify-content:center}
.wd-k{flex:1;min-height:50px;border:0;border-radius:5px;background:#818384;color:#fff;font:700 16px -apple-system,system-ui;padding:0 2px;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.wd-k.wide{flex:1.7;font-size:12px}
.wd-k.g{background:#538d4e}.wd-k.y{background:#b59f3b}.wd-k.x{background:#3a3a3c}
.wd-veil{position:absolute;inset:0;background:rgba(3,3,3,.8);display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;border-radius:14px;z-index:5;text-align:center;padding:16px;color:#fff;font:700 20px/1.3 -apple-system,system-ui}
.wd-veil.show{display:flex}
.wd-cd{font:800 64px/1 -apple-system,system-ui}
.wd-goon{margin-top:8px;min-height:48px;border:0;border-radius:10px;padding:12px 22px;font:700 16px -apple-system,system-ui;background:#538d4e;color:#fff}`;
  let styleEl = null;
  function addStyle() { if (!styleEl) { styleEl = document.createElement('style'); styleEl.textContent = CSS; document.head.appendChild(styleEl); } }
  function delStyle() { if (styleEl) { styleEl.remove(); styleEl = null; } }

  function rrect(x2, x, y, w, h, r) { x2.beginPath(); x2.moveTo(x + r, y); x2.arcTo(x + w, y, x + w, y + h, r); x2.arcTo(x + w, y + h, x, y + h, r); x2.arcTo(x, y + h, x, y, r); x2.arcTo(x, y, x + w, y, r); x2.closePath(); }

  // ======================= WORD HUNT (`whunt`) =======================
  // Boggle-style drag-trace race: same seeded 4×4 board on every phone, drag a path through
  // touching letters (8-way, no repeats) to spell words. Points = length³; the tasteful
  // spicy subset scores ×2; one 7-letter bonus word is guaranteed placeable on the board.
  const W_LET = [['e', 12], ['a', 9], ['i', 7], ['o', 7], ['u', 4], ['t', 7], ['s', 6], ['n', 6], ['r', 6], ['l', 5], ['h', 4], ['d', 4], ['c', 3], ['m', 3], ['g', 3], ['p', 3], ['y', 3], ['b', 2], ['f', 2], ['w', 2], ['k', 1], ['v', 1], ['j', 1], ['x', 1], ['z', 1], ['q', 1]];
  const VOWS = new Set(['a', 'e', 'i', 'o', 'u']);
  function genBoard(rand) {
    const bonus = BONUS[(rand() * BONUS.length) | 0];
    // self-avoiding 7-cell walk: the bonus word is placeable by construction
    let path = null;
    for (let t = 0; t < 400 && !path; t++) {
      const seen = new Set(); let cur = (rand() * 16) | 0; const p = [cur]; seen.add(cur);
      while (p.length < 7) {
        const r = cur >> 2, cc = cur & 3, opts = [];
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const nr = r + dr, nc = cc + dc;
          if (nr >= 0 && nr < 4 && nc >= 0 && nc < 4 && !seen.has(nr * 4 + nc)) opts.push(nr * 4 + nc);
        }
        if (!opts.length) break;
        cur = opts[(rand() * opts.length) | 0]; p.push(cur); seen.add(cur);
      }
      if (p.length === 7) path = p;
    }
    if (!path) path = [0, 1, 2, 3, 4, 5, 6];
    const cells = Array(16).fill(null);
    path.forEach((ci, i) => { cells[ci] = bonus[i]; });
    // fill the rest from a vowel-weighted distribution so real words exist on the board
    const bag = []; W_LET.forEach(([ch, w]) => { for (let i = 0; i < w; i++) bag.push(ch); });
    const vb = bag.filter(ch => VOWS.has(ch)), cb2 = bag.filter(ch => !VOWS.has(ch));
    const nv = () => cells.filter(Boolean).filter(ch => VOWS.has(ch)).length;
    for (let i = 0; i < 16; i++) {
      if (cells[i]) continue;
      cells[i] = nv() < 5 ? vb[(rand() * vb.length) | 0] : nv() >= 8 ? cb2[(rand() * cb2.length) | 0] : bag[(rand() * bag.length) | 0];
    }
    return { cells, bonus, path };
  }

  const whunt = {
    name: 'Word Hunt', emoji: '🔤', rt: true,
    desc: FAMILY() ? 'Drag-trace words on the same board. Length³ points and a hidden 7-letter bonus.' : 'Drag-trace words on the same board. Length³ points, spicy words ×2, hidden 7-letter bonus.',
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { esc, nm, other, trig, moment } = H();
      addStyle();
      const lf = life();
      const host = X.isHost || X.solo;
      const dur = (X.g.format === 'quick' ? 60 : X.g.format === 'challenge' ? 120 : 90) * 1000;
      el.innerHTML = `<div class="rthud"></div><div class="rtbox"></div><p class="muted small">${esc(X.solo
        ? `Top half 🟡 ${nm('g')} · bottom half 🔴 ${nm('h')}, same board. Drag through touching letters to spell words — no letter twice.`
        : `Drag a path through touching letters (no repeats) to spell words. Points = length³ · ${FAMILY() ? 'a hidden 7-letter bonus is waiting.' : 'spicy words ×2 · a hidden 7-letter bonus is waiting.'}`)}</p>`;
      const hud = el.querySelector('.rthud'), box = el.querySelector('.rtbox');
      const c = document.createElement('canvas'); c.className = 'rtc'; c.style.touchAction = 'none'; box.appendChild(c);
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const aspect = X.solo ? 1.42 : 1.16;
      let W = Math.min(el.clientWidth || 340, 460), Hh = W * aspect; const lim = Math.max(200, window.innerHeight - 250);
      if (Hh > lim) { Hh = lim; W = Hh / aspect; }
      W = Math.floor(W); Hh = Math.floor(Hh);
      c.style.width = W + 'px'; c.style.height = Hh + 'px'; c.width = W * dpr; c.height = Hh * dpr;
      const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const vps = X.solo ? { g: { x: 0, y: 0, w: W, h: Hh / 2 }, h: { x: 0, y: Hh / 2, w: W, h: Hh / 2 } } : { [X.me]: { x: 0, y: 0, w: W, h: Hh } };
      const world = genBoard(mulberry(X.g.seed));
      const mkP = () => ({ score: 0, words: new Set(), ledger: [], path: null, pops: [], lastSpicy: 0 });
      const P = { h: mkP(), g: mkP() };
      const ghost = { score: 0, words: 0, at: 0 }; // partner mirror in duo
      let over = false, sentDone = false, hudText = '';

      // wall-clock race clock: negative during the countdown; paused time shifts out
      let startAt = now() + 3000, pz = 0;
      const tickPause = () => { if (X.paused()) { if (!pz) pz = now(); } else if (pz) { startAt += now() - pz; pz = 0; } };
      const el2 = () => (pz || now()) - startAt;
      const left = () => clamp(dur - Math.max(0, el2()), 0, dur);
      const align = e => { const s = now() - e; if (Math.abs(s - startAt) > 300) startAt = s; };

      // geometry: board square + ledger strip per viewport
      const LED = 40;
      const geom = k => { const v = vps[k]; const ts = Math.min(v.w * 0.9 / 4, (v.h - LED) * 0.86 / 4); return { v, ts, ox: v.x + (v.w - ts * 4) / 2, oy: v.y + Math.max(6, (v.h - LED - ts * 4) / 2) }; };
      const cellAt = (k, x, y) => { const g = geom(k); const cx = Math.floor((x - g.ox) / g.ts), cy = Math.floor((y - g.oy) / g.ts); return cx >= 0 && cx < 4 && cy >= 0 && cy < 4 ? cy * 4 + cx : -1; };
      const ctr = (k, i) => { const g = geom(k); return [g.ox + (i % 4 + 0.5) * g.ts, g.oy + ((i >> 2) + 0.5) * g.ts]; };
      const adj = (a, b) => { const d = Math.abs((a % 4) - (b % 4)), r = Math.abs((a >> 2) - (b >> 2)); return d <= 1 && r <= 1 && d + r > 0; };

      // pre-rendered wooden-tile board layer (letters never change mid-round)
      let layer = null, layerTs = 0;
      function drawTile(x2, x, y, ts, ch) {
        const g = ts * 0.06;
        x2.fillStyle = '#6e4326'; rrect(x2, x, y, ts, ts, ts * 0.16); x2.fill();
        x2.strokeStyle = 'rgba(0,0,0,.28)'; x2.lineWidth = 1; x2.stroke();
        x2.strokeStyle = 'rgba(74,44,20,.55)'; x2.beginPath();
        x2.moveTo(x + ts * 0.14, y + ts * 0.24); x2.lineTo(x + ts * 0.86, y + ts * 0.21);
        x2.moveTo(x + ts * 0.2, y + ts * 0.82); x2.lineTo(x + ts * 0.8, y + ts * 0.85); x2.stroke();
        x2.fillStyle = '#f4e9cf'; rrect(x2, x + g, y + g, ts - 2 * g, ts - 2 * g, ts * 0.12); x2.fill();
        x2.strokeStyle = 'rgba(122,80,48,.55)'; x2.stroke();
        x2.fillStyle = '#38251a'; x2.font = `700 ${Math.round(ts * 0.52)}px Georgia,serif`;
        x2.textAlign = 'center'; x2.textBaseline = 'middle';
        x2.fillText(ch.toUpperCase(), x + ts / 2, y + ts / 2 + ts * 0.02); x2.textBaseline = 'alphabetic';
      }
      function renderLayer() {
        const g0 = geom(X.solo ? 'h' : X.me); const ts = Math.floor(g0.ts);
        if (!ts || (layer && layerTs === ts)) return;
        layerTs = ts; layer = document.createElement('canvas');
        layer.width = ts * 4 * dpr; layer.height = ts * 4 * dpr;
        const lx = layer.getContext('2d'); lx.setTransform(dpr, 0, 0, dpr, 0, 0);
        for (let i = 0; i < 16; i++) drawTile(lx, (i % 4) * ts, (i >> 2) * ts, ts, world.cells[i]);
      }

      const pop = (k, t, col) => { const p = P[k]; p.pops.push({ t, col: col || '#fff', life: 70 }); if (p.pops.length > 3) p.pops.shift(); };
      const canPlay = k => !over && !X.paused() && el2() >= 0 && left() > 0 && (X.solo || k === X.me);

      function finishWord(k) {
        const p = P[k]; const cellsPath = p.path; p.path = null;
        if (!cellsPath || cellsPath.length < 3) return;
        const w = cellsPath.map(i => world.cells[i]).join('');
        if (!DICT.has(w)) { pop(k, 'not a word', '#ff5a5a'); return; }
        if (p.words.has(w)) { pop(k, w + ' again', '#b8b8b8'); return; }
        const naughty = NAUGHTY_SET.has(w);
        const pts = cellsPath.length ** 3 * (naughty ? 2 : 1);
        p.words.add(w); p.score += pts;
        p.ledger.push({ w, pts, naughty }); if (p.ledger.length > 3) p.ledger.shift();
        pop(k, `${w.toUpperCase()} +${pts}`, naughty ? '#ff7ab0' : '#7dff8a');
        if (w === world.bonus) {
          X.event(`💎 ${nm(k)} found the hidden 7-letter word “${w.toUpperCase()}”! ${trig('bust', other(k))}`);
        } else if (naughty && X.lvl >= 2 && now() - p.lastSpicy > 10000) {
          p.lastSpicy = now();
          X.event(`♥ ${nm(k)} traced a spicy one: “${w.toUpperCase()}” ×2! ${moment(k, 10)}`);
        }
        if (!X.solo) X.send({ t: 'wp', k: X.me, s: Math.round(p.score), w: p.words.size });
      }

      // input: one pointer per finger, routed to the half it started in
      const ptr = new Map();
      const vpK = y => (X.solo ? (y < Hh / 2 ? 'g' : 'h') : X.me);
      lf.on(c, 'pointerdown', e => {
        const r = c.getBoundingClientRect(), k = vpK(e.clientY - r.top);
        ptr.set(e.pointerId, k);
        if (!canPlay(k)) return;
        try { c.setPointerCapture(e.pointerId); } catch (_) {}
        const i = cellAt(k, e.clientX - r.left, e.clientY - r.top);
        if (i >= 0) P[k].path = [i];
      });
      lf.on(c, 'pointermove', e => {
        const k = ptr.get(e.pointerId); if (k == null || !canPlay(k)) return;
        const r = c.getBoundingClientRect(), i = cellAt(k, e.clientX - r.left, e.clientY - r.top);
        const p = P[k]; if (!p.path || i < 0 || p.path.includes(i)) return;
        if (adj(p.path[p.path.length - 1], i)) p.path.push(i);
      });
      lf.on(c, 'pointerup', e => {
        const k = ptr.get(e.pointerId); if (k == null) return; ptr.delete(e.pointerId);
        if (canPlay(k)) finishWord(k); else if (P[k]) P[k].path = null;
      });
      lf.on(c, 'pointercancel', e => { const k = ptr.get(e.pointerId); if (k != null && P[k]) P[k].path = null; ptr.delete(e.pointerId); });

      // deadline handshake: host ends (with a short grace for late partner packets);
      // guest sends its final state at its own aligned deadline
      function checkEnd() {
        if (over) return;
        if (el2() < dur) return;
        if (host) {
          over = true;
          lf.after(finish, now() - ghost.at < 2500 ? 600 : 1100);
        } else if (!sentDone) {
          sentDone = true;
          const p = P[X.me];
          X.send({ t: 'wp', k: X.me, s: Math.round(p.score), w: p.words.size });
          X.send({ t: 'wfs' });
          over = true;
        }
      }
      function finish() {
        if (!host) return;
        over = true;
        const sh = Math.round(P.h.score), wh2 = P.h.words.size;
        const sg = Math.round(X.solo ? P.g.score : ghost.score), wg = X.solo ? P.g.words.size : ghost.words;
        const w = sh === sg ? 'draw' : sh > sg ? 'h' : 'g';
        if (!X.solo) X.send({ t: 'wend', w });
        X.event(`🏁 ${nm('h')} ${sh} · ${wh2} words vs ${nm('g')} ${sg} · ${wg} words`);
        lf.after(() => X.end(w), 700);
      }

      function draw() {
        tickPause();
        ctx.fillStyle = '#241811'; ctx.fillRect(0, 0, W, Hh);
        for (const k of Object.keys(vps)) {
          const v = vps[k], g = geom(k), p = P[k];
          ctx.save(); ctx.beginPath(); ctx.rect(v.x, v.y, v.w, v.h); ctx.clip();
          // ledger backdrop
          ctx.fillStyle = 'rgba(255,255,255,.06)'; rrect(ctx, v.x + 6, v.y + v.h - LED + 2, v.w - 12, LED - 8, 8); ctx.fill();
          renderLayer();
          if (layer) ctx.drawImage(layer, g.ox, g.oy, layerTs * 4, layerTs * 4);
          // traced path: glowing polyline + cell highlights
          if (p.path && canPlay(k)) {
            ctx.strokeStyle = '#ffb36b'; ctx.lineWidth = Math.max(3, g.ts * 0.16); ctx.lineJoin = ctx.lineCap = 'round';
            ctx.shadowColor = '#ffb36b'; ctx.shadowBlur = 14;
            ctx.beginPath(); const [x0, y0] = ctr(k, p.path[0]); ctx.moveTo(x0, y0);
            for (let i = 1; i < p.path.length; i++) { const [x, y] = ctr(k, p.path[i]); ctx.lineTo(x, y); }
            ctx.stroke(); ctx.shadowBlur = 0;
            for (const i of p.path) {
              ctx.fillStyle = 'rgba(255,179,107,.25)';
              rrect(ctx, g.ox + (i % 4) * g.ts + 2, g.oy + (i >> 2) * g.ts + 2, g.ts - 4, g.ts - 4, g.ts * 0.16); ctx.fill();
            }
          }
          // ledger: name, word count, last finds
          ctx.font = '600 12px -apple-system,system-ui'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,240,225,.85)';
          ctx.fillText(`${nm(k)} · ${p.words.size} words`, v.x + 14, v.y + v.h - LED + 18);
          ctx.textAlign = 'right';
          ctx.fillText(p.ledger.map(L => `${L.naughty ? '♥ ' : ''}${L.w.toUpperCase()} +${L.pts}`).join('   '), v.x + v.w - 12, v.y + v.h - LED + 18);
          if (p.path && canPlay(k)) {
            ctx.textAlign = 'center'; ctx.fillStyle = '#ffd9a8'; ctx.font = '700 13px -apple-system,system-ui';
            ctx.fillText(p.path.map(i => world.cells[i].toUpperCase()).join(''), v.x + v.w / 2, v.y + v.h - LED + 18);
          }
          // floating feedback
          p.pops = p.pops.filter(o => --o.life > 0);
          ctx.textAlign = 'center'; ctx.font = 'bold 15px -apple-system,system-ui';
          p.pops.forEach((o, i) => {
            ctx.globalAlpha = Math.min(1, o.life / 25); ctx.fillStyle = o.col;
            ctx.fillText(o.t, v.x + v.w / 2, g.oy + g.ts * 1.4 - (70 - o.life) * 0.55 - i * 18);
          });
          ctx.globalAlpha = 1;
          ctx.restore();
          if (X.solo) { ctx.fillStyle = k === 'h' ? '#ff2d55' : '#ffd23f'; ctx.font = 'bold 13px -apple-system'; ctx.textAlign = 'left'; ctx.fillText(nm(k), v.x + 8, v.y + 18); }
        }
        if (X.solo) { ctx.fillStyle = '#000'; ctx.fillRect(0, Hh / 2 - 1, W, 2); }
        const veil = (a) => { ctx.fillStyle = `rgba(10,4,2,${a})`; ctx.fillRect(0, 0, W, Hh); };
        ctx.textAlign = 'center';
        if (el2() < 0) { veil(.5); ctx.fillStyle = '#fff'; ctx.font = 'bold 48px -apple-system'; ctx.fillText(Math.ceil(-el2() / 1000), W / 2, Hh / 2 + 16); }
        else if (X.paused()) { veil(.55); ctx.fillStyle = '#fff'; ctx.font = 'bold 26px -apple-system'; ctx.fillText('Paused 🕊️', W / 2, Hh / 2 + 8); }
        else if (over) {
          veil(.62);
          const sh = Math.round(X.solo ? P.h.score : P[X.me === 'g' ? 'g' : 'h'].score);
          const sg = Math.round(X.solo ? P.g.score : (X.me === 'h' ? ghost.score : P.g.score));
          ctx.fillStyle = '#fff'; ctx.font = 'bold 22px -apple-system';
          ctx.fillText(`Time! ${sh} vs ${sg}`, W / 2, Hh / 2 + 8);
        }
        const sh = X.solo ? P.h.score : (X.me === 'h' ? P.h.score : ghost.score);
        const sg = X.solo ? P.g.score : (X.me === 'g' ? P.g.score : ghost.score);
        const nw = X.solo ? P.h.words.size : (X.me === 'h' ? P.h.words.size : ghost.words);
        const nextHud = `<span class="on">🔴 ${esc(nm('h'))} ${Math.round(sh)}</span><span>⏱ ${Math.ceil(left() / 1000)}s · ${nw} words</span><span class="on">${Math.round(sg)} ${esc(nm('g'))} 🟡</span>`;
        if (nextHud !== hudText) { hud.innerHTML = nextHud; hudText = nextHud; }
      }
      let raf = 0;
      const loop = () => { if (!lf.alive) return; draw(); raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);

      lf.every(() => { tickPause(); checkEnd(); }, 250);
      lf.every(() => { if (!X.solo && host && el2() < 0) X.send({ t: 'wcd', l: Math.max(0, -el2()) }); }, 300);
      lf.every(() => { if (!X.solo && !over && el2() >= 0) X.send({ t: 'wp', k: X.me, s: Math.round(P[X.me].score), w: P[X.me].words.size }); }, 2000);

      // read-only test hook: board + dictionary + geometry (no methods that mutate state)
      window.__whuntDebug = {
        board: world.cells.slice(), dict: Array.from(DICT), bonus: world.bonus, bonusPath: world.path.slice(),
        W, H: Hh,
        geo: (() => { const o = {}; for (const k of Object.keys(vps)) { const g = geom(k); o[k] = { vx: g.v.x, vy: g.v.y, ox: g.ox, oy: g.oy, ts: g.ts }; } return o; })(),
      };

      function onPeer(d) {
        if (!d || X.solo) return;
        if (d.t === 'wcd' && !host) { const l = N(d.l, null, 0, 5000); if (l != null && el2() < 0) startAt = now() + l; }
        if (d.t === 'wp' && (d.k === 'h' || d.k === 'g') && d.k !== X.me) {
          ghost.score = N(d.s, ghost.score, 0, 1e6); ghost.words = N(d.w, ghost.words, 0, 999) | 0; ghost.at = now();
        }
        if (d.t === 'wfs' && host) ghost.at = now();
        if (d.t === 'wend' && !host) over = true;
      }
      return {
        onPeer,
        destroy() { lf.kill(); cancelAnimationFrame(raf); delete window.__whuntDebug; delStyle(); },
      };
    },
    mark: () => '🔤',
  };

  // ======================= SPICY WORDLE (`wordle`) =======================
  // Same seeded 5-letter word on both phones; each grid races the clock. Fewer guesses wins,
  // both solved = faster wall-clock wins, neither = draw. The loser acts the word out.
  // Spicy word tier unlocks at Hot+ (X.lvl >= 2); below that the pool is neutral only.
  const wordle = {
    name: FAMILY() ? 'Wordle' : 'Spicy Wordle', emoji: '🟩', rt: true,
    desc: FAMILY() ? 'Read the clue and race to guess the same secret five-letter word. Fewer guesses wins.' : 'Read the clue and race to guess the same secret five-letter word. Fewer guesses wins — the loser acts it out.',
    init(g) { g.seed = H().rnd(1e9); },
    mount(el, X) {
      const { esc, nm, other, moment } = H();
      addStyle();
      const lf = life();
      const host = X.isHost || X.solo;
      const capMs = (X.g.format === 'quick' ? 120 : X.g.format === 'challenge' ? 240 : 180) * 1000;
      const rand = mulberry(X.g.seed);
      // One hand-clued spicy word per round, tiered by tonight’s heat — never a neutral
      // dictionary word, so the "loser acts it out" payoff always makes sense.
      const tier = spicyTier(X.lvl);
      const [WORD, CLUE] = tier[(rand() * tier.length) | 0];
      const ROWS = 6, COLS = 5;
      const mkP = () => ({ grid: Array(ROWS * COLS).fill(''), cols: {}, row: 0, col: 0, guesses: 0, done: false, solved: false, ms: 0, flipping: false });
      const P = { h: mkP(), g: mkP() };
      const ghost = { n: 0, solved: false, done: false, ms: -1, at: 0 };
      let over = false, phase = X.solo ? 'p1' : 'run', sentDone = false, finalW = null;

      el.innerHTML = `<div class="rthud"></div>
<div class="wd">
  <div class="wd-clue" id="wdclue">💡 Clue: ${esc(CLUE)}</div>
  <div class="wd-grid" id="wdg">${Array.from({ length: ROWS * COLS }, (_, i) => `<div class="wd-t" data-i="${i}"></div>`).join('')}</div>
  <div class="wd-note" id="wdmsg"></div>
  <div class="wd-kb" id="wdkb">
    <div class="wd-kbrow">${'qwertyuiop'.split('').map(k => `<button class="wd-k" data-k="${k}">${k.toUpperCase()}</button>`).join('')}</div>
    <div class="wd-kbrow">${'asdfghjkl'.split('').map(k => `<button class="wd-k" data-k="${k}">${k.toUpperCase()}</button>`).join('')}</div>
    <div class="wd-kbrow"><button class="wd-k wide" data-k="enter">enter</button>${'zxcvbnm'.split('').map(k => `<button class="wd-k" data-k="${k}">${k.toUpperCase()}</button>`).join('')}<button class="wd-k wide" data-k="back">⌫</button></div>
  </div>
  <div class="wd-veil" id="wdveil"></div>
</div>
<p class="muted small">${esc(X.solo
        ? (FAMILY()
          ? `${nm('h')} guesses first 🔴, then pass to ${nm('g')} 🟡. Fewer guesses wins. On-screen keys only.`
          : `${nm('h')} guesses first 🔴, then pass to ${nm('g')} 🟡. Fewer guesses wins; the loser acts the word out. On-screen keys only.`)
        : (FAMILY()
          ? 'Same secret word on both phones. On-screen keys only. Solve it in fewer guesses.'
          : 'Same secret word on both phones. On-screen keys only. Solve it in fewer guesses — the loser acts the word out.'))}</p>
<p class="muted small">🟩 right letter, right spot · 🟨 right letter, wrong spot · ⬛ not in the word. Three wrong guesses earn a first-letter hint.</p>`;
      const hud = el.querySelector('.rthud'), gridEl = el.querySelector('#wdg'), msg = el.querySelector('#wdmsg'), veil = el.querySelector('#wdveil'), kb = el.querySelector('#wdkb');
      const tileEl = (r, i) => gridEl.children[r * COLS + i];
      const keyEl = ch => kb.querySelector(`[data-k="${ch}"]`);

      // wall-clock: shared 3s countdown, then a per-player clock (used for the both-solved tiebreak)
      let startAt = now() + 3000, pStart = 0, pz = 0;
      const tickPause = () => { if (X.paused()) { if (!pz) pz = now(); } else if (pz) { if (startAt) startAt += now() - pz; if (pStart) pStart += now() - pz; pz = 0; } };
      const cdLeft = () => clamp(startAt - (pz || now()), 0, 3000);
      const elapsed = () => pStart ? (pz || now()) - pStart : 0;

      const active = () => (X.solo ? (phase === 'p1' ? 'h' : phase === 'p2' ? 'g' : null) : (over ? null : X.me));

      function paint() {
        const k = active() || (X.solo ? (phase === 'over' ? 'g' : 'h') : X.me);
        const p = P[k];
        for (let i = 0; i < ROWS * COLS; i++) {
          const t = gridEl.children[i], ch = p.grid[i], col = p.cols[i];
          t.textContent = ch || '';
          t.className = 'wd-t' + (ch && !col ? ' f' : '') + (col ? ` ${col} wd-out` : '');
        }
      }
      function paintHud() {
        const st = p => p.done ? (p.solved ? '🟩 solved' : '✕ done') : p.solved ? '🟩' : `${p.guesses}/6`;
        const ghLabel = () => ghost.done ? (ghost.solved ? '🟩 solved' : '✕ done') : `${ghost.n}/6`;
        const side = k => (X.solo || k === X.me) ? st(P[k]) : ghLabel();
        const lefts = Math.max(0, Math.ceil((capMs - Math.max(0, elapsed())) / 1000));
        hud.innerHTML = `<span class="on">🔴 ${esc(nm('h'))} ${side('h')}</span><span>⏱ ${cdLeft() > 0 ? Math.ceil(cdLeft() / 1000) : lefts}s · ${WORD.length} letters</span><span class="on">${side('g')} ${esc(nm('g'))} 🟡</span>`;
        const k = active();
        msg.textContent = over && finalW ? finalW : !k ? '' : cdLeft() > 0 ? 'Get ready…' : P[k].done ? (X.solo ? '' : 'Done! Waiting for your partner…')
          : P[k].guesses >= 3 ? `💡 Hint: starts with “${WORD.slice(0, P[k].guesses >= 5 ? 2 : 1).toUpperCase()}” · Guess ${P[k].guesses + 1} of 6`
          : `Guess ${P[k].guesses + 1} of 6`;
      }
      function showVeil(html) { veil.innerHTML = html; veil.classList.add('show'); }
      function hideVeil() { veil.classList.remove('show'); veil.innerHTML = ''; }

      function judge(g) {
        const res = Array(COLS).fill('x'), cnt = {};
        for (let i = 0; i < COLS; i++) { if (g[i] === WORD[i]) res[i] = 'g'; else cnt[WORD[i]] = (cnt[WORD[i]] || 0) + 1; }
        for (let i = 0; i < COLS; i++) { if (res[i] === 'g') continue; if (cnt[g[i]] > 0) { res[i] = 'y'; cnt[g[i]]--; } }
        return res;
      }
      function applyKeys(guess, res) {
        const rank = { x: 0, y: 1, g: 2 }, cur = {};
        for (let i = 0; i < COLS; i++) {
          const kEl = keyEl(guess[i]); if (!kEl) continue;
          const cls = res[i], best = cur[guess[i]];
          if (!best || rank[cls] > rank[best]) { cur[guess[i]] = cls; kEl.className = 'wd-k' + (guess[i] === 'enter' || guess[i] === 'back' ? ' wide' : '') + ' ' + cls; }
        }
      }
      function submit(k) {
        const p = P[k];
        if (p.col < COLS) {
          for (let i = 0; i < COLS; i++) { const t = tileEl(p.row, i); t.classList.add('wd-shake'); lf.after(() => t.classList.remove('wd-shake'), 500); }
          return;
        }
        const guess = Array.from({ length: COLS }, (_, i) => p.grid[p.row * COLS + i]).join('');
        p.flipping = true; p.guesses = p.row + 1;
        const res = judge(guess);
        for (let i = 0; i < COLS; i++) {
          const t = tileEl(p.row, i);
          lf.after(() => t.classList.add('wd-in'), i * 300);
          lf.after(() => { t.classList.remove('wd-in'); t.className = `wd-t wd-out ${res[i]}`; }, i * 300 + 220);
        }
        lf.after(() => {
          applyKeys(guess, res);
          for (let i = 0; i < COLS; i++) p.cols[p.row * COLS + i] = res[i];
          p.flipping = false;
          if (guess === WORD) {
            p.solved = true; p.ms = elapsed();
            for (let i = 0; i < COLS; i++) { const t = tileEl(p.row, i); t.style.animationDelay = i * 100 + 'ms'; t.classList.add('wd-hop'); }
            done(k, true);
          } else if (p.row === ROWS - 1) done(k, false);
          else { p.row++; p.col = 0; }
          paintHud();
        }, 4 * 300 + 260);
      }
      function done(k, solved) {
        const p = P[k]; p.done = true; if (solved) p.solved = true;
        if (!X.solo && k === X.me) {
          X.send({ t: 'wo', n: p.guesses, s: p.solved ? 1 : 0, e: Math.round(p.ms) });
          if (!sentDone) { sentDone = true; X.send({ t: 'wdone', n: p.guesses, s: p.solved ? 1 : 0, e: Math.round(p.ms) }); }
          if (!X.solo && solved) X.event(`🟩 ${nm(k)} solved it!`);
          if (host) maybeFinish();
        }
        if (X.solo) {
          if (phase === 'p1') {
            phase = 'hand';
            const verdict = solved ? `solved it in ${P.h.guesses}` : 'couldn’t crack it';
            showVeil(`<div>${esc(nm('h'))} ${verdict}.</div><div>Pass the phone to ${esc(nm('g'))} 🟡</div><button class="wd-goon" id="wdgo">I’m ${esc(nm('g'))} — my turn</button>`);
            veil.querySelector('#wdgo').onclick = () => {
              hideVeil(); phase = 'p2'; pStart = now(); paint(); paintHud();
            };
          } else if (phase === 'p2') { finish(); }
        } else if (X.me !== k || !host) {
          // waiting on partner; veil only when it is my grid that is done
          if (k === X.me && !over) showVeil(`<div>🟩 Solved in ${p.guesses}!</div><div>Waiting for ${esc(nm(other(X.me)))}…</div>`);
        }
      }
      function key(ch) {
        const k = active(); if (!k || over) return;
        if (cdLeft() > 0 || X.paused()) return;
        const p = P[k]; if (p.done || p.flipping) return;
        if (ch === 'enter') { submit(k); return; }
        if (ch === 'back') {
          if (p.col > 0) { p.col--; p.grid[p.row * COLS + p.col] = ''; const t = tileEl(p.row, p.col); t.textContent = ''; t.className = 'wd-t'; }
          return;
        }
        if (/^[a-z]$/.test(ch) && p.col < COLS) {
          p.grid[p.row * COLS + p.col] = ch;
          const t = tileEl(p.row, p.col); t.textContent = ch; t.className = 'wd-t f';
          p.col++;
        }
      }
      lf.on(kb, 'click', e => { const b = e.target.closest('.wd-k'); if (b) key(b.dataset.k); });
      lf.on(window, 'keydown', e => {
        if (typing(e)) return;
        if (e.key === 'Enter') { e.preventDefault(); key('enter'); }
        else if (e.key === 'Backspace') key('back');
        else { const k = e.key.toLowerCase(); if (/^[a-z]$/.test(k)) key(k); }
      });

      function maybeFinish() {
        if (over || !host || X.solo) return;
        if (P.h.done && ghost.done) finish();
      }
      function finish() {
        if (over || !host) return;
        over = true; phase = 'over';
        const a = { n: P.h.guesses, s: P.h.solved, ms: P.h.ms };
        const b = X.solo ? { n: P.g.guesses, s: P.g.solved, ms: P.g.ms } : { n: ghost.n, s: ghost.solved, ms: ghost.ms };
        let w = 'draw';
        if (a.s !== b.s) w = a.s ? 'h' : 'g';
        else if (a.s && b.s) {
          if (a.n !== b.n) w = a.n < b.n ? 'h' : 'g';
          else if (a.ms >= 0 && b.ms >= 0 && Math.abs(a.ms - b.ms) > 400) w = a.ms < b.ms ? 'h' : 'g';
        }
        const loser = w === 'draw' ? null : other(w);
        if (!X.solo) X.send({ t: 'wend', w });
        if (loser) X.event(`🏆 ${nm(w)} cracked “${WORD.toUpperCase()}”! 🎭 ${nm(loser)}, act out: ${WORD.toUpperCase()}! ${moment(loser, 10)}`);
        else X.event(`🤝 Nobody cracked “${WORD.toUpperCase()}” — it’s a draw!`);
        finalW = w === 'draw' ? `Draw! The word was ${WORD.toUpperCase()}` : `${nm(w)} wins! The word was ${WORD.toUpperCase()}`;
        showVeil(`<div style="font-size:34px">${w === 'draw' ? '🤝' : '🏆'}</div><div>${esc(finalW)}</div>`);
        paintHud();
        lf.after(() => X.end(w), 900);
      }
      function capCheck() {
        if (over || cdLeft() > 0) return;
        if (elapsed() >= capMs) {
          const k = active();
          if (k && !P[k].done) done(k, false);
          if (host) {
            if (X.solo) { if (phase === 'p2' && P.g.done) finish(); }
            else finish(); // duo: time is up — judge on the last known partner state
          }
        }
      }
      lf.every(() => {
        tickPause();
        if (phase === 'hand' || over) { paintHud(); return; }
        if (cdLeft() > 0) {
          showVeil(`<div class="wd-cd">${Math.ceil(cdLeft() / 1000)}</div>`);
          if (!X.solo && host) X.send({ t: 'wcd', l: cdLeft() });
        } else if (!pStart) { pStart = now(); hideVeil(); }
        capCheck(); paintHud();
      }, 250);

      paint(); paintHud();

      // read-only test hook
      window.__wordleDebug = { word: WORD, clue: CLUE, lvl: X.lvl, tier: X.lvl >= 3 ? 'wild' : X.lvl >= 2 ? 'hot' : 'mild' };

      function onPeer(d) {
        if (!d || X.solo) return;
        if (d.t === 'wcd' && !host) { const l = N(d.l, null, 0, 5000); if (l != null && cdLeft() > 0) startAt = now() + l; }
        if (d.t === 'wo' || d.t === 'wdone') {
          ghost.n = N(d.n, ghost.n, 0, 6) | 0; ghost.solved = !!N(d.s, 0, 0, 1); ghost.at = now();
          if (d.t === 'wdone') ghost.done = true;
          if (ghost.ms < 0 || N(d.e, -1, 0, 36e5) >= 0) ghost.ms = N(d.e, ghost.ms, 0, 36e5);
          if (host && d.t === 'wdone') maybeFinish();
        }
        if (d.t === 'wend' && !host) { over = true; phase = 'over'; finalW = `The word was ${WORD.toUpperCase()}`; showVeil(`<div style="font-size:34px">🏁</div><div>${esc(finalW)}</div>`); }
      }
      return {
        onPeer,
        destroy() { lf.kill(); delete window.__wordleDebug; delStyle(); },
      };
    },
    mark: () => '🟩',
  };

  window.HM_GAMES12 = { whunt, wordle };
})();
