export const POSITIONS = ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'];
export const FEET = ['Right', 'Left', 'Both'];

// Detailed positions, grouped by the general position they belong to.
export const DETAILED_POSITIONS = [
  { code: 'GK', label: 'Goalkeeper', group: 'Goalkeeper' },
  { code: 'CB', label: 'Centre-back', group: 'Defender' },
  { code: 'LB', label: 'Left-back', group: 'Defender' },
  { code: 'RB', label: 'Right-back', group: 'Defender' },
  { code: 'LWB', label: 'Left wing-back', group: 'Defender' },
  { code: 'RWB', label: 'Right wing-back', group: 'Defender' },
  { code: 'DM', label: 'Defensive midfielder', group: 'Midfielder' },
  { code: 'CM', label: 'Central midfielder', group: 'Midfielder' },
  { code: 'AM', label: 'Attacking midfielder', group: 'Midfielder' },
  { code: 'LM', label: 'Left midfielder', group: 'Midfielder' },
  { code: 'RM', label: 'Right midfielder', group: 'Midfielder' },
  { code: 'LW', label: 'Left winger', group: 'Forward' },
  { code: 'RW', label: 'Right winger', group: 'Forward' },
  { code: 'CF', label: 'Centre-forward', group: 'Forward' },
  { code: 'ST', label: 'Striker', group: 'Forward' },
];

export const detailedLabel = (code) => DETAILED_POSITIONS.find((d) => d.code === code)?.label || code;

// Short text for cards: "LB" if known, otherwise the general position.
export const positionShort = (player) => player.detailedPosition || player.position;

// Age in full years from a birth date, or null if unknown.
export function ageFrom(birthDate) {
  if (!birthDate) return null;
  const birth = new Date(birthDate);
  if (isNaN(birth)) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const hadBirthday =
    today.getMonth() > birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() >= birth.getDate());
  if (!hadBirthday) age -= 1;
  return age;
}

// "Arda Güler" -> "AG"
export function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

// Reads the logged-in user's id from the JWT payload.
export function currentUserId() {
  try {
    const token = localStorage.getItem('token');
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.id;
  } catch {
    return null;
  }
}

// Mirrors the server rule: clubs edit their own players, or players without an owner.
export function canEditPlayer(player) {
  if (localStorage.getItem('role') !== 'club' || !localStorage.getItem('token')) return false;
  return !player.createdBy || String(player.createdBy) === String(currentUserId());
}
