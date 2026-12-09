// Adds a curated list of young players to the database.
//
// Usage (run from the "source" folder):
//   node scripts/seedWonderkids.js            -> adds the players
//   node scripts/seedWonderkids.js --dry-run  -> only shows what would be added
//
// Players whose name already exists (case-insensitive) are skipped, so the
// script can be run more than once safely. Unknown values are left empty.

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const Player = require('../models/Player');

const { DETAILED_POSITIONS } = Player;
const DRY_RUN = process.argv.includes('--dry-run');

const FOOT = { R: 'Right', L: 'Left', B: 'Both' };

const POSITION_LABELS = {
  GK: 'Goalkeeper',
  CB: 'Centre-back',
  LB: 'Left-back',
  RB: 'Right-back',
  DM: 'Defensive midfielder',
  CM: 'Central midfielder',
  AM: 'Attacking midfielder',
  LW: 'Left winger',
  RW: 'Right winger',
  ST: 'Striker',
};

// [name, detailed position, birth date, nationality, club, height (cm), foot, note]
// null means the value was unknown or the sources disagreed.
const PLAYERS = [
  // Centre-backs
  ['Luka Vušković', 'CB', '2007-02-24', 'Croatia', 'Brighton & Hove Albion', 193, 'R'],
  ['Pau Cubarsí', 'CB', '2007-01-22', 'Spain', 'Barcelona', 184, 'R'],
  ['Jon Martín', 'CB', '2006-04-23', 'Spain', 'Real Sociedad', 185, 'R'],
  ['Joane Gadou', 'CB', '2007-01-17', 'France', 'Borussia Dortmund', 195, 'R'],
  ['Juma Bah', 'CB', '2006-04-11', 'Sierra Leone', 'Manchester City', 195, 'R', 'Currently on loan at FC Augsburg.'],
  ['Giovanni Leoni', 'CB', '2006-12-21', 'Italy', 'Liverpool', 195, 'R'],
  ['Matteo Palma', 'CB', '2008-03-13', 'Germany', 'Udinese', 194, 'R'],
  ['Ayden Heaven', 'CB', '2006-09-22', 'England', 'Manchester United', 189, 'L'],

  // Goalkeepers
  ['Rui Araki', 'GK', '2007-10-14', 'Japan', 'Gamba Osaka', 193, 'R'],
  ['Dennis Seimen', 'GK', '2005-12-01', 'Germany', 'VfB Stuttgart', 192, 'B'],
  ['Alessandro Nunziante', 'GK', '2007-03-14', 'Italy', 'Udinese', 193, null, 'Currently on loan at Arezzo.'],
  ['Mike Penders', 'GK', '2005-07-31', 'Belgium', 'Chelsea', 200, 'L'],
  ['Christian Zawieschitzky', 'GK', '2007-05-02', 'Austria', 'Red Bull Salzburg', 185, 'R'],
  ['Tommaso Martinelli', 'GK', '2006-01-06', 'Italy', 'Fiorentina', 194, 'R'],
  ['Pierce Charles', 'GK', '2005-07-21', 'Northern Ireland', 'Manchester City', 185, null, 'Currently on loan at QPR.'],
  ['Raúl Jiménez', 'GK', '2006-02-16', 'Spain', 'Valencia', 186, 'L', 'Plays for the reserve team, Valencia Mestalla.'],

  // Left-backs
  ['Saba Kharebashvili', 'LB', '2008-09-03', 'Georgia', 'Başakşehir', 184, 'L'],
  ['Jorrel Hato', 'LB', '2006-03-07', 'Netherlands', 'Chelsea', 182, 'L'],
  ['Jorge Salinas', 'LB', '2007-04-03', 'Spain', 'Racing Santander', 181, 'L'],
  ['Mikel Urrestarazu', 'LB', '2009-04-23', 'Spain', 'Athletic Club', null, null, 'Plays for the Athletic Club U19 team.'],
  ['Davinchi', 'LB', '2007-10-16', 'Spain', 'Getafe', 182, 'L', 'Full name: David Cordón Mancha.'],
  ['Honest Ahanor', 'LB', '2008-02-23', 'Italy', 'Atalanta', 184, 'L', 'Currently on loan at Crystal Palace.'],
  ['Stephen Mfuni', 'LB', '2008-02-12', 'England', 'Manchester City', null, 'L', 'Currently on loan at Coventry City.'],

  // Right-backs
  ['Xavi Espart', 'RB', '2007-05-21', 'Spain', 'Barcelona', 175, 'R'],
  ['Daniel Banjaqui', 'RB', '2008-03-24', 'Portugal', 'Benfica', 184, null],
  ['Jesús Fortea', 'RB', '2007-03-26', 'Spain', 'Real Madrid', 175, null, 'Plays for Real Madrid Castilla.'],
  ['Djibril Ouziad', 'RB', '2009-04-27', 'France', 'Le Havre', 180, 'R'],
  ['Kyllian Antonio', 'RB', '2008-01-04', 'France', 'RC Lens', 183, 'R'],
  ['Josh Acheampong', 'RB', '2006-05-05', 'England', 'Chelsea', 185, 'R', 'Can also play as a centre-back.'],

  // Defensive midfielders
  ['Ayyoub Bouaddi', 'DM', '2007-10-02', 'Morocco', 'Manchester City', 185, 'R'],
  ['Warren Zaïre-Emery', 'DM', '2006-03-08', 'France', 'Paris Saint-Germain', 178, 'R'],
  ['Zé Lucas', 'DM', '2008-03-23', 'Brazil', 'Cruzeiro', 174, null],
  ['Christ Inao Oulaï', 'DM', '2006-04-06', 'Ivory Coast', 'Fiorentina', 173, 'R'],
  ['Omar Abdelrahim', 'DM', '2009-04-27', 'Egypt', 'Al Ahly', 180, 'R'],
  ['Jorge Cestero', 'DM', '2006-03-24', 'Spain', 'Real Madrid', 181, 'R'],
  ['Elias Arden', 'DM', '2008-11-29', 'Germany', 'Fortuna Düsseldorf', 186, 'R'],
  ['Caleb Yirenkyi', 'DM', '2006-01-15', 'Ghana', 'Coventry City', 182, 'R'],
  ['Yunus Emre Konak', 'DM', '2006-01-10', 'Turkey', 'Brentford', 181, 'R'],
  ['Mirza Ćatović', 'DM', '2007-05-01', 'Serbia', 'VfB Stuttgart', 190, 'R'],
  ['Luca Weinhandl', 'DM', '2009-01-11', 'Austria', 'Sturm Graz', 190, null],
  ['Myles Lewis-Skelly', 'DM', '2006-09-26', 'England', 'Arsenal', 178, 'L', 'Can also play as a left-back.'],
  ['Archie Gray', 'DM', '2006-03-12', 'England', 'Tottenham Hotspur', 187, 'R', 'Can also play as a right-back.'],
  ['Marc Bernal', 'DM', '2007-05-26', 'Spain', 'Barcelona', 193, 'L'],
  ['Nathan De Cat', 'DM', '2008-07-19', 'Belgium', 'TSG Hoffenheim', 192, 'R'],
  ['Kennet Eichhorn', 'DM', '2009-07-27', 'Germany', 'Bayer Leverkusen', 186, 'R'],
  ['Noah Fernandez', 'DM', '2008-01-09', 'Belgium', 'PSV Eindhoven', 169, 'L', 'Versatile: can also play at left-back or in attacking roles.'],

  // Central and attacking midfielders
  ['Josh King', 'CM', '2007-01-03', 'England', 'Fulham', 187, 'R'],
  ['Lucas Bergvall', 'CM', '2006-02-02', 'Sweden', 'Tottenham Hotspur', 187, 'R'],
  ['Victor Froholdt', 'CM', '2006-02-25', 'Denmark', 'FC Porto', 187, 'R'],
  ['Lewis Miley', 'CM', '2006-05-01', 'England', 'Newcastle United', null, 'R', 'Can also play as a right-back.'],
  ['Reggie Walsh', 'AM', '2008-10-20', 'England', 'Chelsea', null, null, 'Currently on loan at Wigan Athletic.'],
  ['Thiago Pitarch', 'AM', '2007-08-03', 'Spain', 'Real Madrid', 175, 'R'],
  ['Senny Mayulu', 'AM', '2006-05-17', 'France', 'Paris Saint-Germain', 183, 'B'],
  ['Ryunosuke Sato', 'AM', '2006-10-16', 'Japan', 'Valencia', 171, 'R'],
  ['Alphadjo Cissè', 'AM', '2006-10-22', 'Italy', 'AC Milan', 178, 'R'],
  ['Ethan Nwaneri', 'AM', '2007-03-21', 'England', 'Arsenal', 176, 'L'],
  ['Max Dowman', 'AM', '2009-12-31', 'England', 'Arsenal', 183, 'L'],
  ['Luca Williams-Barnett', 'AM', '2008-10-01', 'England', 'Tottenham Hotspur', null, null],
  ['Abdellah Ouazane', 'AM', '2009-01-15', 'Morocco', 'Ajax', 183, 'R'],
  ['Rodrigo Mora', 'AM', '2007-05-05', 'Portugal', 'AS Roma', 168, 'R'],
  ['Can Uzun', 'AM', '2005-11-11', 'Turkey', 'Eintracht Frankfurt', 186, 'R'],
  ['Lennart Karl', 'AM', '2008-02-22', 'Germany', 'Bayern Munich', 168, 'L'],
  ['Gilberto Mora', 'AM', '2008-10-14', 'Mexico', 'Tijuana', null, 'R'],
  ['Ibrahim Maza', 'AM', '2005-11-24', 'Algeria', 'Bayer Leverkusen', 180, 'R'],
  ['Konstantinos Karetsas', 'AM', '2007-11-19', 'Greece', 'Borussia Dortmund', 171, 'L'],
  ['Eli Junior Kroupi', 'AM', '2006-06-23', 'France', 'AFC Bournemouth', 179, 'R', 'Can also play as a striker.'],

  // Wingers
  ['Rio Ngumoha', 'LW', '2008-08-29', 'England', 'Liverpool', 170, 'R'],
  ['Jeremy Monga', 'LW', '2009-07-10', 'England', 'Manchester City', null, 'R', 'Currently on loan at Swansea City.'],
  ['Kerim Alajbegović', 'LW', '2007-09-21', 'Bosnia and Herzegovina', 'Juventus', 186, 'B'],
  ['Yan Diomandé', 'RW', '2006-11-14', 'Ivory Coast', 'Real Madrid', 181, 'R'],
  ['Gianluca Prestianni', 'RW', '2006-01-31', 'Argentina', 'Benfica', 166, 'R'],
  ['Lamine Yamal', 'RW', '2007-07-13', 'Spain', 'Barcelona', 178, 'L'],
  ['Estêvão', 'RW', '2007-04-24', 'Brazil', 'Chelsea', 176, 'L'],
  ['Ben Gannon-Doak', 'RW', '2005-11-11', 'Scotland', 'AFC Bournemouth', 175, 'R'],
  ['William Gomes', 'RW', '2006-03-15', 'Brazil', 'FC Porto', 171, 'L'],
  ['Ibrahim Mbaye', 'RW', '2008-01-24', 'Senegal', 'Aston Villa', null, 'R'],
  ['Roony Bardghji', 'RW', '2005-11-15', 'Sweden', 'Barcelona', 173, 'L'],
  ['Tyler Dibling', 'RW', '2006-02-17', 'England', 'Everton', 178, 'L'],
  ['Geovany Quenda', 'RW', '2007-04-30', 'Portugal', 'Chelsea', 172, 'L'],
  ['Franco Mastantuono', 'RW', '2007-08-14', 'Argentina', 'Real Madrid', 178, 'L'],

  // Strikers
  ['Däulet Orynbasar', 'ST', '2009-03-10', 'Kazakhstan', 'Kairat Almaty', null, null],
  ['Carlos Espí', 'ST', '2005-07-24', 'Spain', 'Real Madrid', 194, 'R'],
  ['Dastan Satpayev', 'ST', '2008-08-12', 'Kazakhstan', 'Chelsea', 176, 'R'],
  ['Jayden Danns', 'ST', '2006-01-16', 'England', 'Liverpool', 183, 'R'],
  ['Christian Kofane', 'ST', '2006-07-26', 'Cameroon', 'Bayer Leverkusen', 189, null],
  ['Harry Gray', 'ST', '2008-10-08', 'England', 'Leeds United', null, 'R', 'Younger brother of Archie Gray.'],
  ['Endrick', 'ST', '2006-07-21', 'Brazil', 'Real Madrid', 173, 'L'],
];

function buildBio(detailed, club, note) {
  const bio = `${POSITION_LABELS[detailed]} at ${club}.`;
  return note ? `${bio} ${note}` : bio;
}

function toDocument([name, detailed, born, nationality, club, height, foot, note]) {
  if (!DETAILED_POSITIONS[detailed]) throw new Error(`Unknown position "${detailed}" for ${name}`);

  const doc = {
    name,
    detailedPosition: detailed,
    position: DETAILED_POSITIONS[detailed],
    birthDate: new Date(born),
    nationality,
    currentClub: club,
    bio: buildBio(detailed, club, note),
  };
  if (height) doc.height = height;
  if (foot) doc.preferredFoot = FOOT[foot];
  return doc;
}

async function main() {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is missing. Run the script from the "source" folder with a .env file.');
    process.exit(1);
  }

  const docs = PLAYERS.map(toDocument);

  // Catch typos in the list itself before touching the database.
  const seen = new Set();
  for (const doc of docs) {
    const key = doc.name.toLowerCase();
    if (seen.has(key)) throw new Error(`Duplicate name in list: ${doc.name}`);
    seen.add(key);
  }

  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });

  const existing = await Player.find({}, 'name').lean();
  const existingNames = new Set(existing.map((p) => p.name.toLowerCase()));

  const toInsert = docs.filter((doc) => !existingNames.has(doc.name.toLowerCase()));
  const skipped = docs.filter((doc) => existingNames.has(doc.name.toLowerCase()));

  skipped.forEach((doc) => console.log(`skip   ${doc.name} (already exists)`));
  toInsert.forEach((doc) => console.log(`${DRY_RUN ? 'would add' : 'add'}    ${doc.name} (${doc.detailedPosition}, ${doc.currentClub})`));

  if (!DRY_RUN && toInsert.length > 0) {
    await Player.insertMany(toInsert);
  }

  console.log(
    `\n${DRY_RUN ? 'Dry run: ' : ''}${toInsert.length} added, ${skipped.length} skipped, ${docs.length} in list.`
  );
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
