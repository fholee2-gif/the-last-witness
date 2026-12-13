/* =========================================================================
   THE LAST WITNESS - Episode 1: "Room 214"
   Story source. Run `npm run content` to compile public/episodes/ep01.json.
   ========================================================================= */

const k = (text) => ({ speaker: 'player', text })
const nar = (text) => ({ text })
const say = (speaker, text) => ({ speaker, text })

export default {
  schemaVersion: 1,
  id: 'ep01',
  number: 1,
  version: 1,
  title: 'Room 214',
  subtitle: 'The Meridian forgets nothing. It just keeps different books.',
  synopsis:
    'A night auditor vanishes from a waterfront hotel. Her sister has a voicemail she cannot bear to hear again, the manager has a ledger he cannot explain, and every answer points toward a room that was paid for in cash.',
  estimatedMinutes: 15,
  contentWarning: 'Crime, psychological suspense, implied violence, adult language. No graphic content.',

  locations: {
    pier: {
      preset: 'pier',
      time: 'night',
      weather: 'rain',
      caption: 'Kestrel Point · 4:40 AM · Rain',
    },
    precinct: {
      preset: 'precinct',
      time: 'night',
      caption: 'Harbor City Police · Homicide floor',
    },
    'hotel-lobby': {
      preset: 'hotel-lobby',
      time: 'night',
      caption: 'The Meridian · Kestrel Street',
    },
    'hotel-office': {
      preset: 'hotel-office',
      time: 'night',
      caption: "The Meridian · Manager's office",
    },
    'hotel-room': {
      preset: 'hotel-room',
      time: 'night',
      caption: 'The Meridian · Room 214',
    },
    corridor: {
      preset: 'corridor',
      time: 'night',
      caption: 'The Meridian · Fourth floor',
    },
    docks: {
      preset: 'docks',
      time: 'night',
      weather: 'fog',
      caption: 'Pier Four · Kestrel Point',
    },
  },

  characters: {
    kutler: {
      name: 'Dana Kutler',
      role: 'Chief of Police',
      age: 52,
      bio: 'Twenty-eight years in Harbor City. Kutler has survived four mayors by knowing which favors can be acknowledged and which must never be written down. She is not cruel, and that is what makes her dangerous.',
      color: '#8fa3b8',
      voice: { pitch: 0.85, rate: 0.95 },
    },
    cass: {
      name: 'Cass Voss',
      role: "Lena's sister · Paramedic",
      age: 31,
      bio: 'Cass has spent her adult life being the person who arrives after the worst has happened. She is direct, tired and not impressed by badges. She and Lena had been estranged for eight months, a fact she offers only when cornered.',
      color: '#b98f74',
      voice: { pitch: 1.05, rate: 0.98 },
    },
    sasha: {
      name: 'Sasha Wynn',
      role: 'Detective · Your partner',
      age: 43,
      bio: 'A fifteen-year veteran with a dry laugh and a talent for making other people do the talking. Sasha trained half the Homicide unit and has been quietly passed over for promotion three times. She says she prefers the work. Nobody has ever asked her twice.',
      color: '#8fa3b8',
      voice: { pitch: 0.92, rate: 0.96 },
    },
    mari: {
      name: 'Mari Vega',
      role: 'Bartender · The Meridian',
      age: 29,
      bio: 'Mari reads people for a living and trusts almost none of them. She has worked at the Meridian for two years and is three months behind on rent. She is not a hero and does not want to become one by accident.',
      color: '#c9a45c',
      voice: { pitch: 1.1, rate: 1.02 },
    },
    jonas: {
      name: 'Jonas Feld',
      role: 'Manager · The Meridian',
      age: 54,
      bio: 'Jonas has run the Meridian for eleven years and speaks about it like a family he inherited. He dresses better than he can afford. The gap between those two facts is where his secrets live.',
      color: '#a89a7c',
      voice: { pitch: 0.9, rate: 0.94 },
    },
    sahl: {
      name: 'Viktor Sahl',
      role: 'Consultant · Halcyon Development',
      age: 47,
      bio: 'Sahl appears in city records as a consultant, a lobbyist and twice as the sole director of companies that no longer exist. He is unfailingly polite. People who describe him always mention the coat before the face.',
      color: '#8c8c92',
      voice: { pitch: 0.82, rate: 0.88 },
    },
    nico: {
      name: 'Nico Reyes',
      role: 'Dock worker',
      age: 38,
      bio: 'Nico has worked the Kestrel docks for sixteen years. He has seen enough police cars to know that the ones who ask questions nicely are usually the ones with something to hide.',
      color: '#7fa98a',
      voice: { pitch: 0.88, rate: 0.92 },
    },
  },

  evidence: {
    'ev-bike': {
      name: "Lena's Bicycle",
      category: 'physical',
      summary: 'Chained at the pier with the chain cut and the front wheel folded.',
      detail:
        'The chain was cut with bolt cutters, one clean stroke. The front wheel is buckled inward. Someone threw the bike against the rail hard enough to bend it, or something heavy landed on it.',
      source: 'Kestrel Point pier',
    },
    'ev-phone': {
      name: "Lena's Cracked Phone",
      category: 'digital',
      summary: 'Found under the rail. Battery dead, SIM removed.',
      detail:
        'A phone in a monogrammed case, L.V. The screen is shattered and the SIM tray is empty. Whoever dropped it wanted it found without being able to identify itself.',
      source: 'Under the pier rail',
    },
    'ev-dockworker': {
      name: "Nico's Statement",
      category: 'testimony',
      summary: 'A gray sedan idled at the pier gate around 4 AM. No plates.',
      detail:
        'Nico saw a gray sedan by the gate near four in the morning. The driver stayed inside. He remembers a long coat and the fact that the car did not hurry, even when the rain got worse.',
      source: 'Nico Reyes, dock worker',
    },
    'ev-cigarette': {
      name: 'Imported Cigarette',
      category: 'physical',
      summary: 'A Nativa cigarette, smoked down by the bollard.',
      detail:
        'An expensive imported cigarette, smoked almost to the filter. Someone waited at the pier long enough to finish it. The brand shows up in the smoking lounge of the Meridian and in the ashtrays of people who prefer not to be photographed.',
      source: 'Pier bollard',
    },
    'ev-voicemail': {
      name: "Lena's Voicemail",
      category: 'testimony',
      summary: 'A 3:52 AM call to Cass: “I saw something at the Meridian. Room two-fourteen.”',
      detail:
        'Lena speaking low and fast: “Cass, it’s me. I saw something at the Meridian. Room two-fourteen. There’s a man here who isn’t who the register says. If I don’t call back by six… don’t go to the police. Go to the press.” The message ends.',
      source: 'Cass Voss',
    },
    'ev-ledger': {
      name: 'The Guest Ledger',
      category: 'document',
      summary: 'Room 214 checked in as “M. Soren”. Cash, six nights, no ID copy.',
      detail:
        'Room 214, guest name M. Soren, paid in cash for six nights. No identification was copied, which violates the hotel’s own policy. The clerk signature is a florid loop: Jonas Feld.',
      source: 'Meridian front desk',
    },
    'ev-camera': {
      name: 'Camera Deletion Log',
      category: 'digital',
      summary: 'Fourth-floor footage erased at 4:10 AM using the manager’s code.',
      detail:
        'The security console records a manual deletion of the fourth-floor camera feed at 4:10 AM. The operator code belongs to the manager’s office. Nine minutes later, the elevator log shows a service key used on the same floor.',
      source: 'Meridian security console',
    },
    'ev-keycard': {
      name: 'Keycard Envelope',
      category: 'document',
      summary: 'A 214 keycard signed out by hand to the manager.',
      detail:
        'A paper envelope for room 214 with a spare keycard inside. Signed out by Jonas Feld at 11:40 PM, hours after “M. Soren” checked in. Jonas kept it in his desk drawer, not the front desk.',
      source: "Jonas Feld's desk",
    },
    'ev-mari': {
      name: "Mari's Statement",
      category: 'testimony',
      summary: 'Lena confronted Jonas about 214. The gray-coated man wore a silver cufflink.',
      detail:
        'Mari saw Lena come behind the bar two nights ago, shaking. The man in the gray coat had gone up to 214 without checking in. Jonas gave him the key himself. When Lena asked about it, Jonas went pale. The man left a heavy silver cufflink on the bar; Jonas pocketed it.',
      source: 'Mari Vega, bartender',
    },
    'ev-jonas': {
      name: "Jonas's Confession",
      category: 'testimony',
      summary: 'He deleted the footage and handed over the key at the request of Viktor Sahl.',
      detail:
        'Jonas admits he deleted the camera log and gave the man in 214 a keycard. The man introduced himself as Viktor Sahl and offered to make Jonas’s gambling debts disappear. Jonas was told it was a divorce, a private matter. He repeats that part like a prayer.',
      source: 'Jonas Feld, manager',
    },
    'ev-fakeid': {
      name: 'The “M. Soren” ID',
      category: 'document',
      summary: 'A driver’s licence in the name of M. Soren, bearing Viktor Sahl’s face.',
      detail:
        'A state licence for Marcus Soren. The photograph is unmistakably Viktor Sahl: same narrow face, same patient eyes. The address on the licence is a mailbox store two blocks from City Hall.',
      source: 'Room 214, nightstand',
    },
    'ev-cufflink': {
      name: 'Silver Cufflink',
      category: 'physical',
      summary: 'Monogrammed V.S., matching the one Mari saw at the bar.',
      detail:
        'A heavy silver cufflink, monogrammed V.S. It matches Mari’s description. Men like Sahl do not lose things. If it was left behind, it was left on purpose, or he left in a hurry.',
      source: 'Room 214, floor by the bed',
    },
    'ev-photo': {
      name: 'Cropped Photograph',
      category: 'physical',
      summary: 'Sahl shaking hands with someone in a Harbor City police coat. The face is cut off.',
      detail:
        'A glossy print: Sahl at the Meridian bar, shaking hands with a figure in a Harbor City Police Department raincoat. The photograph is cropped at the collar, so only the coat, a hand and a cuff are visible. On the cuff, a small gold pin shaped like a badge.',
      source: 'Room 214, under the mattress',
    },
    'ev-burn': {
      name: 'Burned Note',
      category: 'document',
      summary: 'Fire-damaged paper reading “…Halcyon… Achter…”',
      detail:
        'A scrap of paper from the waste basket, burned along three edges. The surviving words are “Halcyon”, “Achter” and a number that looks like a date: the night the city inspector died.',
      source: 'Room 214, waste basket',
    },
    'ev-bracelet': {
      name: "Lena's Bracelet",
      category: 'physical',
      summary: 'Charm bracelet by the service elevator. One charm is a brass door.',
      detail:
        'A thin silver bracelet with three charms: a heart, a key, and a tiny brass door. L.V. is engraved inside the clasp. It was found on the fourth floor by the service elevator, where the keycard log says a service key was used.',
      source: 'Meridian fourth floor',
    },
    'ev-car': {
      name: 'Blood in the Sedan',
      category: 'physical',
      summary: 'A police motor-pool car with dried blood along the trunk seam.',
      detail:
        'A dark sedan with police motor-pool tags and no lights. The trunk latch is loose. Dried blood runs along the seam and into the spare-wheel well. The car was signed out three nights ago under a pool account, not a person.',
      source: 'Pier Four',
    },
    'ev-badge': {
      name: 'Evidence Bag',
      category: 'document',
      summary: 'An HCPD evidence bag signed by S. Wynn, in the sedan’s glovebox.',
      detail:
        'A Harbor City Police evidence bag, empty, with a case number from six weeks ago: the Achter construction death. The signature on the tag is S. Wynn. Sasha.',
      source: 'Sedan glovebox',
    },
    'ev-scarf': {
      name: "Lena's Scarf",
      category: 'physical',
      summary: 'Found inside a shipping container. Still smells of hotel soap.',
      detail:
        'A thin gray scarf, the same one Lena wore in her staff photo. It was caught on a container latch. She was here, and she was in a hurry. The container is registered to Northline Freight.',
      source: 'Container at Pier Four',
    },
    'ev-wiperphoto': {
      name: 'Photograph Under the Wiper',
      category: 'physical',
      summary: 'Sasha Wynn and Viktor Sahl outside the Meridian, timestamped two nights ago.',
      detail:
        'A clear photograph tucked under the sedan’s wiper. Sasha Wynn stands with Viktor Sahl outside the Meridian. The timestamp is two nights ago, the night Lena disappeared. Sasha is holding an envelope. Her face is not surprised.',
      source: 'Pier Four sedan',
    },
  },

  suspects: {
    cass: {
      name: 'Cass Voss',
      role: "Lena's sister · Paramedic",
      age: 31,
      summary: 'The person who reported Lena missing. Tired, furious and carrying guilt she has not named.',
      alibi: 'Was on shift at Harbor General when Lena vanished.',
      notes: [
        { text: 'Lena called her at 3:52 AM. Cass let it ring.' },
        { text: 'She and Lena had not spoken in eight months.', requiresEvidence: ['ev-voicemail'] },
      ],
    },
    jonas: {
      name: 'Jonas Feld',
      role: 'Manager · The Meridian',
      age: 54,
      summary: 'Polished, overworked and visibly relieved when the questions stay in the lobby.',
      alibi: 'Claims he was in his office all night.',
      notes: [
        { text: 'Signed room 214 in by hand as “M. Soren”.', requiresEvidence: ['ev-ledger'] },
        { text: 'Deleted the fourth-floor camera log at 4:10 AM.', requiresEvidence: ['ev-camera'] },
        { text: 'Admits Sahl paid him to keep room 214 quiet.', requiresEvidence: ['ev-jonas'] },
      ],
    },
    mari: {
      name: 'Mari Vega',
      role: 'Bartender · The Meridian',
      age: 29,
      summary: 'Notices everything and wants nothing to do with any of it. Her cooperation has a price, though not necessarily money.',
      alibi: 'Behind the bar until close.',
      notes: [
        { text: 'Saw Lena confront Jonas about room 214.', requiresEvidence: ['ev-mari'] },
        { text: 'Gave you her own name on a napkin, in case she stops answering.' },
      ],
    },
    sahl: {
      name: 'Viktor Sahl',
      role: 'Consultant · Halcyon Development',
      age: 47,
      summary: 'The man who was not who the register said. Polite. Expensive. Everywhere at once.',
      alibi: 'Not yet questioned. His name appears on no guest record.',
      notes: [
        { text: 'Stayed in room 214 under the name M. Soren.', requiresEvidence: ['ev-fakeid'] },
        { text: 'Left a Nativa cigarette at the pier and a V.S. cufflink in the room.', requiresEvidence: ['ev-cigarette', 'ev-cufflink'] },
      ],
    },
    sasha: {
      name: 'Sasha Wynn',
      role: 'Detective · Your partner',
      age: 43,
      summary: 'Fifteen years on the job, a dry sense of humor and a habit of answering questions you did not ask.',
      alibi: 'Says she was at the precinct when Lena disappeared.',
      notes: [
        { text: 'Was photographed with Viktor Sahl two nights ago.', requiresEvidence: ['ev-wiperphoto'] },
        { text: 'Signed an evidence bag from the Achter case found in a bloodied police car.', requiresEvidence: ['ev-badge'] },
      ],
    },
    kutler: {
      name: 'Dana Kutler',
      role: 'Chief of Police',
      age: 52,
      summary: 'Wants the case to be small. Not because she is stupid, but because small cases do not end careers.',
      alibi: 'Not applicable.',
      notes: [
        { text: 'Asked for twenty-four quiet hours before the case goes public.' },
      ],
    },
  },

  objectives: [
    { id: 'obj-pier', title: "Search the pier where Lena's bicycle was found", hint: 'The bike, the phone, and anyone still awake down here.', required: true },
    { id: 'obj-cass', title: 'Hear Cass Voss out', hint: 'Lena called her sister the night she vanished.', required: true },
    { id: 'obj-hotel', title: "Trace Lena's last hours at the Meridian", hint: 'The voicemail named room 214.', required: true },
    { id: 'obj-jonas', title: "Break Jonas Feld's story", hint: 'The manager is hiding something he cannot afford to admit.', required: true },
    { id: 'obj-room', title: 'Search room 214', hint: 'The man called Soren was here. So was someone else.', required: true },
    { id: 'obj-identify', title: 'Identify the man behind M. Soren', hint: 'Match the evidence before the name gets away.', required: true },
    { id: 'obj-docks', title: 'Follow the lead to Pier Four', hint: 'Someone wants you there. That is not the same as helping you.', required: true },
    { id: 'obj-truth', title: 'Face what you found', hint: 'The last witness is closer than you think.', required: true },
  ],

  scenes: [
    /* 1 ------------------------------------------------------------------ */
    {
      type: 'cinematic',
      id: 'sc-open',
      title: 'Kestrel Point',
      locationKey: 'pier',
      shot: {
        from: [0, 4.5, 9],
        to: [0, 1.8, 3],
        lookFrom: [0, 1.4, -3],
        lookTo: [0, 1.2, -5],
        seconds: 16,
      },
      lines: [
        nar('Harbor City does not wash its sins away. It waits for the tide to bring them back.'),
        k('Six months away. New desk, same rain.'),
        nar('The bicycle is still chained to the rail. The front wheel is folded like a broken promise.'),
        say('cass', "That's her bike. That's Lena's bike."),
        k("I know. I'm Detective Kade. I need you to step back, and I need you to tell me everything."),
        say('cass', 'She called me last night. I didn’t pick up.'),
        nar('Rain fills the silence. Somewhere below the pier, the water keeps its own records.'),
        k("Then we start with what she left behind."),
      ],
    },

    /* 2 ------------------------------------------------------------------ */
    {
      type: 'explore',
      id: 'sc-pier-search',
      title: 'Kestrel Point · 4:40 AM',
      locationKey: 'pier',
      briefing: "Lena's bicycle was found chained to the rail. Search the pier before the tide takes what's left.",
      hotspots: [
        {
          id: 'hs-bike',
          label: "Lena's bicycle",
          position: [5.5, 0.9, 2.5],
          kind: 'evidence',
          evidenceId: 'ev-bike',
          lines: [
            k("Chain's been cut. Clean edge. Someone brought bolt cutters, not panic."),
            k('Front wheel is buckled. This bike was thrown, not parked.'),
          ],
        },
        {
          id: 'hs-phone',
          label: 'Something under the rail',
          position: [0, 0.5, 7],
          kind: 'evidence',
          evidenceId: 'ev-phone',
          lines: [
            k("A phone. Screen's cracked, SIM's gone. Whoever dropped it wanted it found without being able to identify itself."),
            k("The case is monogrammed. L.V. It's Lena's."),
          ],
        },
        {
          id: 'hs-nico',
          label: 'Dock worker at the far end',
          position: [-9, 1.6, -3],
          kind: 'person',
          evidenceId: 'ev-dockworker',
          lines: [
            say('nico', 'Long night.'),
            k('It’s about to get longer. A woman’s missing.'),
            say('nico', 'Gray sedan. Idled by the gate near four. No plates I could see. Driver wore a coat like money.'),
            k('Money how?'),
            say('nico', 'The kind that doesn’t hurry.'),
          ],
        },
        {
          id: 'hs-cigarette',
          label: 'Cigarette by the bollard',
          position: [2, 0.25, 4],
          kind: 'evidence',
          evidenceId: 'ev-cigarette',
          lines: [
            k('Nativa. Imported. Smoked down to the filter.'),
            k('Somebody waited here a while. Somebody who doesn’t worry about the price.'),
          ],
        },
        {
          id: 'hs-tide',
          label: 'Tide line under the dock',
          position: [0, 0.25, 7.6],
          kind: 'detail',
          lines: [
            k('Footprints going out. None coming back.'),
            k('Either she left by water, or someone carried her.'),
          ],
        },
      ],
      requireEvidence: ['ev-bike', 'ev-phone'],
      exitLabel: 'Head to the precinct',
      effects: [{ type: 'objective', id: 'obj-pier' }],
    },

    /* 3 ------------------------------------------------------------------ */
    {
      type: 'dialogue',
      id: 'sc-chief',
      title: 'Fourth floor · Homicide',
      background: 'precinct',
      start: 'intro',
      nodes: {
        intro: {
          speaker: 'narrator',
          text: 'Fourth floor. Fluorescent light. The smell of burnt coffee and old decisions.',
          next: 'kutler1',
        },
        kutler1: {
          speaker: 'kutler',
          text: 'Voss girl. Twenty-six. Night auditor at the Meridian. You’ve been back in the city six hours and already found the one case that will make me look bad.',
          effects: [{ type: 'suspect', id: 'kutler' }],
          next: 'kade1',
        },
        kade1: {
          speaker: 'player',
          text: 'She didn’t vanish for your approval, Chief.',
          next: 'sasha1',
        },
        sasha1: {
          speaker: 'sasha',
          text: 'Rowan Kade. I heard you were rehabilitated.',
          effects: [{ type: 'suspect', id: 'sasha' }],
          next: 'kade2',
        },
        kade2: {
          speaker: 'player',
          text: 'I heard you were still here.',
          next: 'sasha2',
        },
        sasha2: {
          speaker: 'sasha',
          text: 'Someone has to keep the lights on.',
          next: 'kutler2',
        },
        kutler2: {
          speaker: 'kutler',
          text: 'Twenty-four hours. Call it a runaway, keep it quiet, and maybe city hall lets us keep working.',
          choices: [
            { text: '“Quiet gets people killed. I work it loud.”', tone: 'hard', next: 'loud' },
            { text: '“Twenty-four hours. Then I take the Meridian apart.”', tone: 'smart', next: 'deal' },
            { text: '“You’ll have your quiet.”', tone: 'soft', next: 'quiet' },
          ],
        },
        loud: {
          speaker: 'kutler',
          text: 'Six hours back and you’re already spending goodwill I don’t have.',
          effects: [{ type: 'flag', flag: 'chief-pressure', value: true }],
          next: 'sasha3',
        },
        deal: {
          speaker: 'kutler',
          text: 'Twenty-four. Then bring me something a judge can hold, not a feeling.',
          effects: [{ type: 'flag', flag: 'chief-deal', value: true }],
          next: 'sasha3',
        },
        quiet: {
          speaker: 'kutler',
          text: 'Good. Try not to make me regret it.',
          effects: [{ type: 'flag', flag: 'chief-quiet', value: true }],
          next: 'sasha3',
        },
        sasha3: {
          speaker: 'sasha',
          text: 'Cass Voss is downstairs. She’s been holding the same paper cup for an hour like it owes her money.',
          next: 'kade3',
        },
        kade3: {
          speaker: 'player',
          text: 'Then I should hear her before she decides we’re the enemy.',
          next: 'end',
        },
        end: {
          speaker: 'narrator',
          text: 'Sasha watches you leave. You feel it the way you feel a door left open.',
          end: true,
        },
      },
    },

    /* 4 ------------------------------------------------------------------ */
    {
      type: 'dialogue',
      id: 'sc-cass',
      title: 'Missing persons · Interview room',
      background: 'precinct',
      start: 'cass1',
      nodes: {
        cass1: {
          speaker: 'cass',
          text: 'They gave me a form. Like she’s a parking ticket.',
          next: 'kade1',
        },
        kade1: {
          speaker: 'player',
          text: 'I’m Detective Kade. I’m not going to give you a form.',
          next: 'cass2',
        },
        cass2: {
          speaker: 'cass',
          text: 'She called me. Three fifty-two in the morning. I was elbow-deep in a man’s chest and I let it ring.',
          next: 'kade2',
        },
        kade2: {
          speaker: 'player',
          text: 'Did she leave a message?',
          next: 'cass3',
        },
        cass3: {
          speaker: 'cass',
          text: 'Play it yourself. I can’t hear it again.',
          effects: [{ type: 'evidence', id: 'ev-voicemail' }, { type: 'suspect', id: 'cass' }],
          next: 'voicemail',
        },
        voicemail: {
          speaker: 'narrator',
          text: 'Lena’s voice, low and fast: “Cass, it’s me. I saw something at the Meridian. Room two-fourteen. There’s a man here who isn’t who the register says. If I don’t call back by six… don’t go to the police. Go to the press.” The message ends.',
          next: 'cass4',
        },
        cass4: {
          speaker: 'cass',
          text: 'Don’t go to the police. She said that. And here you are.',
          choices: [
            { text: '“Why would she call you and not the police?”', tone: 'hard', next: 'wounded' },
            { text: '“That call wasn’t your fault.”', tone: 'soft', next: 'comfort' },
            { text: '“When did you last speak before that?”', tone: 'smart', next: 'history' },
          ],
        },
        wounded: {
          speaker: 'cass',
          text: 'Because I’m her sister. Because I usually answer. Because I didn’t.',
          effects: [{ type: 'flag', flag: 'cass-wounded', value: true }],
          next: 'promise',
        },
        comfort: {
          speaker: 'cass',
          text: 'Don’t do that. Don’t make it kind. Kind is what people do when they have nothing.',
          effects: [{ type: 'flag', flag: 'cass-comfort', value: true }],
          next: 'promise',
        },
        history: {
          speaker: 'cass',
          text: 'Eight months ago. She said I treated her like a child. Maybe I did. Maybe she was right.',
          effects: [{ type: 'flag', flag: 'cass-history', value: true }],
          next: 'promise',
        },
        promise: {
          speaker: 'cass',
          text: 'Find her. I don’t care what you have to break.',
          choices: [
            { text: '“I will find her.”', tone: 'soft', next: 'promiseYes' },
            { text: '“I can’t promise that. I can promise I’ll tell you the truth.”', tone: 'smart', next: 'promiseHonest' },
          ],
        },
        promiseYes: {
          speaker: 'cass',
          text: 'Don’t say that unless it’s true.',
          effects: [
            { type: 'decision', id: 'cass-promise', value: 'promised' },
            { type: 'flag', flag: 'cass-promise', value: true },
          ],
          next: 'endIntro',
        },
        promiseHonest: {
          speaker: 'cass',
          text: '…That’s the first honest thing anyone’s said to me tonight.',
          effects: [
            { type: 'decision', id: 'cass-promise', value: 'honest' },
            { type: 'flag', flag: 'cass-honest', value: true },
          ],
          next: 'endIntro',
        },
        endIntro: {
          speaker: 'narrator',
          text: 'She leaves with her coat pulled tight around her. The paper cup is still on the table, untouched.',
          effects: [{ type: 'objective', id: 'obj-cass' }],
          end: true,
        },
      },
    },

    /* 5 ------------------------------------------------------------------ */
    {
      type: 'cinematic',
      id: 'sc-hotel-arrive',
      locationKey: 'hotel-lobby',
      title: 'The Meridian',
      shot: {
        from: [8, 3.6, 7],
        to: [2, 1.75, 4],
        lookFrom: [0, 1.6, -4],
        lookTo: [0, 1.45, -6],
        seconds: 12,
      },
      lines: [
        nar('The Meridian has stood on Kestrel Street for ninety years. It has outlived three police chiefs and every promise they made.'),
        k('Night auditor vanishes. Manager’s car is still in the lot. Let’s ask him why he isn’t worried.'),
        nar('The lobby is warm. That’s the first thing that feels wrong.'),
      ],
    },

    /* 6 ------------------------------------------------------------------ */
    {
      type: 'explore',
      id: 'sc-hotel-lobby',
      title: 'The Meridian · Lobby',
      locationKey: 'hotel-lobby',
      briefing: 'Lena worked the night desk. Somewhere in this room is the reason she ran.',
      hotspots: [
        {
          id: 'hs-ledger',
          label: 'Guest ledger',
          position: [-1.8, 1.4, -5.4],
          kind: 'evidence',
          evidenceId: 'ev-ledger',
          lines: [
            k('Room two-fourteen. “M. Soren.” Cash. No ID copy.'),
            k('The clerk signature is a loop I’ve seen on a mortgage application. Jonas Feld signed this in himself.'),
          ],
        },
        {
          id: 'hs-camera',
          label: 'Security console',
          position: [2.5, 1.4, -5.4],
          kind: 'evidence',
          evidenceId: 'ev-camera',
          lines: [
            k('Fourth-floor feed deleted at four-ten AM. The console logs the operator code.'),
            k('It belongs to the manager’s office. Nobody wipes a hallway unless there was something in it.'),
          ],
        },
        {
          id: 'hs-mari',
          label: 'Bartender watching you',
          position: [5.5, 1.3, 2.5],
          kind: 'person',
          lines: [
            say('mari', 'If you’re going to stand there, order something. The manager hates loitering.'),
            k('I’m not loitering. I’m working.'),
            say('mari', 'Then work somewhere else. I need this job.'),
            k('A woman who worked here is missing. If you know something, I can make sure your name stays out of it.'),
            say('mari', 'Can you make sure my rent stays paid?'),
            k('No. But I can make sure the next woman who disappears isn’t you.'),
            say('mari', '…The bar. Midnight. I’ll tell you what I saw.'),
          ],
          effects: [{ type: 'flag', flag: 'mari-willing', value: true }, { type: 'suspect', id: 'mari' }],
        },
        {
          id: 'hs-elevator',
          label: 'Service elevator panel',
          position: [-4.5, 1.4, -7.4],
          kind: 'detail',
          lines: [
            k('Service elevator needs a key. The panel’s been forced, then closed again.'),
            k('Someone left in a hurry and tried to make it look like they didn’t.'),
          ],
        },
        {
          id: 'hs-window',
          label: 'Rain on the glass',
          position: [8.7, 2.8, 0],
          kind: 'detail',
          lines: [
            k('Across the street, a construction fence. Halcyon Development.'),
            k('Inspector Achter died on one of their sites six weeks ago. “Fall from height.” People keep falling around that company.'),
          ],
        },
      ],
      requireEvidence: ['ev-ledger', 'ev-camera'],
      exitLabel: 'Talk to Mari at the bar',
      effects: [{ type: 'objective', id: 'obj-hotel' }],
    },

    /* 7 ------------------------------------------------------------------ */
    {
      type: 'dialogue',
      id: 'sc-mari',
      title: 'The bar · The Meridian',
      background: 'hotel-lobby',
      start: 'mari1',
      nodes: {
        mari1: {
          speaker: 'mari',
          text: 'You’re still here.',
          next: 'kade1',
        },
        kade1: {
          speaker: 'player',
          text: 'You said midnight. It’s midnight somewhere.',
          next: 'mari2',
        },
        mari2: {
          speaker: 'mari',
          text: 'Lena was good at her job. Quiet. The kind of quiet that notices things. Two nights ago she came behind the bar shaking.',
          next: 'kade2',
        },
        kade2: {
          speaker: 'player',
          text: 'What did she see?',
          next: 'mari3',
        },
        mari3: {
          speaker: 'mari',
          text: 'A man in a gray coat. Went up to two-fourteen without checking in. Jonas gave him the key himself. She asked Jonas about it and he went white as the marble.',
          next: 'kade3',
        },
        kade3: {
          speaker: 'player',
          text: 'Did you see the man?',
          next: 'mari4',
        },
        mari4: {
          speaker: 'mari',
          text: 'Silver cufflink. Big as a coin. He left it on the bar while he paid. Jonas pocketed it before I could say anything.',
          next: 'choice',
        },
        choice: {
          speaker: 'mari',
          text: 'So. Do I get to keep my job, Detective?',
          choices: [
            { text: '“Keep your job. Stay quiet until I say otherwise.”', tone: 'neutral', next: 'deal' },
            { text: '“If you hold anything back, I’ll make your night much longer.”', tone: 'hard', next: 'threat' },
            { text: '“You’ve already risked enough. I’ll keep your name out of the report.”', tone: 'soft', next: 'protect' },
          ],
        },
        deal: {
          speaker: 'mari',
          text: 'Quiet. My specialty.',
          effects: [
            { type: 'flag', flag: 'mari-deal', value: true },
            { type: 'decision', id: 'mari', value: 'deal' },
          ],
          next: 'wrap',
        },
        threat: {
          speaker: 'mari',
          text: 'And there it is. The badge always turns into a threat eventually.',
          effects: [
            { type: 'flag', flag: 'mari-hostile', value: true },
            { type: 'decision', id: 'mari', value: 'threatened' },
          ],
          next: 'wrap',
        },
        protect: {
          speaker: 'mari',
          text: 'Don’t make promises you’ll have to break.',
          effects: [
            { type: 'flag', flag: 'mari-protected', value: true },
            { type: 'decision', id: 'mari', value: 'protected' },
          ],
          next: 'wrap',
        },
        wrap: {
          speaker: 'narrator',
          text: 'She gives you a napkin with a name written on it. Not the man’s. Hers. “In case I stop answering my phone.”',
          effects: [{ type: 'evidence', id: 'ev-mari' }],
          end: true,
        },
      },
    },

    /* 8 ------------------------------------------------------------------ */
    {
      type: 'dialogue',
      id: 'sc-jonas',
      title: "The manager's office",
      background: 'hotel-office',
      start: 'jonas1',
      credibility: {
        start: 3,
        failAt: 0,
        failReason:
          'Jonas’s lawyer arrives, the Meridian closes ranks, and the keycard log becomes “a clerical error.” The trail goes cold, and Lena doesn’t have another night to spare.',
      },
      nodes: {
        jonas1: {
          speaker: 'jonas',
          text: 'Detective. I’ve already told the uniform everything. A guest left without paying. It happens.',
          effects: [{ type: 'suspect', id: 'jonas' }],
          next: 'kade1',
        },
        kade1: {
          speaker: 'player',
          text: 'A guest. Or the man you put in two-fourteen?',
          next: 'jonas2',
        },
        jonas2: {
          speaker: 'jonas',
          text: 'I don’t know what you mean.',
          next: 'askCamera',
        },
        askCamera: {
          speaker: 'player',
          text: 'Your console deleted the fourth-floor feed at four-ten this morning. Try again.',
          choices: [
            {
              text: 'Show him the camera log.',
              tone: 'smart',
              requiresEvidence: ['ev-camera'],
              correctEvidence: ['ev-camera'],
              evidencePrompt: 'Which evidence proves he deleted the footage?',
              next: 'afterCamera',
              onWrong: 'wrong1',
            },
            {
              text: '“You’re sweating, Jonas.”',
              tone: 'hard',
              next: 'jitter',
            },
          ],
        },
        jitter: {
          speaker: 'jonas',
          text: 'It’s the heating.',
          next: 'askCamera',
        },
        wrong1: {
          speaker: 'jonas',
          text: 'That doesn’t prove anything. You’re fishing.',
          next: 'askCamera',
        },
        afterCamera: {
          speaker: 'jonas',
          text: 'Fine. I deleted it. A man asked me to. He paid me. That’s not a crime, that’s a favor with a tip.',
          effects: [{ type: 'flag', flag: 'jonas-admitted-camera', value: true }],
          next: 'kade2',
        },
        kade2: {
          speaker: 'player',
          text: 'Who checked into two-fourteen?',
          next: 'jonas3',
        },
        jonas3: {
          speaker: 'jonas',
          text: 'M. Soren. Cash. I never saw the ID.',
          next: 'askLedger',
        },
        askLedger: {
          speaker: 'player',
          text: 'You signed the ledger yourself. No ID. Six nights. Now tell me who he was.',
          choices: [
            {
              text: 'Show him the ledger.',
              tone: 'smart',
              requiresEvidence: ['ev-ledger'],
              correctEvidence: ['ev-ledger'],
              evidencePrompt: 'Which evidence proves he broke his own procedure?',
              next: 'afterLedger',
              onWrong: 'wrong2',
            },
            {
              text: '“Tell him the truth: you’ll arrest him for obstruction.”',
              tone: 'hard',
              next: 'pressure',
            },
          ],
        },
        pressure: {
          speaker: 'jonas',
          text: 'You’ll arrest me for what? Bad handwriting?',
          next: 'askLedger',
        },
        wrong2: {
          speaker: 'jonas',
          text: 'A ledger proves I wrote a name. It doesn’t prove I knew the man.',
          next: 'askLedger',
        },
        afterLedger: {
          speaker: 'jonas',
          text: 'He said it was a divorce. A wife, a private thing. He wanted no record. I gave him the room. That’s all.',
          effects: [{ type: 'evidence', id: 'ev-keycard' }],
          next: 'kade3',
        },
        kade3: {
          speaker: 'player',
          text: 'You gave him a key. Who signed for it?',
          next: 'askKey',
        },
        askKey: {
          speaker: 'player',
          text: 'This envelope has your signature. And a spare key to the room.',
          choices: [
            {
              text: 'Put the keycard envelope on the table.',
              tone: 'smart',
              requiresEvidence: ['ev-keycard'],
              correctEvidence: ['ev-keycard'],
              evidencePrompt: 'Which evidence ties him to the room?',
              next: 'afterKey',
              onWrong: 'wrong3',
            },
            {
              text: '“Your debts are not my problem. Your lies are.”',
              tone: 'hard',
              next: 'pressure2',
            },
          ],
        },
        pressure2: {
          speaker: 'jonas',
          text: 'Everyone has debts. You think that makes me a criminal?',
          next: 'askKey',
        },
        wrong3: {
          speaker: 'jonas',
          text: 'A keycard is a piece of cardboard.',
          next: 'askKey',
        },
        afterKey: {
          speaker: 'jonas',
          text: 'Sahl. He said his name was Sahl. He said if I kept his room quiet, my debts would be quiet too.',
          effects: [
            { type: 'evidence', id: 'ev-jonas' },
            { type: 'objective', id: 'obj-jonas' },
            { type: 'flag', flag: 'interrogation-broken', value: true },
            { type: 'achievement', id: 'hard-press' },
          ],
          next: 'choiceArrest',
        },
        choiceArrest: {
          speaker: 'player',
          text: 'My partner is waiting outside. Say the next part carefully.',
          choices: [
            { text: 'Arrest him now.', tone: 'hard', next: 'arrest' },
            { text: 'Keep him working for you.', tone: 'smart', next: 'cooperate' },
          ],
        },
        arrest: {
          speaker: 'jonas',
          text: 'You’re making a mistake.',
          effects: [
            { type: 'decision', id: 'jonas', value: 'arrested' },
            { type: 'flag', flag: 'jonas-arrested', value: true },
          ],
          next: 'endNode',
        },
        cooperate: {
          speaker: 'jonas',
          text: 'You want me to keep my mouth open.',
          effects: [
            { type: 'decision', id: 'jonas', value: 'cooperating' },
            { type: 'flag', flag: 'jonas-cooperating', value: true },
          ],
          next: 'endNode',
        },
        endNode: {
          speaker: 'narrator',
          text: 'Outside the office, the hotel’s heating clicks on. Somewhere above you, a door closes.',
          end: true,
        },
      },
    },

    /* 9 ------------------------------------------------------------------ */
    {
      type: 'explore',
      id: 'sc-room-214',
      title: 'Room 214',
      locationKey: 'hotel-room',
      briefing: 'The room M. Soren paid cash for. Search everything. The hotel will want it back.',
      hotspots: [
        {
          id: 'hs-mattress',
          label: 'Under the mattress',
          position: [-1.5, 0.95, -1],
          kind: 'evidence',
          evidenceId: 'ev-photo',
          lines: [
            k('An envelope. Inside, a photograph.'),
            k('Sahl at the hotel bar, shaking hands with someone in a Harbor City police coat. The face is cropped out.'),
            k('Whoever took this wanted the badge, not the man.'),
          ],
        },
        {
          id: 'hs-wallet',
          label: 'Nightstand drawer',
          position: [1.4, 0.75, -3.2],
          kind: 'evidence',
          evidenceId: 'ev-fakeid',
          lines: [
            k('A wallet. M. Soren’s licence.'),
            k('The face is Viktor Sahl’s. The name is a coat he puts on when he wants to be someone else.'),
          ],
        },
        {
          id: 'hs-cufflink',
          label: 'Floor by the bed',
          position: [0, 0.25, -2],
          kind: 'evidence',
          evidenceId: 'ev-cufflink',
          lines: [
            k('Silver. Monogram V.S. It matches the one Mari saw on the bar.'),
            k('Men like this don’t lose things. They leave them. Or they leave in a hurry.'),
          ],
        },
        {
          id: 'hs-bin',
          label: 'Waste basket',
          position: [3.4, 0.45, -3.2],
          kind: 'evidence',
          evidenceId: 'ev-burn',
          lines: [
            k('Burned paper. A fragment survived: “…Halcyon… Achter…”'),
            k('The inspector who fell. This room is a filing cabinet with a bed in it.'),
          ],
        },
        {
          id: 'hs-window',
          label: 'Window',
          position: [2.9, 2, 4.2],
          kind: 'detail',
          lines: [
            k('From here you can see the alley behind the hotel.'),
            k('Achter died six blocks from here. This room was a front-row seat.'),
          ],
        },
      ],
      requireEvidence: ['ev-photo', 'ev-fakeid', 'ev-cufflink'],
      exitLabel: 'Put the pieces together',
      effects: [{ type: 'objective', id: 'obj-room' }],
    },

    /* 10 ----------------------------------------------------------------- */
    {
      type: 'deduction',
      id: 'sc-deduction',
      title: 'The Man Behind M. Soren',
      prompt: 'The register says M. Soren. The cufflink says V.S. Who was paying for room 214?',
      requiredEvidence: ['ev-fakeid', 'ev-cufflink'],
      options: [
        { id: 'opt-jonas', label: 'Jonas Feld', detail: 'The manager who signed the ledger.' },
        { id: 'opt-mari', label: 'Mari Vega', detail: 'The bartender who noticed too much.' },
        { id: 'opt-sahl', label: 'Viktor Sahl', detail: 'The man in the gray coat.' },
        { id: 'opt-cole', label: 'Councilman Warren Cole', detail: 'The city’s favorite smile.' },
        { id: 'opt-sasha', label: 'Sasha Wynn', detail: 'Your partner.' },
      ],
      correct: ['opt-sahl'],
      attempts: 2,
      attemptFeedback: 'The evidence does not point there. Look at the ID and the initials.',
      explanation:
        'Sahl’s face is under Soren’s name, and the cufflink carries his initials. He was in the Meridian the night Inspector Achter died, and Lena Voss saw him. The man in the gray coat is not a guest. He is the reason the room was paid for in cash.',
      successLines: [
        k('Viktor Sahl. Not a guest. A tenant.'),
        nar('The name lands like a key in a lock you did not want to open.'),
      ],
      effects: [
        { type: 'suspect', id: 'sahl' },
        { type: 'objective', id: 'obj-identify' },
        { type: 'flag', flag: 'identified-sahl', value: true },
      ],
    },

    /* 11 ----------------------------------------------------------------- */
    {
      type: 'cinematic',
      id: 'sc-corridor',
      title: 'Fourth floor',
      locationKey: 'corridor',
      shot: {
        from: [0, 1.8, 7],
        to: [0, 1.55, -1],
        lookFrom: [0, 1.5, -2],
        lookTo: [0, 1.4, -8],
        seconds: 13,
      },
      lines: [
        nar('The fourth floor is quiet in the way a held breath is quiet.'),
        k('Sasha. The Soren alias. Run it against Halcyon Development.'),
        say('sasha', 'I ran it before you asked. Shell company, three layers, same address as a campaign office. You’re in deep water, Rowan.'),
        k('I’m not swimming. I’m standing in a hallway.'),
        nar('A charm bracelet catches the light by the service elevator. L.V. One charm is a tiny brass door.'),
        k('She counted doors. She knew which one opened the wrong way.'),
      ],
      effects: [{ type: 'evidence', id: 'ev-bracelet' }],
    },

    /* 12 ----------------------------------------------------------------- */
    {
      type: 'dialogue',
      id: 'sc-sasha',
      title: 'By the service elevator',
      background: 'corridor',
      start: 'sasha1',
      nodes: {
        sasha1: {
          speaker: 'sasha',
          text: 'There you are. I put the address in the system. It’s a mail drop with a nice lobby.',
          next: 'kade1',
        },
        kade1: {
          speaker: 'player',
          text: 'Lena’s bracelet was by the service elevator. Someone took her out through the back.',
          next: 'sasha2',
        },
        sasha2: {
          speaker: 'sasha',
          text: 'Or she walked out and dropped it. Missing people do that, Rowan. They run.',
          next: 'kade2',
        },
        kade2: {
          speaker: 'player',
          text: 'She left a voicemail saying “don’t go to the police.” She wasn’t running from a man. She was running from a badge.',
          next: 'sasha3',
        },
        sasha3: {
          speaker: 'sasha',
          text: 'Careful. That’s the kind of sentence that ends careers.',
          next: 'choice',
        },
        choice: {
          speaker: 'sasha',
          text: 'So. What did you find in that room?',
          choices: [
            { text: 'Tell her everything.', tone: 'soft', next: 'share' },
            { text: 'Tell her about the room, not the photograph.', tone: 'smart', next: 'keep' },
          ],
        },
        share: {
          speaker: 'player',
          text: 'Sahl was in two-fourteen. Fake ID, cufflink, a photo of him with someone wearing our coat.',
          next: 'sasha4shared',
        },
        keep: {
          speaker: 'player',
          text: 'Enough to know Sahl was there. I’m still checking the rest.',
          next: 'sasha4kept',
        },
        sasha4shared: {
          speaker: 'sasha',
          text: 'A photo. With our coat. Send it to me. I’ll run it without your name on it.',
          effects: [
            { type: 'decision', id: 'sasha-lead', value: 'shared' },
            { type: 'flag', flag: 'sasha-trusted', value: true },
          ],
          next: 'text',
        },
        sasha4kept: {
          speaker: 'sasha',
          text: 'You’re lying. You’re good at it. That’s what worries me.',
          effects: [
            { type: 'decision', id: 'sasha-lead', value: 'kept' },
            { type: 'flag', flag: 'sasha-suspicious', value: true },
          ],
          next: 'text',
        },
        text: {
          speaker: 'narrator',
          text: 'Your phone buzzes. Unknown number: “Pier 4. Container row. If you want the girl, come alone.”',
          next: 'choice2',
        },
        choice2: {
          speaker: 'narrator',
          text: 'Sasha is watching you.',
          choices: [
            { text: 'Tell her about the message.', tone: 'soft', next: 'tell' },
            { text: 'Leave without a word.', tone: 'hard', next: 'leave' },
          ],
        },
        tell: {
          speaker: 'player',
          text: 'Someone just sent me an address.',
          effects: [
            { type: 'decision', id: 'sasha-message', value: 'told' },
            { type: 'flag', flag: 'sasha-told', value: true },
          ],
          next: 'sasha5',
        },
        leave: {
          speaker: 'narrator',
          text: 'You look at her badge, then at the door. You choose the door.',
          effects: [
            { type: 'decision', id: 'sasha-message', value: 'left' },
            { type: 'flag', flag: 'sasha-left', value: true },
          ],
          next: 'end',
        },
        sasha5: {
          speaker: 'sasha',
          text: 'Then we go together.',
          next: 'end2',
        },
        end2: {
          speaker: 'player',
          text: 'No. If this is a trap, one of us should be outside it.',
          next: 'end',
        },
        end: {
          speaker: 'narrator',
          text: 'The service elevator closes behind you. The city keeps its receipts.',
          end: true,
        },
      },
    },

    /* 13 ----------------------------------------------------------------- */
    {
      type: 'cinematic',
      id: 'sc-docks-open',
      title: 'Pier Four',
      locationKey: 'docks',
      shot: {
        from: [0, 6, 12],
        to: [0, 2, 5],
        lookFrom: [0, 2, -6],
        lookTo: [0, 1.3, -9],
        seconds: 14,
      },
      lines: [
        nar('Pier Four smells of diesel, salt and something older.'),
        k('Container row. Forty boxes. One of them is breathing.'),
        nar('Rain hammers the metal. Between two containers, a car sits with its lights off.'),
        k('Police motor pool tags. Someone signed this out and hoped the ocean would take it.'),
      ],
    },

    /* 14 ----------------------------------------------------------------- */
    {
      type: 'explore',
      id: 'sc-docks-search',
      title: 'Kestrel Point · Pier Four',
      locationKey: 'docks',
      briefing: 'The anonymous message led here. Whatever is in this yard was meant to be found, or meant to be buried.',
      hotspots: [
        {
          id: 'hs-car',
          label: 'Sedan with no lights',
          position: [8, 1, 2],
          kind: 'evidence',
          evidenceId: 'ev-car',
          lines: [
            k('Trunk latch is loose. Blood inside, dried along the seam.'),
            k('This car carried someone. Motor pool, signed out three nights ago.'),
          ],
        },
        {
          id: 'hs-badge',
          label: 'Glovebox',
          position: [8.6, 0.8, 2.6],
          kind: 'evidence',
          evidenceId: 'ev-badge',
          lines: [
            k('An evidence bag. HCPD. The signature on the tag is a name I know.'),
            k('S. Wynn.'),
            k('Sasha.'),
          ],
        },
        {
          id: 'hs-scarf',
          label: 'Container door ajar',
          position: [-6, 1.4, -4],
          kind: 'evidence',
          evidenceId: 'ev-scarf',
          lines: [
            k('Lena’s scarf. Still smells of the hotel soap.'),
            k('She was here. The container is registered to Northline Freight.'),
          ],
        },
        {
          id: 'hs-wiper',
          label: 'Something under the wiper',
          position: [6, 1, 4],
          kind: 'evidence',
          evidenceId: 'ev-wiperphoto',
          lines: [
            k('A photograph. Sasha and Sahl outside the Meridian. Two nights ago, according to the stamp.'),
            k('She told me she’d never met him.'),
          ],
        },
        {
          id: 'hs-cig',
          label: 'Ashtray by the container',
          position: [-2, 0.3, 0],
          kind: 'detail',
          lines: [
            k('Nativa. Same brand as the pier.'),
            k('The man in the gray coat is not being careful. Or he wants me to follow.'),
          ],
        },
      ],
      requireEvidence: ['ev-car', 'ev-scarf', 'ev-wiperphoto'],
      exitLabel: 'Face it',
      effects: [{ type: 'objective', id: 'obj-docks' }],
    },

    /* 15 ----------------------------------------------------------------- */
    {
      type: 'dialogue',
      id: 'sc-finale',
      title: 'Pier Four · The fog',
      background: 'docks',
      start: 'fin1',
      nodes: {
        fin1: {
          speaker: 'narrator',
          text: 'The fog parts. A man in a gray coat stands under the crane light, hands folded.',
          next: 'sahl1',
        },
        sahl1: {
          speaker: 'sahl',
          text: 'Detective Kade. You took your time. I was beginning to think you weren’t curious.',
          effects: [{ type: 'suspect', id: 'sahl' }],
          next: 'kade1',
        },
        kade1: {
          speaker: 'player',
          text: 'Lena Voss. Where is she?',
          next: 'sahl2',
        },
        sahl2: {
          speaker: 'sahl',
          text: 'Somewhere she can still decide to be quiet. That is the part you should be worried about.',
          next: 'kade2',
        },
        kade2: {
          speaker: 'player',
          text: 'You left a trail. Cufflink, cigarette, a fake name. You wanted me here.',
          next: 'sahl3',
        },
        sahl3: {
          speaker: 'sahl',
          text: 'I wanted to see what kind of detective they’d send. The answer is: the kind who has already made enemies of the people who sign his paychecks.',
          next: 'sasha1',
        },
        sasha1: {
          speaker: 'sasha',
          text: 'That’s enough, Viktor.',
          next: 'kade3',
        },
        kade3: {
          speaker: 'player',
          text: 'Sasha.',
          next: 'sasha2',
        },
        sasha2: {
          speaker: 'sasha',
          text: 'Put the photograph down, Rowan.',
          next: 'kade4',
        },
        kade4: {
          speaker: 'player',
          text: 'You said you never met him.',
          next: 'sasha3',
        },
        sasha3: {
          speaker: 'sasha',
          text: 'I said what I had to say to keep you alive. You don’t know what you’re holding.',
          next: 'sahl4',
        },
        sahl4: {
          speaker: 'sahl',
          text: 'He doesn’t. But he will. Give him the rest of the night. He’s earned it.',
          effects: [{ type: 'flag', flag: 'ep1-sahl-escaped', value: true }],
          next: 'choice',
        },
        choice: {
          speaker: 'narrator',
          text: 'Sasha’s hand is on her radio. The photograph is in yours.',
          choices: [
            { text: 'Hand her the photograph.', tone: 'soft', next: 'hand' },
            { text: 'Keep it and walk away.', tone: 'hard', next: 'keep' },
            { text: '“Did you take Lena?”', tone: 'smart', next: 'ask' },
          ],
        },
        hand: {
          speaker: 'player',
          text: 'Then tell me what I’m holding.',
          effects: [
            { type: 'decision', id: 'ep1-sasha', value: 'confronted' },
            { type: 'flag', flag: 'ep1-photo-shared', value: true },
          ],
          next: 'sasha4a',
        },
        sasha4a: {
          speaker: 'sasha',
          text: 'Not here. Not with his cameras. Get in the car.',
          next: 'end',
        },
        keep: {
          speaker: 'narrator',
          text: 'You fold the photograph back into your coat. She watches you do it.',
          effects: [
            { type: 'decision', id: 'ep1-sasha', value: 'withheld' },
            { type: 'flag', flag: 'ep1-photo-kept', value: true },
          ],
          next: 'sasha4b',
        },
        sasha4b: {
          speaker: 'sasha',
          text: 'You’re going to make me choose.',
          next: 'end',
        },
        ask: {
          speaker: 'player',
          text: 'Did you take Lena?',
          effects: [
            { type: 'decision', id: 'ep1-sasha', value: 'accused' },
            { type: 'flag', flag: 'ep1-accused', value: true },
          ],
          next: 'sasha4c',
        },
        sasha4c: {
          speaker: 'sasha',
          text: 'No. But you’re not going to believe me tonight.',
          next: 'end',
        },
        end: {
          speaker: 'narrator',
          text: 'Somewhere beyond the containers, a ferry horn sounds. The last witness isn’t Lena Voss. It’s you.',
          effects: [
            { type: 'objective', id: 'obj-truth' },
            { type: 'achievement', id: 'no-turning-back' },
          ],
          end: true,
        },
      },
    },
  ],

  passRequires: {
    objectives: ['obj-pier', 'obj-cass', 'obj-hotel', 'obj-jonas', 'obj-room', 'obj-identify', 'obj-docks', 'obj-truth'],
  },
}
