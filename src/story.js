// The story's machinery, its items and its voices. What everything says is in src/story/act1.js, act2.js and act3.js.
// A reply is a line of text, a list (functions among them run in turn, and may return more), { ask } for a conversation,
// { go: 'exit' } to leave the room, or a function returning one of those. '@nell …' is another voice, from VOICES.
import act1 from './story/act1.js';
import act2 from './story/act2.js';
import act3 from './story/act3.js';

export const VOICES = { // who: [name, colour]
  coconut: ['Ambrose Pym', '#f0b473'], baker: ['Mr Crumb', '#f4d9a0'], dentist: ['Dr Pullman', '#9fe0e0'], barry: ['Barry', '#d6a878'], crumb: ['Mrs Crumb', '#ffc2cf'], nell: ['Nell', '#ffae9a'],
  mungo: ['Mungo', '#ffb060'], teague: ['Two-Tooth Teague', '#c4d46a'], wick: ['Wick', '#9fd88a'], madge: ['Madge', '#ffd25e'], statue: ['Sir Reginald', '#c8c4d4'], pelican: ['Pelican', '#ffffff'],
  edith: ['Edith', '#d9b8ff'], edmund: ['Edmund', '#9fe4f0'], percival: ['Captain Perhaps', '#a9bcff'], face: ['The Face', '#7fd0ff'], echo: ['Echo', '#c9a6ff'], quill: ['Miss Quill', '#cfe0a8'], idol: ['The Management', '#6ff0a0'],
  lumley: ['Keeper Lumley', '#ffe08a'], dusty: ['Miss Dustworthy', '#d8c8a0'], rat: ['Maestro Ratconi', '#d0b8b0'], caruso: ['Roberto Crusoe', '#ffb0d0'], volcano: ['Mount Maybe', '#ff9a5a'], kraken: ['The Kraken', '#f09ad0'], sid: ['Sid', '#c8d890'], parrot: ['Polly', '#ff8a7a'], scarecrow: ['Scarecrow', '#e8c860'],
  gristle: ['Captain Blackgristle', '#a6e88a'], nigel: ['Nigel', '#ffd9a0'], slopp: ['Mrs Slopp', '#f0a878'], ledger: ['Mr Ledger', '#c8d0d8'], mother: ['Mrs Tuffet', '#f0b8e8'], crowd: ['The coconuts', '#e0b080'],
};

// when: she has it exactly while this is true, so giving and taking items is only ever a matter of what has happened. icon: if it shares another's picture
export const ITEMS = {
  guide: { name: 'So You Want to Be a Pirate', noun: 'the book', when: () => true, talk: 'I read a bit aloud, in a pirate voice. Somebody left.',
    look: s => s.won ? '“The End. If you have got this far, you are a pirate. If you have not got this far, how are you reading this?”' : s.cursed ? '“Chapter Nineteen: Your Nemesis. Before the duel, make a list. Most duels are lost by people who left something in the other coat.”' : s.signed ? '“Chapter Twelve: Curses.” It’s just the word “don’t”, over and over, for nine pages.' : s.sailed ? '“Chapter Seven: The Open Sea. It is mostly the same bit.”' : s.gate ? '“Chapter Two: Acquiring a Ship. You will need a hull, a sail, an anchor and some people to shout at.”' : '“Chapter One: Arriving. Stride up the jetty as though you own it. If asked for papers, have papers.”' },
  herring: { name: 'Pickled herring', noun: 'the herring', when: s => s.taken.includes('herring') && !s.fed || s.herring && !s.dived, look: 'It looks as surprised about all this as I am.', talk: 'I told it my plans. It’s the best listener I’ve met since I landed.' },
  stamp: { name: 'Official stamp', noun: 'the stamp', when: s => s.fed && !s.stamped, look: '“APPROVED”, backwards, and slightly chewed. There’s a surprising amount of pelican on it.', talk: '“Approved,” I told it. It’s what I’d want to hear.' },
  permit: { name: 'Landing permit', noun: 'the permit', when: s => s.stamped && !s.gate, look: '“The bearer, TILLY BILGEWATER, occupation PIRATE (pending), may be ashore.” Pending! It’s practically a yes.', talk: 'I read my own name out twice. It sounded taller.' },
  gerald: { name: 'Gerald', noun: 'Gerald', when: s => s.gerald && !s.baker, look: 'Gerald, a sourdough starter. Mrs Crumb says he’s pining. He’s certainly gone flat.', talk: '“Cheer up,” I said. One bubble came up, very slowly, and regretted it.' },
  baker: { name: 'Mr Crumb', icon: 'coconut', noun: 'the baker', when: s => s.found && !s.baker, look: 'Mr Crumb, master baker. He smells of warm bread and coconut. Well, he would.', talk: '@baker Is she well? Has she been knocking back the dough? She never knocks it back.' },
  biscuit: { name: 'Ship’s biscuits', noun: 'the biscuits', when: s => s.biscuit && !(s.anchor && s.tooth), look: 'Two of them. They’re sold in pairs, for safety. One’s still got somebody’s tooth in it.', talk: '“Knock knock,” I said, and knocked. It’d make a good door.' },
  pie: { name: 'Hot pie', noun: 'the pie', when: s => s.pie && !s.mungo, look: 'A proper pie, with a lid and everything. It’s taking all my strength to be a pirate and not a person with a pie.', talk: '“You’re for somebody else,” I told it. One of us was very brave about it.' },
  bloomers: { name: 'Enormous bloomers', noun: 'the bloomers', when: s => s.bloomers && !s.sailOn, look: 'You could house a family in these. Or, with a good breeze, move one.', talk: 'I don’t know what you say to another woman’s bloomers. I said “Evening.”' },
  anchor: { name: 'Anchor', noun: 'the anchor', when: s => s.anchor && !s.anchorOn, look: 'Small, rusty and extremely heavy. My satchel’s being very good about it.', talk: 'I told it we were going places. It’s not really that sort of item.' },
  breadstick: { name: 'Breadstick', noun: 'the breadstick', when: s => s.breadstick && !s.baton, look: 'It was going to be a loaf. It’s long, thin and straight. It’s got a future in something, but not sandwiches.', talk: 'I gave it a flourish. Somewhere, a trumpet nearly came in.' },
  oilcan: { name: 'Can of lamp oil', noun: 'the lamp oil', when: s => s.oil && !s.oiled, look: 'Free lamp oil, from a man who’s never given anybody anything. I ought to have it framed.', talk: '“Blackg…” No. I’ll only use it up.' },
  nameplate: { name: 'Ship’s nameplate', noun: 'the nameplate', when: s => s.nameplate && !s.lens, look: '“Probably Fine.” It’s the only part of her that came off on purpose.', talk: '“You’ll be remembered,” I told it. I nearly set myself off.' },
  lens: { name: 'Lighthouse lens', noun: 'the lens', when: s => s.lens && !s.lensOn, look: 'I looked through it, and saw my own eyebrow, the size of a badger.', talk: '“Testing,” I said, through it. My mouth must have been ENORMOUS.' },
  shiplamp: { name: 'Ship’s lamp', noun: 'the lamp', when: s => s.shiplamp && !s.lampOn, look: 'A proper brass ship’s lamp. It’s warm, and it smells of adventure. That might be the oil.', talk: 'I won’t say you-know-who near it. It’s only little.' },
  coin: { name: 'Gold coin', noun: 'the coin', when: s => s.coin && !s.paid, look: 'Real gold! It’s got a skull on it, and a bite, where somebody checked.', talk: 'Money talks. This said “spend me on a ship”, quite clearly.' },
  crewforms: { name: 'Crew papers', icon: 'forms', noun: 'the crew papers', when: s => s.forms && !(s.mungo && s.tooth && s.signedOn), look: s => { const n = 3 - !!s.mungo - !!s.tooth - !!s.signedOn; return `Three dotted lines, in triplicate. ${['', 'One to go.', 'Two to go.', 'Nobody’s signed yet. It’s early days.'][n]}`; }, talk: 'I read out clause nine. I think I’ve been asleep.' },
  inkpad: { name: 'Red ink pad', noun: 'the ink pad', when: s => s.forms && !s.signedOn, look: 'For those who sign with a thumb, a hoof, or other.', talk: '“Ink,” I told it. It knew.' },
  contract: { name: 'Crew contract', noun: 'the contract', when: s => s.mungo && s.tooth && s.signedOn && !s.hired, look: 'An X, a dental impression and a large red footprint. It’s the best crew anybody’s ever had. It’s mine!', talk: 'I read out the names. “X. Crunch. Flap.” Gives you chills.' },
  bottle: { name: 'Message in a bottle', noun: 'the bottle', when: s => s.bottle && !s.map, look: 'There’s a note rolled up inside, and a cork that’s made up its mind.', talk: 'I shouted “HELLO” at the message. It’s a good idea whose time hasn’t come.' },
  empty: { name: 'Empty bottle', icon: 'bottle', noun: 'the bottle', when: s => s.map && !s.water, look: 'I put the note back in, to keep it tidy. There’s plenty of room for something else.', talk: 'I blew across the top. Somewhere out there, a ship turned round.' },
  spirits: { name: 'First Thoughts', noun: 'the water', when: s => s.water && !(s.tea && s.witness && s.simmer), look: 'Water from the Spring of First Thoughts. My first thought was “ooh, blue”.', talk: 'I told it a secret. I’ve no idea why. It just came out.' },
  barry: { name: 'Barry', icon: 'coconut', noun: 'Barry', when: s => s.barryHeld, look: 'Able Seaman Barry. I’ve never met anybody so calm.', talk: '@barry I’m just a coconut, love.' },
  mango: { name: 'Mango', noun: 'the mango', when: s => s.mango && !s.arrow, look: 'Ripe, red and only slightly dented by Barry.', talk: 'It’s a good listener, for something that’s mostly stone.' },
  charcoal: { name: 'Lump of charcoal', icon: 'soot', noun: 'the charcoal', when: s => s.charcoal && !s.labelled, look: 'It’s burnt wood, or a very small night. It’d write on anything.', talk: 'I’ve got some on my nose now, haven’t I?' },
  arrow: { name: 'Blank signboard', noun: 'the signboard', when: s => s.arrow && !s.labelled, look: 'An arrow with nothing written on it. It’s got all the confidence and none of the facts. I like it.', talk: '“Where to?” I asked. It pointed at my foot.' },
  sign: { name: 'Finished signboard', icon: 'arrow', noun: 'the sign', when: s => s.labelled && !s.signed, look: 'It says “ALL OF IT”, with an arrow. I think that covers us.', talk: 'I told it to be firm. Signs can smell fear.' },
  ticket: { name: 'Ticket number 6', icon: 'ticket', noun: 'the ticket', when: s => s.tea && !s.served, look: 'Number six! Held for two hundred years by people who weren’t sure.', talk: '“Six,” I said, to practise. “SIX!” That’s the one.' },
  witnessform: { name: 'Form 12b', icon: 'forms', noun: 'Form 12b', when: s => s.served && !s.witness, look: '“To view a Bargain, attach one witness to the Bargain.” It’s got a space at the bottom for them to sign.', talk: 'I read it aloud and a bird fell out of a tree.' },
  signedform: { name: 'Form 12b, signed', icon: 'forms', noun: 'the signed form', when: s => s.witness && !s.sealed, look: '“P. Perhaps, Captain.” Underlined! There’s a man who’s found his feet, or would if he had any.', talk: '“Well done,” I told it. Paperwork never gets told.' },
  sealwax: { name: 'Purple sealing wax', noun: 'the sealing wax', when: s => s.sealwax && !s.sealed, look: 'A stick of purple wax. Opera singers use it for lighting, and for letters to people who didn’t clap.', talk: 'I told it a secret. Sealed.' },
  sealedform: { name: 'Form 12b, signed and sealed', icon: 'sealed', noun: 'the sealed form', when: s => s.sealed && !s.scroll, look: 'Signed! Sealed! All it needs now is delivering. I think there’s a song in that.', talk: 'I did a little fanfare at it. It’s that sort of form.' },
  rope: { name: 'Coil of rope', noun: 'the rope', when: s => s.ropeTaken && !s.roped, look: 'Good strong rope. It’s the only thing on this ship you can’t put your hand through.', talk: 'I asked it if it was up to the job. It said it was a frayed knot. I’m not sorry.' },
  scroll: { name: 'The Bargain', noun: 'the Bargain', when: s => s.scroll && !s.won, look: ['“One curse, supplied as seen. Price: the customer’s dearest treasure.” He paid with a button.', '“If the price was false, the curse may be RETURNED TO THE CUSTOMER. This needs a Notice in his TRUE NAME, signed by him. It needs his TRUE dearest treasure. And it needs witnesses.”', 'It’s a shopping list! I’m brilliant at shopping lists.'], talk: 'I read the small print aloud. It got smaller.' },
  soup: { name: 'Bowl of green soup', noun: 'the soup', when: s => s.soup && !s.plantFed, look: 'It’s green, it’s warm, and it’s just blinked. Mrs Slopp says it’d put a horse to sleep.', talk: '“Blorp,” it said. I’d rather not say what we talked about.' },
  jersey: { name: 'Crew jersey', noun: 'the jersey', when: s => s.jersey && !s.unmasked, look: 'Blue and white stripes, regulation itch. I’m carrying it. Nobody actually wears them.', talk: '“Arr,” I said, to get it used to me.' },
  flower: { name: 'Peony', noun: 'the peony', when: s => s.flower && !s.password, look: 'It’s big, it’s pink and it’s ridiculous. It’s the nicest thing on this whole rock.', talk: 'I told it it was lovely. It knew.' },
  crowbar: { name: 'Crowbar', noun: 'the crowbar', when: s => s.crowbar && !s.certificate, look: 'A crowbar. It opens everything except conversations.', talk: '“We’ll go far,” I told it. “We’ll go through doors.”' },
  wax: { name: 'Moustache wax', noun: 'the wax', when: s => s.wax && !s.tash, look: '“Captain’s Own. Extra Menacing Hold.” It’s clear wax. On its own, it’d only make me shiny.', talk: 'I asked it for style tips. It was very firm.' },
  soot: { name: 'Handful of soot', noun: 'the soot', when: s => s.soot && !s.tash, look: 'The blackest black there is. It won’t stay on anything, though. It needs something sticky.', talk: 'I breathed out to say something, and now I’ve got less soot and more face.' },
  supperpie: { name: 'Mrs Slopp’s pie', icon: 'pie', noun: 'the pie', when: s => s.soot && !s.motherPie, look: 'A very good pie with a slight hint of Barry. Mrs Slopp says it’s for the old lady upstairs.', talk: '“Not you too,” I said. I keep meeting pies at the wrong time.' },
  portrait: { name: 'Captain’s portrait card', noun: 'the card', when: s => s.portrait && !s.sandwich, look: '“Number 1 of 1. Collect them all!” It’s just him. Nigel’s got forty.', talk: 'I did his voice. “Ooh, look at my BEARD.” It’s uncanny.' },
  certificate: { name: 'Old certificate', noun: 'the certificate', when: s => s.certificate && !(s.notice && s.sack), look: '“Barnaby Tuffet, aged 7, has swum ONE WIDTH (with armbands).” Oh, that’s lovely. That’s the best thing I’ve ever seen.', talk: '“Well done, Barnaby,” I said. I meant it, a bit.' },
  notice: { name: 'Notice of Return', noun: 'the notice', when: s => s.notice && !s.sandwich, look: '“I, BARNABY TUFFET, take back one curse, used.” It wants his signature. He’s never going to sign that. Not if he can see it.', talk: 'I read it aloud, in a legal voice. I felt my hair go grey.' },
  autograph: { name: 'Portrait card, with a secret', icon: 'portrait', noun: 'the card', when: s => s.sandwich && !s.signature, look: 'The notice is behind the card, with just the dotted line peeping out. It looks like a place for an autograph. That’s because it is.', talk: 'I told it to act natural. It’s cardboard. It’s very good at it.' },
  signed: { name: 'Signed notice', noun: 'the signed notice', when: s => s.signature && !s.won, look: 'Signed, with a flourish, and “To my biggest fan”. It’s legally binding and quite touching.', talk: '“Gotcha,” I whispered.' },
  teddy: { name: 'Mr Cuddlesworth', noun: 'the teddy', when: s => s.teddy && !s.won, look: 'The captain’s dearest treasure. One ear’s been cuddled right off. He’s got a little hat on.', talk: '“You’ve seen things,” I said. He had. You could tell.' },
  beer: { name: 'Ginger beer', noun: 'the ginger beer', when: s => s.beer && !s.hiccups, look: '“Slopp’s Explosive Ginger Beer. Do not shake. Do not breathe near.”', talk: 'It fizzed at me. I think we’re fighting.' },
  sack: { name: 'Sack of witnesses', noun: 'the witnesses', when: s => s.sack && !s.won, look: 'Six townspeople, one sack. They’ve started a committee.', talk: ['@crowd Are we nearly there?', 'Nearly.', '@crowd Somebody’s elbow’s in my face.', 'None of you has got elbows.', '@crowd That’s what’s so worrying about it.'] },
};
const IDS = Object.keys(ITEMS);

// For anything nobody thought of. Each item goes through its own list
const SPARE = {
  guide: ['I checked the index. There’s nothing under that. There’s a lot under “scurvy”.', 'The book says “when in doubt, swagger”. I swaggered. I’m still in doubt.', 'Chapter Four says never lend this book to anyone, or anything. Chapter Four’s got a bite out of it.', '“A pirate knows when to stop.” I’ll stop, then.'],
  any: [i => `I don’t think ${i} can help with that. I’m not sure anything can.`, i => `I tried it with ${i}. Everybody involved was very polite about it.`, i => `No. ${i[0].toUpperCase()}${i.slice(1)} deserves better.`, () => 'That was a terrible idea, and I’d like it known I had it on purpose.', i => `I held out ${i} and waited. Nothing happened, but with real conviction.`, () => 'That’s not it. I can tell, because of all the nothing.'],
};
const PAIRS = [(a, b) => `I introduced ${a} to ${b}. It was a bit awkward for everyone.`, (a, b) => `I rubbed ${a} on ${b}. Now I’ve got both of them, but worse.`, (a, b) => `${a[0].toUpperCase()}${a.slice(1)} and ${b}. It sounds like a pub.`];

export function createStory(fx) {
  const d = { taken: [], seen: [] }; let n = 0; // d: what has happened so far. Saved with the game
  const set = (...flags) => () => { for (const f of flags) d[f] = true; };
  const run = (r, ...a) => typeof r === 'function' ? r(...a) : r;
  const tools = {
    d, fx, set, run,
    named: line => [() => fx.dread(d), line], // whenever anybody says his name
    // A conversation: topics() lists [what she says, the answer, over?], and false for anything not available yet
    chat: (topics, bye = 'I’ll be off.', last = []) => ({ ask: () => [...topics().filter(Boolean), [bye, last, true]] }),
    once: (flag, first, later) => () => d[flag] ? run(later) : (d[flag] = true, run(first)),
    way: (look, o = {}) => ({ look, go: true, ...o }), // a way out
    cycle: (...lines) => { let i = 0; return () => lines[i++ % lines.length]; },
  };
  const acts = [act1, act2, act3].map(a => a(tools)), rooms = Object.assign({}, ...acts.map(a => a.rooms)), firsts = Object.assign({}, ...acts.map(a => a.firsts)), pairs = Object.assign({}, ...acts.map(a => a.pairs));
  const thing = (id, room = fx.room().id) => rooms[room]?.[id];
  return {
    state: () => structuredClone(d),
    restore(s) { // older saves know less, and anything missing hasn't happened
      for (const k in d) delete d[k]; for (const [k, v] of Object.entries(s)) if (!['room', 'x', 'z', 'heading', 'items', 'v', 'when', 'ended'].includes(k)) d[k] = structuredClone(v); d.taken ??= []; d.seen ??= [];
    },
    items: () => IDS.filter(i => ITEMS[i].when(d)),
    arrive(room) { if (!d.seen.includes(room)) { d.seen.push(room); const l = run(firsts[room]); if (l?.length) return l; } }, // what she says on walking in
    over: () => !!d.ended,
    hint: () => { for (const a of acts) { const h = a.hint(); if (h) return h; } },
    knows: (id, room) => !!thing(id, room),
    act(id, verb) { // tap means look, unless it's a way out
      const t = thing(id), blocked = d.nut && (verb === 'use' || t.go && verb === 'tap') && !t.nut; if (blocked) return t.go ? 'There’s a step. I’ve never noticed how high steps are.' : 'I’ve got no hands. I’ve hardly got a face.';
      if (t.go && (verb === 'use' || verb === 'tap') && !t[verb]) return { go: id };
      return run(t[verb]) ?? run(t.look);
    },
    useOn(item, id) {
      const t = thing(id); if (d.nut) return 'I nudged it with my forehead. I am almost entirely forehead.';
      const r = run(t[item]) ?? run(t.any, ITEMS[item].noun, item); if (r) return r; const list = SPARE[item] ?? SPARE.any; return run(list[n++ % list.length], ITEMS[item].noun);
    },
    item: (id, verb) => run(ITEMS[id][verb], d),
    combine: (a, b) => run(pairs[`${a}+${b}`] ?? pairs[`${b}+${a}`]) ?? PAIRS[n++ % PAIRS.length](ITEMS[a].noun, ITEMS[b].noun),
  };
}
