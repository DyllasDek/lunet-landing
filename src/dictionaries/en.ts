/** One thing in an open cloak: big words, small words and either a description of the picture or a list of short lines. */
export type Thing = { big: string; small: string; alt?: string; list?: string[] };

export type Dictionary = {
  meta: { title: string; description: string; ogLocale: string };
  /** Every word the visitor sees; the drawing takes them from the page, there is no second copy. */
  words: {
    mark: string;
    first: { line: string; login: string };
    /** Five cloaks: ring, leaf, wave, flame, star. In each one or more things, one after another. */
    acts: Thing[][];
    /** Words drawn inside the fight and the vote, as the product says them. */
    scene: { hero: string; foe: string; blade: string; hit: string; d: string; options: string[]; mine: string; decided: string };
    end: { big: string; button: string; small: string; login: string };
    /** The sign that there is more: words on the first screen, for a mouse and for a finger, and the name of the round arrow later. */
    more: { scroll: string; tap: string; next: string };
    /** Link to the other language, written in that language. */
    language: string;
  };
};

const en: Dictionary = {
  meta: {
    title: "Lunet — tabletop role-playing games in your browser",
    description:
      "Build a hero step by step, open the link from your game master and play with friends in the browser, on a computer or a phone. Closed beta.",
    ogLocale: "en_US",
  },
  words: {
    mark: "The Lunet mark: five people in cloaks around the moon, seen from above",
    first: { line: "Tabletop role-playing games in your browser", login: "Log in" },
    acts: [
      [
        {
          big: "Build a hero and the sheet does the math",
          small: "Race, class and skills come one step at a time, with hints. Tap any number on the sheet to see what it is made of.",
          alt: "A hero sheet on a phone. Next to it, one of the numbers is opened to show what it is made of.",
        },
      ],
      [
        {
          big: "Invent a sword and take it into the fight",
          small: "It needs a picture, its damage and a few words from you. Spells work the same way, and there is no code to write.",
          alt: "The card of a sword invented by a player: picture, name, description and damage.",
        },
      ],
      [
        {
          big: "Pictures and music reach everyone at once",
          small: "One person runs the game: the game master. They send you a link and you are at the table, on a computer or a phone.",
          alt: "The game table on a computer and on a phone, both showing the same picture.",
        },
        {
          big: "A letter can be for your eyes only",
          small: "Nobody else will see it. Tell them or keep quiet, that is up to you.",
          alt: "The computer shows everyone the same picture, the phone shows a letter marked “only you”.",
        },
        {
          big: "Heroes keep talking between games",
          small: "Write as your hero or as yourself. The story and the small talk never get mixed up.",
          alt: "A chat of two heroes: lines in their own voices and one line out of character.",
        },
      ],
      [
        {
          big: "In a fight you can see who hit whom",
          small: "Dice roll right on the table and damage is taken off for you. You choose who to hit, and with what.",
          alt: "A fight at the table: the hero has hit a mercenary, whose health has dropped.",
        },
        {
          big: "The party votes on where to go next",
          small: "The game master asks, everyone gets cards to choose from. If the votes are tied, a die decides.",
          alt: "The question “Where do we go?” and three cards with places. Portraits of those who voted sit on them, the die has decided.",
        },
      ],
      [
        {
          big: "The game master keeps the whole world in one atlas",
          small: "Places, people, maps with pins and notes. Texts from Obsidian, Google Docs and Word paste in as they are.",
          alt: "The atlas: a wall of records with pictures, one of them opens into a map with pins.",
        },
        {
          big: "The evening is laid out in scenes",
          small: "Each has its own picture, music and the people you meet there. Arrows hint at where the story may turn.",
          alt: "The plan of an evening: scenes with pictures, connected by arrows.",
        },
        {
          big: "Before the game they see it through a player's eyes",
          small: "Exactly what each player will see and hear. Two players' screens can stand side by side.",
          alt: "The screens of two players side by side: one has the common picture, the other a letter just for her.",
        },
        {
          big: "The tavern burned down, and the atlas shows it burnt",
          small: "States are prepared in advance: a stranger turns out to be a baron, a hero gets a scar. Reveal them to everyone or to one player, and the old one is kept under “Before”.",
          alt: "Three records of the atlas before and after: the tavern has burned down, the Stranger is a baron, the heroine has a scar. Below, the path of the record and “Who knows what”.",
        },
        {
          big: "And any scene starts with one press",
          small: "The players went the wrong way, so another scene opens: a new picture and new music for everyone.",
          alt: "The scene with the temple ruins comes on in the plan and takes the whole table.",
        },
        {
          big: "Also for the game master",
          small: "Anyone in your group can run a game.",
          list: [
            "Secret votes",
            "Blind rolls",
            "Damage to several at once",
            "Letters and finds",
            "House rules",
            "A calendar for your world",
            "A chronicle of past games",
            "A timer for decisions",
          ],
        },
      ],
    ],
    scene: {
      hero: "Bruna",
      foe: "Mercenary",
      blade: "Blade of the Pillar",
      hit: "hit",
      d: "d",
      options: ["to the temple ruins", "back to the tavern", "ask Mira about it"],
      mine: "your vote",
      decided: "the die decided",
    },
    end: {
      big: "There is a seat here for you",
      button: "Get an invite",
      small: "The beta is closed for now. Invites are given out in our Telegram channel, in Russian.",
      login: "I have an invite",
    },
    more: { scroll: "Scroll to open", tap: "Tap to open", next: "Next" },
    language: "Русский",
  },
};

export default en;
