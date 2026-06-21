// Local Storage Manager & Data Processor
// Mengelola penyimpanan tebak skor, bracket, juara dunia, serta kalkulasi poin leaderboard
// Menggunakan variabel global window agar kompatibel dibuka langsung via file://

// Keys untuk LocalStorage
const STORAGE_KEYS = {
  PREDICTIONS: 'fifa2026_predictions',
  BRACKETS: 'fifa2026_brackets',
  CHAMPIONS: 'fifa2026_champions',
  SETTINGS: 'fifa2026_settings'
};

// Seed Mock Data Awal jika LocalStorage kosong agar web tidak terlihat kosong
window.seedInitialData = function() {
  // 1. Seed Predictions
  if (!localStorage.getItem(STORAGE_KEYS.PREDICTIONS)) {
    const mockPredictions = [
      // Rudi - Juara 1 sementara (Tebak skor tepat ARG-JPN, Tebak pemenang FRA-CRO)
      { id: 'mock-1', participantName: 'Rudi Hartono', matchId: 'R16-1', scoreA: 2, scoreB: 1, date: '2026-06-21T10:00:00.000Z' },
      { id: 'mock-2', participantName: 'Rudi Hartono', matchId: 'R16-2', scoreA: 2, scoreB: 0, date: '2026-06-21T10:05:00.000Z' },
      { id: 'mock-3', participantName: 'Rudi Hartono', matchId: 'R16-3', scoreA: 2, scoreB: 1, date: '2026-06-21T10:10:00.000Z' },
      { id: 'mock-4', participantName: 'Rudi Hartono', matchId: 'R16-4', scoreA: 0, scoreB: 2, date: '2026-06-21T10:15:00.000Z' },

      // Siti Aminah - Juara 2 sementara (Tebak pemenang ARG-JPN, Tebak pemenang FRA-CRO)
      { id: 'mock-5', participantName: 'Siti Aminah', matchId: 'R16-1', scoreA: 3, scoreB: 0, date: '2026-06-21T11:00:00.000Z' },
      { id: 'mock-6', participantName: 'Siti Aminah', matchId: 'R16-2', scoreA: 2, scoreB: 1, date: '2026-06-21T11:05:00.000Z' },
      { id: 'mock-7', participantName: 'Siti Aminah', matchId: 'R16-3', scoreA: 3, scoreB: 1, date: '2026-06-21T11:10:00.000Z' },
      { id: 'mock-8', participantName: 'Siti Aminah', matchId: 'R16-4', scoreA: 1, scoreB: 0, date: '2026-06-21T11:15:00.000Z' },

      // Ahmad Dhani - Juara 3 sementara
      { id: 'mock-9', participantName: 'Ahmad Dhani', matchId: 'R16-1', scoreA: 1, scoreB: 1, date: '2026-06-21T12:00:00.000Z' },
      { id: 'mock-10', participantName: 'Ahmad Dhani', matchId: 'R16-2', scoreA: 3, scoreB: 1, date: '2026-06-21T12:05:00.000Z' },
      { id: 'mock-11', participantName: 'Ahmad Dhani', matchId: 'R16-3', scoreA: 2, scoreB: 0, date: '2026-06-21T12:10:00.000Z' },
      { id: 'mock-12', participantName: 'Ahmad Dhani', matchId: 'R16-4', scoreA: 1, scoreB: 3, date: '2026-06-21T12:15:00.000Z' }
    ];
    localStorage.setItem(STORAGE_KEYS.PREDICTIONS, JSON.stringify(mockPredictions));
  }

  // 2. Seed Juara Dunia
  if (!localStorage.getItem(STORAGE_KEYS.CHAMPIONS)) {
    const mockChampions = [
      { id: 'mock-c1', name: 'Rudi Hartono', countryId: 'ARG', date: '2026-06-21T10:20:00.000Z' },
      { id: 'mock-c2', name: 'Siti Aminah', countryId: 'FRA', date: '2026-06-21T11:20:00.000Z' },
      { id: 'mock-c3', name: 'Ahmad Dhani', countryId: 'BRA', date: '2026-06-21T12:20:00.000Z' }
    ];
    localStorage.setItem(STORAGE_KEYS.CHAMPIONS, JSON.stringify(mockChampions));
  }

  // 3. Seed Brackets
  if (!localStorage.getItem(STORAGE_KEYS.BRACKETS)) {
    const mockBrackets = [
      {
        participantName: 'Rudi Hartono',
        progress: 100, // % selesai terisi
        winners: {
          r16: { 'R16-1': 'ARG', 'R16-2': 'FRA', 'R16-3': 'MAR', 'R16-4': 'NED', 'R16-5': 'ESP', 'R16-6': 'POR', 'R16-7': 'USA', 'R16-8': 'BEL' },
          qf: { 'QF-1': 'ARG', 'QF-2': 'NED', 'QF-3': 'ESP', 'QF-4': 'POR' },
          sf: { 'SF-1': 'ARG', 'SF-2': 'POR' },
          final: 'ARG'
        },
        date: '2026-06-21T10:30:00.000Z'
      }
    ];
    localStorage.setItem(STORAGE_KEYS.BRACKETS, JSON.stringify(mockBrackets));
  }
};

// --------------------------------------------------------------------------
// CRUD - Tebak Skor (Predictions)
// --------------------------------------------------------------------------

window.getPredictions = function() {
  const data = localStorage.getItem(STORAGE_KEYS.PREDICTIONS);
  return data ? JSON.parse(data) : [];
};

window.savePrediction = function(participantName, matchId, scoreA, scoreB, id = null) {
  const predictions = window.getPredictions();
  
  if (id) {
    // Mode Edit
    const index = predictions.findIndex(p => p.id === id);
    if (index !== -1) {
      predictions[index].participantName = participantName.trim();
      predictions[index].matchId = matchId;
      predictions[index].scoreA = parseInt(scoreA);
      predictions[index].scoreB = parseInt(scoreB);
      predictions[index].date = new Date().toISOString();
    }
  } else {
    // Mode Baru - Cegah duplikasi (1 peserta hanya bisa prediksi 1x per match)
    const exists = predictions.find(
      p => p.participantName.toLowerCase() === participantName.trim().toLowerCase() && p.matchId === matchId
    );
    if (exists) {
      throw new Error(`Peserta "${participantName}" sudah memprediksi pertandingan ini.`);
    }

    predictions.push({
      id: 'pred-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
      participantName: FrenchTrim(participantName),
      matchId,
      scoreA: parseInt(scoreA),
      scoreB: parseInt(scoreB),
      date: new Date().toISOString()
    });
  }

  localStorage.setItem(STORAGE_KEYS.PREDICTIONS, JSON.stringify(predictions));
  return predictions;
};

window.deletePrediction = function(id) {
  let predictions = window.getPredictions();
  predictions = predictions.filter(p => p.id !== id);
  localStorage.setItem(STORAGE_KEYS.PREDICTIONS, JSON.stringify(predictions));
  return predictions;
};

// Helper trimming nama
function FrenchTrim(str) {
  return str.replace(/\s+/g, ' ').trim();
}

// --------------------------------------------------------------------------
// CRUD - Juara Dunia (Champions)
// --------------------------------------------------------------------------

window.getChampions = function() {
  const data = localStorage.getItem(STORAGE_KEYS.CHAMPIONS);
  return data ? JSON.parse(data) : [];
};

window.saveChampion = function(name, countryId) {
  const champions = window.getChampions();
  const trimmedName = FrenchTrim(name);

  // Cek duplikasi nama
  const index = champions.findIndex(c => c.name.toLowerCase() === trimmedName.toLowerCase());
  if (index !== -1) {
    // Update tebakan juara dunia jika nama sudah ada
    champions[index].countryId = countryId;
    champions[index].date = new Date().toISOString();
  } else {
    // Tambah baru
    champions.push({
      id: 'champ-' + Date.now(),
      name: trimmedName,
      countryId,
      date: new Date().toISOString()
    });
  }

  localStorage.setItem(STORAGE_KEYS.CHAMPIONS, JSON.stringify(champions));
  return champions;
};

window.deleteChampion = function(id) {
  let champions = window.getChampions();
  champions = champions.filter(c => c.id !== id);
  localStorage.setItem(STORAGE_KEYS.CHAMPIONS, JSON.stringify(champions));
  return champions;
};

// --------------------------------------------------------------------------
// CRUD - Bracket Predictions
// --------------------------------------------------------------------------

window.getBrackets = function() {
  const data = localStorage.getItem(STORAGE_KEYS.BRACKETS);
  return data ? JSON.parse(data) : [];
};

window.saveBracket = function(participantName, winners, progress) {
  const brackets = window.getBrackets();
  const trimmedName = FrenchTrim(participantName);

  const index = brackets.findIndex(b => b.participantName.toLowerCase() === trimmedName.toLowerCase());
  const bracketData = {
    participantName: trimmedName,
    winners,
    progress,
    date: new Date().toISOString()
  };

  if (index !== -1) {
    brackets[index] = bracketData;
  } else {
    brackets.push(bracketData);
  }

  localStorage.setItem(STORAGE_KEYS.BRACKETS, JSON.stringify(brackets));
  return brackets;
};

// --------------------------------------------------------------------------
// SISTEM KALKULASI POIN LEADERBOARD
// --------------------------------------------------------------------------

// Asumsi Juara Dunia resmi 2026 (Untuk demo poin, di-mock Argentina 'ARG' sebagai juara)
window.MOCK_ACTUAL_WORLD_CHAMPION = 'ARG';

window.calculateLeaderboard = function() {
  const predictions = window.getPredictions();
  const champions = window.getChampions();
  
  // Rangkum semua nama unik peserta dari prediksi skor, bracket, dan juara dunia
  const allParticipants = new Set();
  predictions.forEach(p => allParticipants.add(p.participantName));
  champions.forEach(c => allParticipants.add(c.name));

  const leaderboard = [];

  allParticipants.forEach(name => {
    let scorePoints = 0;
    let championPoints = 0;
    let exactScoresCount = 0;
    let correctWinnersCount = 0;
    
    // 1. Hitung poin dari tebak skor
    const userPredictions = predictions.filter(p => p.participantName === name);
    userPredictions.forEach(pred => {
      const match = window.matches.find(m => m.id === pred.matchId);
      if (match && match.status === 'Selesai') {
        const actualA = match.actualScoreA;
        const actualB = match.actualScoreB;
        const predA = pred.scoreA;
        const predB = pred.scoreB;

        // Cek tebakan skor tepat (10 poin)
        if (predA === actualA && predB === actualB) {
          scorePoints += 10;
          exactScoresCount++;
        } 
        // Cek tebakan pemenang tepat tapi skor beda (5 poin)
        else {
          const actualWinner = actualA > actualB ? 'A' : (actualA < actualB ? 'B' : 'Draw');
          const predWinner = predA > predB ? 'A' : (predA < predB ? 'B' : 'Draw');
          
          if (actualWinner === predWinner) {
            scorePoints += 5;
            correctWinnersCount++;
          }
        }
      }
    });

    // 2. Hitung poin dari tebak juara dunia (50 poin jika tepat)
    const userChamp = champions.find(c => c.name.toLowerCase() === name.toLowerCase());
    if (userChamp && userChamp.countryId === window.MOCK_ACTUAL_WORLD_CHAMPION) {
      championPoints += 50;
    }

    const totalPoints = scorePoints + championPoints;

    leaderboard.push({
      name,
      scorePoints,
      championPoints,
      totalPoints,
      exactScoresCount,
      correctWinnersCount,
      championPick: userChamp ? userChamp.countryId : '-'
    });
  });

  // Urutkan berdasarkan total poin tertinggi. Jika seri, urutkan berdasarkan tebakan skor tepat terbanyak, lalu nama alfabet
  return leaderboard.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) {
      return b.totalPoints - a.totalPoints;
    }
    if (b.exactScoresCount !== a.exactScoresCount) {
      return b.exactScoresCount - a.exactScoresCount;
    }
    return a.name.localeCompare(b.name);
  });
};

// --------------------------------------------------------------------------
// RESET DATA
// --------------------------------------------------------------------------

window.resetAllData = function() {
  localStorage.removeItem(STORAGE_KEYS.PREDICTIONS);
  localStorage.removeItem(STORAGE_KEYS.CHAMPIONS);
  localStorage.removeItem(STORAGE_KEYS.BRACKETS);
  window.seedInitialData();
};

// --------------------------------------------------------------------------
// EXPORT DATA (EXCEL & PDF)
// --------------------------------------------------------------------------

// Export ke Excel via SheetJS
window.exportToExcel = function() {
  if (typeof window.XLSX === 'undefined') {
    alert('Library SheetJS belum termuat. Mohon tunggu beberapa saat.');
    return;
  }

  const wb = window.XLSX.utils.book_new();

  // Tab 1: Leaderboard
  const leaderboardData = window.calculateLeaderboard().map((p, idx) => ({
    'Peringkat': idx + 1,
    'Nama Peserta': p.name,
    'Poin Tebak Skor': p.scorePoints,
    'Poin Tebak Juara': p.championPoints,
    'Total Poin': p.totalPoints,
    'Tebakan Skor Tepat': p.exactScoresCount,
    'Tebakan Pemenang Tepat': p.correctWinnersCount,
    'Prediksi Juara': p.championPick
  }));
  const wsLeaderboard = window.XLSX.utils.json_to_sheet(leaderboardData);
  window.XLSX.utils.book_append_sheet(wb, wsLeaderboard, 'Leaderboard');

  // Tab 2: Prediksi Skor
  const predData = window.getPredictions().map(p => {
    const match = window.matches.find(m => m.id === p.matchId);
    const teamA = match ? window.teams.find(t => t.id === match.teamA)?.name : '';
    const teamB = match ? window.teams.find(t => t.id === match.teamB)?.name : '';
    return {
      'Nama Peserta': p.participantName,
      'Pertandingan': `${teamA} vs ${teamB}`,
      'Prediksi Skor A': p.scoreA,
      'Prediksi Skor B': p.scoreB,
      'Tanggal Submit': new Date(p.date).toLocaleString('id-ID')
    };
  });
  const wsPred = window.XLSX.utils.json_to_sheet(predData);
  window.XLSX.utils.book_append_sheet(wb, wsPred, 'Tebak Skor');

  // Tab 3: Tebakan Juara Dunia
  const champData = window.getChampions().map(c => {
    const team = window.teams.find(t => t.id === c.countryId)?.name;
    return {
      'Nama Peserta': c.name,
      'Prediksi Juara': team,
      'Tanggal Submit': new Date(c.date).toLocaleString('id-ID')
    };
  });
  const wsChamp = window.XLSX.utils.json_to_sheet(champData);
  window.XLSX.utils.book_append_sheet(wb, wsChamp, 'Juara Dunia');

  window.XLSX.writeFile(wb, 'WorldCup2026_Predictions.xlsx');
};

// Export ke PDF via jsPDF
window.exportToPDF = function() {
  if (typeof window.jspdf === 'undefined') {
    alert('Library jsPDF belum termuat. Mohon tunggu beberapa saat.');
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  // Header Title
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 44, 89); // Deep Blue
  doc.text('FIFA World Cup 2026 Prediction Center', 14, 20);

  doc.setFontSize(11);
  doc.setFont('Helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  doc.text(`Dicetak pada: ${new Date().toLocaleString('id-ID')}`, 14, 26);
  doc.text(`Simulasi Juara Aktual: Argentina (ARG) - Bernilai 50 Poin`, 14, 32);

  // Line Separator
  doc.setDrawColor(212, 175, 55); // Gold
  doc.setLineWidth(1);
  doc.line(14, 36, 196, 36);

  // Leaderboard Title
  doc.setFontSize(14);
  doc.setFont('Helvetica', 'bold');
  doc.setTextColor(15, 44, 89);
  doc.text('LEADERBOARD UTAMA', 14, 45);

  const leaderboard = window.calculateLeaderboard();
  
  // Gunakan Table Plugin jika terdeteksi, jika tidak gunakan teks manual
  if (doc.autoTable) {
    const bodyRows = leaderboard.map((p, idx) => [
      idx + 1,
      p.name,
      p.exactScoresCount,
      p.correctWinnersCount,
      p.championPick,
      p.totalPoints
    ]);

    doc.autoTable({
      startY: 50,
      head: [['Pos', 'Nama Peserta', 'Skor Tepat', 'Pemenang Tepat', 'Prediksi Juara', 'Total Poin']],
      body: bodyRows,
      theme: 'grid',
      headStyles: { fillColor: [15, 44, 89], textColor: [212, 175, 55] },
      alternateRowStyles: { fillColor: [245, 245, 245] },
      styles: { fontSize: 9, font: 'Helvetica' }
    });
  } else {
    // Fallback manual jika autoTable CDN belum fully load
    let currentY = 55;
    doc.setFontSize(9);
    doc.setFont('Helvetica', 'bold');
    doc.text('Rank | Nama Peserta | Skor Tepat | Pemenang Tepat | Juara Pick | Poin', 14, currentY);
    doc.setFont('Helvetica', 'normal');
    doc.line(14, currentY + 2, 196, currentY + 2);
    
    currentY += 8;
    leaderboard.slice(0, 15).forEach((p, idx) => {
      if (currentY > 270) {
        doc.addPage();
        currentY = 20;
      }
      doc.text(`${idx + 1} | ${p.name.padEnd(25, ' ')} | ${p.exactScoresCount} | ${p.correctWinnersCount} | ${p.championPick} | ${p.totalPoints}`, 14, currentY);
      currentY += 7;
    });
  }

  doc.save('WorldCup2026_Predictions.pdf');
};
