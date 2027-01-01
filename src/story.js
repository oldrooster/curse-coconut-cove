// What everything says and does. Each object answers to look, use and talk, and to items used on it.
// A reply is a line of text, a list of lines (functions among them run in turn), or a function that changes the world
// and returns one. '@coconut …' is another voice: the class is in index.html.

export const ITEMS = {
  guide: {
    name: 'So You Want to Be a Pirate', noun: 'the book', talk: 'I read a bit aloud, in a pirate voice. A gull left.',
    look: d => d.gate ? '“Chapter Two: Acquiring a Ship.” The rest has been eaten by weevils. Well-read weevils.' : '“Chapter One: Arriving. Stride up the jetty as though you own it. If asked for papers, have papers.”',
  },
  herring: { name: 'Pickled herring', noun: 'the herring', look: 'It looks as surprised about all this as I am.', talk: 'I told it my plans. It’s the best listener I’ve met since I landed.' },
  stamp: { name: 'Official stamp', noun: 'the stamp', look: '“APPROVED”, backwards, and slightly chewed. There’s a surprising amount of pelican on it.', talk: '“Approved,” I told it. It’s what I’d want to hear.' },
  permit: { name: 'Landing permit', noun: 'the permit', look: '“The bearer, TILLY BILGEWATER, occupation PIRATE (pending), may be ashore.” Pending! It’s practically a yes.', talk: 'I read my own name out twice. It sounded taller.' },
};

const FRESH = { met: false, fed: false, stamped: false, gate: false, ended: false, taken: [], seen: [] };

export function createStory(fx) {
  const did = structuredClone(FRESH); // what has happened so far. Saved with the game
  const { give, lose } = fx;
  const pym = (...lines) => lines.flatMap(l => [() => fx.hop(), `@coconut ${l}`]); // the harbourmaster speaking
  const named = line => [() => fx.dread(), line];

  const meet = () => {
    did.met = true;
    return [
      ...pym('Papers?'), 'You’re a coconut.',
      ...pym('I am the harbourmaster. I am, currently, a coconut. Ambrose Pym. Papers?'),
      'How does a person get to be a coconut?',
      ...pym('One sends a certain captain a bill for parking.'), ...named('@coconut Captain BLACKGRISTLE.'),
      'Do the lanterns always do that?', ...pym('Every time. It’s murder on the lamp oil.', 'He’s cursed half the town. I’m one of the lucky ones. I kept my hat.'),
      'I’m Tilly Bilgewater, and I’m going to be a pirate.',
      ...pym('Not without a landing permit. I’ve filled one in. “Pirate, pending.” It only wants stamping.'), 'So stamp it.',
      ...pym('The pelican has my stamp. I’d have put up more of a fight, but. Well. Look at me.'),
    ];
  };
  const chat = () => {
    if (!did.met) return meet();
    if (did.stamped) return did.gate ? pym('Mind the town, Miss Bilgewater. If anybody offers you a parking space, run.') : pym('There’s a slot in the gate. It takes permits. It’s the most reliable member of staff I have.');
    return did.fed ? ['I’ve got your stamp.', ...pym('So I smell. Well, bring it here, and we’ll do this properly.')] : pym('No stamp, no permit. No permit, no town. I didn’t make the rules. I did, actually. I’m rather proud of them.');
  };
  const stampIt = () => {
    if (!did.met) return [...pym('My stamp! Where did you… no. Papers first. Ask me properly.')];
    did.stamped = true; lose('stamp');
    return ['Right. Where do I press?', ...pym('It needs weight behind it. Official weight. Stand back.'), () => { fx.stamp(); fx.after(1.3, () => give('permit')); }, 'He landed on it with his whole career.', ...pym('Approved. Ow. Welcome to Coconut Cove.')];
  };
  const feed = () => {
    if (did.fed) return 'It’s had one. If I start a tab, I’ll never be free of it.';
    did.fed = true; lose('herring'); fx.feed(); fx.after(1.1, () => give('stamp'));
    return ['It opened up like a carpet bag. In went the herring, and out fell a stamp.', 'I’ve done my first bit of plundering. I’d pictured less drool.'];
  };
  const through = () => { if (!did.gate) return 'Bolted. There’s a brass slot in it, about the size of a permit, looking smug.'; did.ended = true; return ['Right, then. Chin up, hat straight.', () => fx.toTown(), 'Pirate, coming through. Pending.']; };
  const poster = () => [() => fx.card('poster', 'Crew wanted: Captain Blackgristle. No experience, no wages, no leaving. Complainants will be turned into coconuts.', () => fx.say([
    ...named('Captain Blackgristle.'), 'Every pirate story has one. This one’s had his portrait done.',
    'He’s what’s wrong with piracy. I’ll be putting him right.']))];

  const script = {
    signpost: {
      look: '“Town” one way. “Sharks” the other. “Home, if you must.” I mustn’t.',
      use: 'I turned “Home” to point at the sharks. It seemed more honest.',
      talk: 'I asked it for directions. Finally, somebody who’s good at their job.',
      guide: 'The book says a pirate never asks the way. So I read the sign with my eyes half shut.',
    },
    boat: {
      look: 'The Probably Fine. I built her myself. In hindsight, the name was asking for it.',
      use: 'She’s nine parts harbour now. I’ll need a new ship. A bigger one, with fewer holes, or better ones.',
      talk: '“You did very well,” I said. She went glub. She’s never been one for speeches.',
      guide: 'I don’t need Chapter Nine, “Going Down With It”. I skipped to the jetty.',
      herring: 'Put a fish in her and she’s just a badly designed bucket.',
    },
    ship: {
      look: () => [...named('A black ship with one green lantern. That’s Blackgristle’s, or I’m a herring.'), 'It’s been anchored there for a week, apparently. Just looming. You’d think he’d get bored.'],
      use: 'It’s a mile out. My arms are good, but they’re not that good.',
      talk: '“I’M COMING TO DEFEAT YOU!” I shouted. “…LATER!” It’s only fair to give notice.',
    },
    barrel: {
      look: 'Pickled herring, tails up. It’s like a very sad bouquet.',
      use: () => {
        if (did.fed) return 'I’ve smelled of herring quite enough for one evening.';
        if (did.taken.includes('herring')) return 'One herring is provisions. Two herring is a lifestyle.';
        did.taken.push('herring'); give('herring'); return 'I took one by the tail. Nobody stopped me. I think that was my first theft!';
      },
      talk: 'I asked if anyone in there had sea-going experience. They all had. It hadn’t ended well.',
      herring: 'I’m not putting it back. We’ve bonded.',
      stamp: 'Approved herring. No. Focus, Tilly.',
    },
    pelican: {
      look: () => did.fed ? 'It’s looking at my hat now. I’m going to stand somewhere else.' : 'A pelican, with the smug look of a bird that’s eaten something official. There’s a wooden handle poking out of its beak.',
      use: () => did.fed ? 'We’ve done our business. I’d like to keep all ten fingers.' : 'I pulled. It pulled. It’s got the neck for this, and I haven’t.',
      talk: () => { fx.play('pelican', { x: -2.3, delay: .4 }); return did.fed ? 'It burped. In its culture, I believe that’s a receipt.' : '“Drop it,” I said, in my captain’s voice. It thought about dinner, in front of me.'; },
      herring: feed,
      guide: 'It ate page twelve. I hope that wasn’t the page about pelicans.',
      stamp: 'I’ve only just got the stamp out of it. I’m not starting again.',
      permit: 'Oh no. No, no. I’ve seen what it does to stationery.',
    },
    office: {
      look: 'The harbour office. Open all hours, mostly because nobody in it can reach the shutter.',
      use: 'I’d only be behind the counter for a minute before somebody handed me a form.',
      talk: '“Shop!” I called. “I am directly in front of you,” said the coconut.',
    },
    harbourmaster: {
      look: () => did.met ? 'Ambrose Pym, harbourmaster and coconut. He’s got a better moustache than my uncle, and my uncle’s got arms.' : 'There’s a coconut on the counter in a little hat. It’s got a moustache. It’s looking at me as if I’m late.',
      use: () => did.met ? pym('Kindly unhand me. One of us should have some.') : ['I picked it up to see if it was ripe.', ...pym('MADAM.')],
      talk: chat, stamp: stampIt,
      herring: pym('I don’t take bribes. I also don’t take solids.'),
      permit: pym('Not me, the gate. I’ve already seen it. I was there. I have the headache.'),
      guide: pym('Ah, the third edition. They took out the chapter on coconuts. Sales dipped.'),
    },
    poster: {
      look: poster,
      use: 'I drew a small moustache on him. Then I noticed the big one. Now he’s got two.',
      talk: '“You and me,” I said. “Once I’ve got a ship. And a sword. And had some tea.”',
      guide: 'The book says to study your enemy. It doesn’t say what to do if he’s mostly beard.',
      stamp: 'Approve of HIM? I’d sooner stamp the pelican.',
    },
    coconuts: {
      look: 'A crate of coconuts. “Lost property.” Three of them have faces, and one of them’s just winked.',
      use: 'I picked one up. “Left a bit,” it said. “Ooh. There.” I put it down again.',
      talk: ['“Is anyone in there?” I asked.', '@coconut The baker.', '@coconut The dentist.', '@coconut I’m just a coconut, love.'],
      herring: 'They went very quiet. I think the baker’s got a delicate stomach.',
      stamp: 'I’m not approving of this at all. That’s rather the point of me.',
    },
    gate: {
      look: () => did.gate ? 'Open! And beyond it, a whole town that hasn’t heard of me yet.' : '“No admittance without a stamped permit.” And then, smaller, “or with a rude one”.',
      use: through, tap: () => did.gate ? through() : 'Bolted. “No admittance without a stamped permit.” There’s a slot for it, just there.',
      talk: () => did.gate ? '“Thank you,” I said. It creaked. Manners cost nothing, even to gates.' : '“Open up, in the name of Tilly Bilgewater!” I expect that’ll work better later on.',
      permit: () => { did.gate = true; lose('permit'); fx.openGate(); return ['The slot snapped it up, had a think, and went clunk.', 'I’m in! Lawfully! I shan’t mention that part to the other pirates.']; },
      stamp: 'I stamped the gate. It is now an approved gate. It’s still shut.',
      herring: 'The slot’s herring-sized, more or less, but I don’t think it’s herring-minded.',
      guide: '“If a door won’t open, be somebody it opens for.” I hate it when the book’s right.',
    },
  };
  const firsts = {
    jetty: ['Coconut Cove! Act One of my brilliant career.', 'I’ve got a hat, a book on being a pirate, and a boat with a hole in it.', 'Had a boat.'],
  };
  const spare = {
    guide: 'I checked the index. There’s nothing under that. There’s a lot under “scurvy”.', herring: 'A herring isn’t the answer to everything. It’s the answer to something, though. It has that look.',
    stamp: 'I’ve no authority to approve that. I’d still quite like to.', permit: 'It’s already got the only stamp it needs. What it wants is a slot.',
  };
  const nudges = () => {
    if (did.gate) return 'The gate’s open. Town’s that way, and so’s my destiny.';
    if (did.stamped) return 'I’ve got a stamped permit, and there’s a permit-shaped slot in the town gate.';
    if (!did.met) return 'There’s a light on in the harbour office, and somebody small at the counter. I ought to talk to him.';
    if (did.fed) return 'I’ve got the stamp. Pym’s got the permit. They should meet.';
    if (did.taken.includes('herring')) return 'The pelican won’t give up that stamp for nothing. It might for a fish.';
    return 'I’ll never out-pull a pelican. But everybody’s got a price, and there’s a barrel right beside it.';
  };

  const say = r => typeof r === 'function' ? r(did) : r;
  return {
    state: () => structuredClone(did),
    restore(s) { for (const k in did) did[k] = structuredClone(s[k] ?? FRESH[k]); did.ended = false; }, // older saves know less, so anything missing is as it was at the start
    items(s) { // nothing she needs may be missing, even if the game closed halfway through a sentence
      const items = (s.items ?? []).filter(i => i in ITEMS), add = (id, need) => { if (need && !items.includes(id)) items.push(id); };
      add('guide', true); add('herring', s.taken?.includes('herring') && !s.fed); add('stamp', s.fed && !s.stamped); add('permit', s.stamped && !s.gate);
      return items;
    },
    // What she says on walking in
    arrive(room) { if (!did.seen.includes(room)) { did.seen.push(room); const l = say(firsts[room]); if (l?.length) return l; } },
    over: () => did.ended,
    hint: () => nudges(),
    knows: id => id in script,
    act: (id, verb) => say(script[id][verb] ?? script[id].look), // tap means look, unless it's a way out
    useOn: (item, id) => say(script[id][item] ?? spare[item]),
    item: (id, verb) => say(ITEMS[id][verb]),
    combine: (a, b) => `I introduced ${ITEMS[a].noun} to ${ITEMS[b].noun}. It was a bit awkward for everyone.`,
  };
}
