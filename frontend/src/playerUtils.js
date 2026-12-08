export const POSITIONS = ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'];
export const FEET = ['Right', 'Left', 'Both'];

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
