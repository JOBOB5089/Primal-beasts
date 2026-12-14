/**
 * Gameplay rules. `printed` is copied verbatim from the back of the physical pack (pack-back.jpg) and must not be
 * edited. `text` is the founder's wording from the project brief. Founder clarifications are kept separately and
 * labelled as such — they never overwrite printed text.
 */
export interface QuickStartStep {
  step: number;
  printed: string;
  text: string;
}
export interface Rule {
  number: number;
  printed: string;
  text: string;
  topics: string[];
  /** "pack" = printed on the back of the pouch. "founder" = added by the founder later; `printed` then holds the founder's own words. */
  source?: "pack" | "founder";
  addedOn?: string;
}

export const QUICK_START: QuickStartStep[] = [
  { step: 1, printed: "Both players get a deck of 60(including energies)", text: "Both players get a deck of 60 cards, including energies.", },
  { step: 2, printed: "Coin flip: youngest chooses heads/tails : victor decides first hand or first turn", text: "Flip a coin. The youngest player chooses heads or tails. The winner decides who gets the first hand or first turn." },
  {
    step: 3,
    printed:
      "Player with first hand picks 7 cards from his/her deck then arranges cards in the following manner: [Deck] [Energies] [Active player] [Active player] [Active player] [Benched player] [Discard pile] — not all player spots need to be filled just 1 active player is mandatory",
    text: "The first player picks 7 cards from their deck and arranges them: deck, energies, up to three active players, one benched player and the discard pile. Not every spot needs to be filled — only 1 active player is mandatory.",
  },
  {
    step: 4,
    printed:
      "Other player repeats step 3 but this turn they can attach an energy to one of the players,they can also use abilities.if the enough energy to attack is attached they may attack.",
    text: "The other player repeats step 3, but this turn they can attach an energy to one of their players and use abilities. If enough energy to attack is attached, they may attack.",
  },
  { step: 5, printed: "players take turns repeating step 4 until one player manages to KO 5 of the other teams dino/dragon.", text: "Players take turns repeating step 4 until one player knocks out 5 of the other team's dinosaurs/dragons." },
];

export const RULES: Rule[] = [
  { number: 1, printed: "Game starts with coin flip", text: "Game starts with a coin flip.", topics: ["start", "coin"] },
  { number: 2, printed: "Pick 7 cards on your first turn", text: "Pick 7 cards on your first turn.", topics: ["draw", "start", "hand"] },
  { number: 3, printed: "Pick 2 cards per turn , excluding energy,pick 1 energy per turn", text: "Pick 2 cards per turn, excluding energy, and pick 1 energy per turn.", topics: ["draw", "energy", "turn"] },
  { number: 4, printed: "Max 4 cards in play at a time", text: "Maximum 4 cards in play at a time.", topics: ["field", "active", "bench"] },
  {
    number: 5,
    printed: "Swapping requires you to discard all energy from any player (player must have at least 3 energies) , you cannot attack with your swapped in player , discard the swapped player",
    text: "Swapping requires discarding all energy from any player. The player must have at least 3 energies. You cannot attack with your swapped-in player. Discard the swapped-out player.",
    topics: ["swap", "energy", "discard"],
  },
  { number: 6, printed: "One attack per turn", text: "One attack per turn.", topics: ["attack", "turn"] },
  { number: 7, printed: "Items do not stack", text: "Items do not stack.", topics: ["item"] },
  { number: 8, printed: "Sum of powers of active players has to be less than 2001", text: "Sum of powers of active players must be less than 2001.", topics: ["power", "active"] },
  { number: 9, printed: "Max number of cards in hand is 9", text: "Maximum number of cards in hand is 9.", topics: ["hand"] },
  { number: 10, printed: "Only one item can be attached per turn", text: "Only one item can be attached per turn.", topics: ["item", "turn"] },
  { number: 11, printed: "Benched players can’t attack or be attacked", text: "Benched players cannot attack or be attacked.", topics: ["bench", "attack"] },
  { number: 12, printed: "For percentage based attacks round down to the nearest ten", text: "Percentage-based attacks round down to the nearest ten.", topics: ["damage", "percentage", "attack"] },
  { number: 13, printed: "Knocked out cards go to the discard pile", text: "Knocked-out cards go to the discard pile.", topics: ["ko", "discard"] },
  {
    number: 14,
    printed: "discarded energy goes at the bottom of the energy pile.note:there has to be at least 10 energies",
    text: "Discarded energy goes at the bottom of the energy pile. There must be at least 10 energies.",
    topics: ["energy", "discard", "deck"],
  },
  {
    number: 15,
    printed: "benched characters may swap with a active player but it costs 1 turn",
    text: "A benched player may swap places with an active player, but the player who swaps in must wait 1 turn before it can attack.",
    topics: ["swap", "bench", "active", "turn"],
    source: "founder",
    // Founder clarified (2026-12-14): "costs 1 turn" means the swapped-in player waits a turn before attacking.
    addedOn: "2026-12-14",
  },
];

/** Rules printed on the current pouch (the founder may add more on the website before new pouches are printed). */
export const PRINTED_RULES = RULES.filter((r) => r.source !== "founder");

/** Founder clarifications (2026-12-12). Shown with a "Founder clarification" label, never merged into printed text. */
export const CLARIFICATIONS: { id: string; text: string; topics: string[] }[] = [
  { id: "gods-count-ko", text: "Knocked-out Gods count towards the 5 knockouts needed to win.", topics: ["ko", "win", "god"] },
  { id: "dimensional-king-rule-8", text: "Dimensional King has 2000 power, so under rule 8 it can only be the sole active player. This is intended.", topics: ["power", "active", "god"] },
  { id: "mixed-energy", text: "Some cards use a mix of dragon and dino energy (for example Speraptor, Sorlosaur and A-Raptor). This is intended.", topics: ["energy"] },
  { id: "ice-wall", text: "Blizaratop's \"Ice Wall -40\": the -40 means Blizaratop deals 40 damage to itself when it uses Ice Wall.", topics: ["damage"] },
];

export const WIN_CONDITION = "Knock out 5 of your opponent's creatures (dinosaurs/dragons; Gods count too).";
