// Players we never show in Head's Gone, whatever pack or data source they come from.
// The bar: convicted of, charged with, or publicly admitted serious offences against people,
// such as sexual offences, offences involving children, and domestic violence. Not driving
// offences or on-pitch incidents. Acquittals stay in unless Matt decides otherwise case by case.
// Used three ways: the game filters every pack with it at start-up, the Wikidata scripts drop these
// names when they rebuild club-packs.js and wikidata-categories.js, and tests/blocklist.test.mjs
// fails if any of them is back in the data. Matching ignores case and accents.
window.BLOCKED_PLAYERS = [
  "Adam Johnson",       // convicted 2016 of sexual activity with a 15-year-old girl, jailed six years
  "Mason Greenwood",    // charged 2022 with attempted rape, assault and coercive control; dropped 2023 when witnesses withdrew
  "Ryan Giggs",         // charged with assaulting and coercively controlling his ex-partner; jury hung 2022, retrial dropped 2023
  "Robinho",            // convicted in Italy of gang rape (final 2022), serving nine years in Brazil
  "Thomas Partey",      // charged in the UK with rape and sexual assault (2025-26), awaiting trial
  "Achraf Hakimi",      // ordered to stand trial for rape in France (2026)
  "Wissam Ben Yedder",  // convicted in France of sexual assault (2025), two-year suspended sentence
  "Jérôme Boateng",     // convicted in Germany of assaulting his ex-partner (2021, retrial 2024)
  "Joey Barton",        // convicted 2025 of assaulting his wife (kicking her in the head)
  "Marlon King",        // convicted 2009 of sexual assault and assault occasioning actual bodily harm, jailed 18 months
  "Graham Rix",         // convicted 1999 of unlawful sex with a 15-year-old girl
  "Danny Simpson",      // convicted 2014 of assaulting his ex-partner
  "Jorge Valdivia",     // charged in Chile with rape (2024), prosecutors seeking prison
  "Claudio Caniggia",   // formally indicted in Argentina for aggravated sexual abuse of his ex-wife (2023)
  "Lucas Hernandez",    // convicted in Spain 2017 after a domestic violence incident with his partner
  "Lucas Hernández",
  "Stan Collymore",     // publicly admitted assaulting his then-partner, 1998
  "Paul Gascoigne",     // publicly admitted assaulting his then-wife, 1996
  "Ched Evans",         // convicted 2012 of rape; quashed and acquitted at retrial 2016, removed at Matt's call
  "Benjamin Mendy",     // charged with rape and sexual assault, acquitted 2022-23; removed at Matt's call
  "Julio Iglesias",     // former Real Madrid youth keeper; accused 2026 of sexual assault by former employees, prosecutors investigating
  "Adam Hammill", // weekly check: Wikipedia category "English people convicted of assault" - confirm before merging
  "Ally McCoist", // weekly check: Wikipedia category "Scottish people convicted of assault" - confirm before merging
  "Chris Killen", // weekly check: Wikipedia category "People convicted of sexual assault" - confirm before merging
  "Eric Cantona", // weekly check: Wikipedia category "People convicted of assault" - confirm before merging
  "Jason Puncheon", // weekly check: Wikipedia category "English people convicted of assault" - confirm before merging
  "Jordan Robertson", // weekly check: Wikipedia category "People convicted of vehicular homicide" - confirm before merging
  "Kerry Dixon", // weekly check: Wikipedia category "English people convicted of assault" - confirm before merging
  "Lucas Akins", // weekly check: Wikipedia category "People convicted of vehicular homicide" - confirm before merging
  "Neil Shipperley", // weekly check: Wikipedia category "English sex offenders" - confirm before merging
  "Patrick Kluivert", // weekly check: Wikipedia category "People convicted of vehicular homicide" - confirm before merging
  "Ryan Crowther", // weekly check: Wikipedia category "English people convicted of assault" - confirm before merging
];

// Players Matt has reviewed and chosen to keep (2026-12-10), so the weekly checker
// (scripts/check-players.mjs) doesn't keep flagging them. Accused but acquitted or not charged,
// or convicted of offences that aren't this kind.
window.KEPT_PLAYERS = [
  "Cristiano Ronaldo", "Kylian Mbappé", "Neymar", "Dani Alves", "Daniel Alves", "Gylfi Sigurðsson",
  "Yves Bissouma", "Antony dos Santos", "Antony", "Mauro Icardi", "Christian Cueva", "Kolbeinn Sigþórsson",
  "Franck Ribéry", "Diego Maradona", "George Best", "Karim Benzema", "Jonathan Woodgate",
  "Duncan Ferguson", "Nicklas Bendtner", "Troy Deeney", "Vinnie Jones", "Lee Hughes", "Edmundo",
  "Kurt Zouma",
];
