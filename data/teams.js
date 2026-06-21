// Data Negara Peserta Babak 16 Besar Piala Dunia 2026
// Menyertakan ID, Nama, Kode Bendera (FlagCDN), dan Ranking FIFA untuk simulasi AI
// Dibuat sebagai objek global window agar kompatibel dibuka langsung via file://

window.teams = [
  { id: 'ARG', name: 'Argentina', flag: 'ar', rank: 1, group: 'A' },
  { id: 'FRA', name: 'Prancis', flag: 'fr', rank: 2, group: 'B' },
  { id: 'BEL', name: 'Belgia', flag: 'be', rank: 3, group: 'C' },
  { id: 'BRA', name: 'Brasil', flag: 'br', rank: 4, group: 'D' },
  { id: 'ENG', name: 'Inggris', flag: 'gb', rank: 5, group: 'E' },
  { id: 'POR', name: 'Portugal', flag: 'pt', rank: 6, group: 'F' },
  { id: 'NED', name: 'Belanda', flag: 'nl', rank: 7, group: 'G' },
  { id: 'ESP', name: 'Spanyol', flag: 'es', rank: 8, group: 'H' },
  { id: 'ITA', name: 'Italia', flag: 'it', rank: 9, group: 'A' },
  { id: 'CRO', name: 'Kroasia', flag: 'hr', rank: 10, group: 'B' },
  { id: 'USA', name: 'Amerika Serikat', flag: 'us', rank: 11, group: 'C' },
  { id: 'MAR', name: 'Maroko', flag: 'ma', rank: 12, group: 'D' },
  { id: 'GER', name: 'Jerman', flag: 'de', rank: 13, group: 'E' },
  { id: 'MEX', name: 'Meksiko', flag: 'mx', rank: 15, group: 'F' },
  { id: 'JPN', name: 'Jepang', flag: 'jp', rank: 16, group: 'G' },
  { id: 'CAN', name: 'Kanada', flag: 'ca', rank: 40, group: 'H' }
];

window.getTeamById = function(id) {
  return window.teams.find(t => t.id === id) || null;
};
