// The whole game, step by step: room by room, what to do and a few words of what should be said back.
// Used by the tests to play it with a mouse and a finger, and a handy crib. [object, verb], [object, item], [item + item] or ['>', room]. /…/ picks an answer.
export const ACT1 = { jetty1: [
  ['harbourmaster', 'talk', /BLACKGRISTLE/], ['barrel', 'use', /first theft/], ['pelican', 'herring', /out fell a stamp/], ['harbourmaster', 'stamp', /whole career/], ['gate', 'permit', /I’m in/], ['>', 'cove', 'gate'], ['>', 'square'],
  ['>', 'cove'], ['>', 'shipyard'], ['madge', 'talk', /making a LIST/], ['>', 'cove'], ['>', 'lighthouse'], ['lumley', 'talk', /ROCKS/, /spare ship/, /Keep shouting/], ['>', 'cove'], ['>', 'shipyard'], ['>', 'cove'], ['>', 'square'],
  ['wick', 'talk', /free can/, /Say the name/, /Say the name/, /Say the name/, /Good night/], ['>', 'museum'], ['dusty', 'talk', /TRAGIC/, /That’s the lens/, /look round/], ['>', 'square'],
  ['>', 'bakery'], ['crumb', 'talk', /Albert/, /your husband/, /Chin up/], ['gerald', 'use', /mission/], ['bread', 'use', /swishes/], ['>', 'square'],
  ['>', 'tavern'], ['biscuits', 'use', /tooth/], ['teague', 'talk', /racket/, /enter/], ['>', 'cellar'], ['maestro', 'breadstick', /MUSIC/], ['>', 'tavern'],
  ['teague', 'talk', /Three out of three/, /enter/, /tickled/, /money back/, /flowerbeds/], ['>', 'square'], ['well', 'biscuit', /ANCHOR/],
], town2: [
  ['>', 'cove'], ['>', 'jetty'], ['harbourmaster', 'talk', /triplicate/, /hire a crew/, /let you get on/], ['coconuts', 'gerald', /Mr Crumb/], ['coconuts', 'biscuit', /ship’s doctor/], ['pelican', 'inkpad', /red foot/], ['pelican', 'crewforms', /first mate/], ['boat', 'use', /MUSEUM/], ['>', 'cove', 'gate'], ['>', 'square'],
  ['>', 'museum'], ['dusty', 'nameplate', /lighthouse lens/], ['>', 'square'], ['>', 'bakery'], ['crumb', 'baker', /LID/], ['>', 'square'], ['washing', 'use', /got a sail/], ['>', 'tavern'], ['mungo', 'pie', /Mungo’s in/], ['>', 'square'],
  ['>', 'cove'], ['>', 'shipyard'], ['>', 'cove'], ['>', 'lighthouse'], ['beacon', 'lens', /right way up/], ['beacon', 'oilcan', /ship’s lamp/], ['>', 'cove'], ['>', 'shipyard'],
  ['madge', 'bloomers', /BOW/], ['madge', 'anchor', /biscuit/], ['madge', 'shiplamp', /good idea/], ['madge', 'coin', /deposit/], ['madge', 'contract', /She called me Captain/], ['gangplank', 'use', /legend/, /Cast off/], ['@', 'deck'],
  ['barrel', 'use', /catering/], ['pelican', 'herring', /brought back a bottle/], ['dentist', 'bottle', /tell the wheel/, 'card'], ['wheel', 'use', /not moving/], ['sail', 'talk', /HOLD ON/, /HIS name/], ['@', 'beach'],
] };
export const ACT2 = { isle: [
  ['mungo', 'talk', /swap it/, /drawbridge/, /Keep it up/], ['fire', 'use', /charcoal/], ['barry', 'use', /solid weight/], ['>', 'isle'], ['village', 'tap', /here I am at the crossroads/], ['>', 'jungle'], ['village', 'tap', /second thoughts/], ['mango', 'barry', /BONK/], ['>', 'isle'], ['>', 'beach'], ['castle', 'mango', /arrow-shaped/], ['arrow+charcoal', '', /ALL OF IT/],
  ['>', 'isle'], ['>', 'jungle'], ['post', 'sign', /stood up straight/], ['>', 'temple'], ['quill', 'talk', /NEVER|number six/], ['>', 'isle'], ['>', 'jungle'],
  ['>', 'spring'], ['face', 'talk', /SPRING IS OPEN/, /Tilly/, /Lint/, /Barry/, /be a pirate/], ['pool', 'empty', /filled the bottle/, /Better not/], ['>', 'volcano'], ['volcano', 'spirits', /SIMMER/], ['>', 'isle'], ['>', 'spring'], ['>', 'isle'], ['>', 'jungle'],
  ['>', 'village'], ['edith', 'talk', /Milk first/], ['teapot', 'spirits', /number SIX/], ['>', 'isle'], ['>', 'temple'], ['quill', 'ticket', /Form 12b/], ['>', 'isle'], ['>', 'village'], ['percival', 'spirits', /BUTTON/], ['>', 'isle'], ['>', 'jungle'],
  ['>', 'temple'], ['quill', 'signedform', /not SEALED/], ['>', 'isle'], ['>', 'beach'], ['>', 'isle'], ['>', 'wreck'], ['caruso', 'talk', /YEAR/, /stopped singing/, /interrupt/], ['>', 'isle'], ['>', 'beach'], ['>', 'isle'], ['>', 'spring'], ['echo', 'talk', /SPAGHETTI/], ['>', 'isle'], ['>', 'beach'], ['>', 'isle'], ['>', 'wreck'], ['caruso', 'talk', /clapped/, /SPAGHETTI/],
  ['>', 'isle'], ['>', 'beach'], ['>', 'isle'], ['>', 'volcano'], ['volcano', 'sealwax', /history/], ['>', 'isle'], ['>', 'spring'], ['>', 'isle'], ['>', 'temple'], ['quill', 'sealedform', /coconut/, 'card'], ['box', 'use', /shredder/], ['quill', 'talk', /KNEES.*Gristle Rock/, /not Tilda/, /To Gristle Rock/], ['@', 'ghostship'],
  ['coil', 'use', /rope/], ['kraken', 'rope', /Open wide/], ['capstan', 'use', /TICKLES/, /Hold on/], ['@', 'landing'],
] };
export const ACT3 = { rock: [
  ['hall', 'talk', /no/], ['brig', 'use', /POP/, /Say his name/], ['@', 'brig'], ['barry', 'use', /need you/], ['dentist', 'talk', /wax/], ['>', 'hall'], ['nigel', 'talk', /moustache/, /go through/, /As you were/], ['>', 'galley'], ['chimney', 'barry', /blackest soot/], ['soot+wax', '', /MOUSTACHE/],
  ['slopp', 'talk', /Nobody’s ever asked/, /bowl of soup/, /smells wonderful/], ['beer', 'use', /hiccups/], ['tray', 'beer', /Bottoms up/], ['>', 'garden'], ['maurice', 'soup', /snoring/], ['peony', 'use', /size of my head/], ['>', 'galley'], ['>', 'hall'], ['>', 'brig'],
  ['crowd', 'talk', /embarrassing/, /less scared/, /be back/], ['>', 'laundry'], ['sid', 'talk', /clean jerseys/, /baking PIES/], ['basket', 'use', /soap and feet/], ['>', 'brig'], ['>', 'hall'], ['nigel', 'talk', /portrait/], ['nigel', 'flower', /pretty please/],
  ['>', 'chamber'], ['mother', 'supperpie', /Barnaby/, /captain’s MOTHER/, /must be off/], ['teddy', 'barry', /kidnapped/], ['>', 'hall'], ['>', 'office'], ['cabinets', 'use', /painted it shut/, /Tuffet/], ['>', 'treasury'], ['parrot', 'talk', /FEATHERS/, /Pretty please/], ['tools', 'use', /crowbar/], ['>', 'office'], ['cabinets', 'crowbar', /ARMBANDS/],
  ['desk', 'certificate', /dotted line/], ['notice+portrait', '', /genius/], ['>', 'hall'], ['>', 'brig'], ['crowd', 'certificate', /witnesses/], ['>', 'hall'], ['>', 'chamber'], ['>', 'roof'], ['gristle', 'autograph', /SIGNED IT/],
  ['gristle', 'talk', /nemesis|NEMESIS/, /DEFEAT/, /tickled/, /bar stool/, /money back/, /flowerbeds/, /Sail home/], ['@', 'jetty'], ['harbourmaster', 'talk', /NOT PENDING/, 'card'], ['end'],
] };
