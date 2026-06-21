// Data Jadwal Pertandingan Babak 16 Besar Piala Dunia 2026
// Dibuat sebagai objek global window agar kompatibel dibuka langsung via file://

window.matches = [
  {
    id: 'R16-1',
    teamA: 'ARG',
    teamB: 'JPN',
    date: '2026-06-27',
    time: '18:00',
    stadium: 'MetLife Stadium',
    city: 'New York/New Jersey',
    status: 'Selesai',
    actualScoreA: 2,
    actualScoreB: 1
  },
  {
    id: 'R16-2',
    teamA: 'FRA',
    teamB: 'CRO',
    date: '2026-06-27',
    time: '21:00',
    stadium: 'SoFi Stadium',
    city: 'Los Angeles',
    status: 'Selesai',
    actualScoreA: 3,
    actualScoreB: 1
  },
  {
    id: 'R16-3',
    teamA: 'BRA',
    teamB: 'MAR',
    date: '2026-06-28',
    time: '18:00',
    stadium: 'Estadio Azteca',
    city: 'Mexico City',
    status: 'Selesai',
    actualScoreA: 1,
    actualScoreB: 2
  },
  {
    id: 'R16-4',
    teamA: 'ENG',
    teamB: 'NED',
    date: '2026-06-28',
    time: '21:00',
    stadium: 'BC Place',
    city: 'Vancouver',
    status: 'Selesai',
    actualScoreA: 1,
    actualScoreB: 2
  },
  {
    id: 'R16-5',
    teamA: 'ESP',
    teamB: 'ITA',
    date: '2026-06-29',
    time: '18:00',
    stadium: 'Hard Rock Stadium',
    city: 'Miami',
    status: 'Belum Dimulai',
    actualScoreA: null,
    actualScoreB: null
  },
  {
    id: 'R16-6',
    teamA: 'POR',
    teamB: 'GER',
    date: '2026-06-29',
    time: '21:00',
    stadium: 'AT&T Stadium',
    city: 'Dallas',
    status: 'Belum Dimulai',
    actualScoreA: null,
    actualScoreB: null
  },
  {
    id: 'R16-7',
    teamA: 'USA',
    teamB: 'MEX',
    date: '2026-06-30',
    time: '18:00',
    stadium: 'Mercedes-Benz Stadium',
    city: 'Atlanta',
    status: 'Belum Dimulai',
    actualScoreA: null,
    actualScoreB: null
  },
  {
    id: 'R16-8',
    teamA: 'BEL',
    teamB: 'CAN',
    date: '2026-06-30',
    time: '21:00',
    stadium: 'Gillette Stadium',
    city: 'Boston',
    status: 'Belum Dimulai',
    actualScoreA: null,
    actualScoreB: null
  }
];

window.getMatchById = function(id) {
  return window.matches.find(m => m.id === id) || null;
};
