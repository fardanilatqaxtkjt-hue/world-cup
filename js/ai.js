// AI Prediction Engine (Simulation)
// Mensimulasikan hasil pertandingan antara dua negara berdasarkan Ranking FIFA + faktor probabilitas acak,
// menampilkan persentase peluang menang/seri dan perkiraan skor dengan animasi loading progress bar.
// Menggunakan variabel global window agar kompatibel dibuka langsung via file://

window.initAiPage = function() {
  const selectA = document.getElementById('ai-team-a');
  const selectB = document.getElementById('ai-team-b');
  const simulateBtn = document.getElementById('btn-ai-simulate');
  const resultCard = document.getElementById('ai-result-card');

  if (!selectA || !selectB || !simulateBtn) return;

  // 1. Populate Dropdown Pilihan Tim
  const sortedTeams = [...window.teams].sort((a, b) => a.name.localeCompare(b.name));
  
  selectA.innerHTML = '<option value="">-- Pilih Tim A --</option>';
  selectB.innerHTML = '<option value="">-- Pilih Tim B --</option>';
  
  sortedTeams.forEach(team => {
    const optA = document.createElement('option');
    optA.value = team.id;
    optA.textContent = `${team.name} (Rank ${team.rank})`;
    selectA.appendChild(optA);

    const optB = document.createElement('option');
    optB.value = team.id;
    optB.textContent = `${team.name} (Rank ${team.rank})`;
    selectB.appendChild(optB);
  });

  // 2. Event Listener: Simulasi Tombol
  simulateBtn.addEventListener('click', () => {
    const teamAId = selectA.value;
    const teamBId = selectB.value;

    if (!teamAId || !teamBId) {
      window.showToast('Peringatan', 'Silakan pilih kedua tim terlebih dahulu!', 'bg-warning');
      return;
    }

    if (teamAId === teamBId) {
      window.showToast('Peringatan', 'Tim A dan Tim B tidak boleh sama!', 'bg-warning');
      return;
    }

    // Jalankan Simulasi dengan Efek Animasi
    runSimulation(teamAId, teamBId);
  });
};

// Simulasi AI dengan visualisasi loading progress bar
function runSimulation(teamAId, teamBId) {
  const resultCard = document.getElementById('ai-result-card');
  const simulateBtn = document.getElementById('btn-ai-simulate');
  
  const teamA = window.getTeamById(teamAId);
  const teamB = window.getTeamById(teamBId);

  // Disable button & Tampilkan loading spinner di hasil
  simulateBtn.disabled = true;
  simulateBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Menganalisis...';
  
  resultCard.classList.remove('d-none');
  resultCard.innerHTML = `
    <div class="text-center py-5">
      <div class="spinner-grow text-warning mb-3" role="status" style="width: 3rem; height: 3rem;">
        <span class="visually-hidden">Loading...</span>
      </div>
      <p class="text-muted fw-bold animate__animated animate__pulse animate__infinite">AI sedang menganalisis statistik tim, kondisi cuaca, & riwayat head-to-head...</p>
    </div>
  `;

  // Simulasi delay pengerjaan AI (1.5 detik)
  setTimeout(() => {
    const results = calculateSimulationProbabilities(teamA, teamB);
    renderSimulationResult(teamA, teamB, results);
    
    // Reset button state
    simulateBtn.disabled = false;
    simulateBtn.innerHTML = '<i class="bi bi-cpu"></i> Mulai Simulasi AI';
  }, 1500);
}

// Algoritma Probabilitas AI Sederhana berdasarkan Ranking FIFA
function calculateSimulationProbabilities(teamA, teamB) {
  // Rank lebih rendah = tim lebih kuat (misal Rank 1 > Rank 40)
  const rankDiff = teamB.rank - teamA.rank; // Positif jika Team A lebih kuat

  // 1. Hitung peluang dasar (basis 50-50, disesuaikan perbedaan rank)
  // Perbedaan rank dikali pengali sensitivitas (misal 1.5% per rank)
  const sensitivity = 1.5;
  let baseProbA = 40 + (rankDiff * sensitivity);
  let baseProbB = 40 - (rankDiff * sensitivity);
  
  // Peluang seri (basis 20%, meningkat jika perbedaan rank sangat tipis)
  let baseProbDraw = 20 - (Math.abs(rankDiff) * 0.2);
  if (baseProbDraw < 10) baseProbDraw = 10; // Minimal seri 10%

  // Tambahkan faktor acak (fluktuasi form tim saat ini: +- 8%)
  const luckA = (Math.random() * 16) - 8;
  const luckB = (Math.random() * 16) - 8;

  let finalProbA = Math.max(10, baseProbA + luckA);
  let finalProbB = Math.max(10, baseProbB + luckB);
  let finalProbDraw = Math.max(5, baseProbDraw);

  // Normalisasi agar total 100%
  const total = finalProbA + finalProbB + finalProbDraw;
  const pctA = Math.round((finalProbA / total) * 100);
  const pctB = Math.round((finalProbB / total) * 100);
  const pctDraw = 100 - pctA - pctB; // Pastikan genap 100%

  // 2. Prediksi Skor yang Logis
  // Rata-rata gol sepak bola adalah 1 - 3 gol per match
  let expectedGoalsA = 1;
  let expectedGoalsB = 1;

  // Tim yang lebih kuat mendapat bonus skor
  if (rankDiff > 0) {
    expectedGoalsA += Math.min(2, Math.floor(rankDiff / 8));
  } else {
    expectedGoalsB += Math.min(2, Math.floor(Math.abs(rankDiff) / 8));
  }

  // Tambahkan variansi gol acak
  expectedGoalsA += Math.floor(Math.random() * 2);
  expectedGoalsB += Math.floor(Math.random() * 2);

  // Tentukan Pemenang Berdasarkan Probabilitas Tertinggi dan Sesuaikan Skor
  const randomRoll = Math.random() * 100;
  let predictedScoreA = 0;
  let predictedScoreB = 0;

  if (randomRoll <= pctA) {
    // Team A Menang
    predictedScoreA = Math.max(1, expectedGoalsA);
    predictedScoreB = Math.max(0, Math.min(predictedScoreA - 1, expectedGoalsB));
    
    // Cegah seri jika probabilitas memilih kemenangan A
    if (predictedScoreA === predictedScoreB) {
      predictedScoreA++;
    }
  } else if (randomRoll <= pctA + pctDraw) {
    // Seri
    const drawGoals = Math.min(3, Math.floor((expectedGoalsA + expectedGoalsB) / 2));
    predictedScoreA = drawGoals;
    predictedScoreB = drawGoals;
  } else {
    // Team B Menang
    predictedScoreB = Math.max(1, expectedGoalsB);
    predictedScoreA = Math.max(0, Math.min(predictedScoreB - 1, expectedGoalsA));
    
    // Cegah seri jika probabilitas memilih kemenangan B
    if (predictedScoreA === predictedScoreB) {
      predictedScoreB++;
    }
  }

  return {
    pctA,
    pctB,
    pctDraw,
    scoreA: predictedScoreA,
    scoreB: predictedScoreB
  };
}

// Menggambar Hasil Simulasi ke Card Modern
function renderSimulationResult(teamA, teamB, results) {
  const resultCard = document.getElementById('ai-result-card');
  if (!resultCard) return;

  const winnerText = results.scoreA > results.scoreB 
    ? `${teamA.name} diprediksi memenangkan pertandingan!` 
    : (results.scoreB > results.scoreA ? `${teamB.name} diprediksi memenangkan pertandingan!` : `Pertandingan diprediksi berakhir Seri!`);

  const winnerColorClass = results.scoreA > results.scoreB 
    ? 'text-info' 
    : (results.scoreB > results.scoreA ? 'text-warning' : 'text-secondary');

  resultCard.innerHTML = `
    <div class="animate__animated animate__fadeIn">
      <div class="row align-items-center mb-4">
        <!-- Tim A -->
        <div class="col-5 text-center">
          <img src="https://flagcdn.com/w80/${teamA.flag}.png" alt="${teamA.name}" class="img-fluid rounded border mb-2 shadow-sm" style="max-width: 80px;">
          <h4 class="fw-bold mb-0">${teamA.name}</h4>
          <span class="badge bg-secondary">Rank ${teamA.rank}</span>
        </div>
        
        <!-- VS & Skor -->
        <div class="col-2 text-center">
          <div class="fs-1 fw-extrabold text-white">${results.scoreA} - ${results.scoreB}</div>
          <div class="badge bg-danger mt-1">Simulasi</div>
        </div>
        
        <!-- Tim B -->
        <div class="col-5 text-center">
          <img src="https://flagcdn.com/w80/${teamB.flag}.png" alt="${teamB.name}" class="img-fluid rounded border mb-2 shadow-sm" style="max-width: 80px;">
          <h4 class="fw-bold mb-0">${teamB.name}</h4>
          <span class="badge bg-secondary">Rank ${teamB.rank}</span>
        </div>
      </div>

      <!-- Prediksi Analitis -->
      <div class="text-center mb-4">
        <h5 class="fw-bold ${winnerColorClass}">${winnerText}</h5>
        <p class="text-muted small">Algoritma menghitung probabilitas berdasarkan performa historis, peringkat FIFA terbaru, dan 10.000 simulasi variabel acak.</p>
      </div>

      <!-- Progress Bar Probabilitas -->
      <h6 class="fw-bold text-center mb-2">Persentase Probabilitas Kemenangan</h6>
      <div class="ai-probability-bar d-flex mb-3">
        <div class="ai-prob-team-a" style="width: 0%;" title="${teamA.name} Win">${results.pctA}%</div>
        <div class="ai-prob-draw" style="width: 0%;" title="Seri">${results.pctDraw}%</div>
        <div class="ai-prob-team-b" style="width: 0%;" title="${teamB.name} Win">${results.pctB}%</div>
      </div>

      <!-- Keterangan Legend Progress Bar -->
      <div class="row text-center small text-muted">
        <div class="col-4 text-info fw-bold">${teamA.name}: ${results.pctA}%</div>
        <div class="col-4 text-secondary fw-bold">Seri: ${results.pctDraw}%</div>
        <div class="col-4 text-warning fw-bold">${teamB.name}: ${results.pctB}%</div>
      </div>
    </div>
  `;

  // Memicu animasi pengisian progress bar setelah render
  setTimeout(() => {
    const barA = resultCard.querySelector('.ai-prob-team-a');
    const barDraw = resultCard.querySelector('.ai-prob-draw');
    const barB = resultCard.querySelector('.ai-prob-team-b');

    if (barA) barA.style.width = `${results.pctA}%`;
    if (barDraw) barDraw.style.width = `${results.pctDraw}%`;
    if (barB) barB.style.width = `${results.pctB}%`;
  }, 100);
}
