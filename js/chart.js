// Statistics & Chart.js Controller
// Menghitung statistik otomatis dari Local Storage dan memvisualisasikan data dengan Chart.js
// Menggunakan variabel global window agar kompatibel dibuka langsung via file://

// Instances grafik global agar bisa di-destroy sebelum re-render
let championChartInstance = null;
let accuracyChartInstance = null;

// Menginisialisasi dan Menggambar Ulang Dashboard Statistik
window.initStatsDashboard = function() {
  renderMetricCards();
  renderChampionPicksChart();
  renderPredictionAccuracyChart();
};

// 1. Render Kartu Metrik Ringkasan
function renderMetricCards() {
  const predictions = window.getPredictions();
  const champions = window.getChampions();
  const leaderboard = window.calculateLeaderboard();

  // A. Total Peserta Unik
  const totalParticipants = leaderboard.length;
  const elParticipants = document.getElementById('stat-total-participants');
  if (elParticipants) elParticipants.textContent = totalParticipants;

  // B. Total Prediksi Skor Dibuat
  const totalPredictions = predictions.length;
  const elPred = document.getElementById('stat-total-predictions');
  if (elPred) elPred.textContent = totalPredictions;

  // C. Jumlah Negara Unik dipilih Juara
  const uniqueChampPicks = new Set(champions.map(c => c.countryId));
  const elUnique = document.getElementById('stat-unique-champs');
  if (elUnique) elUnique.textContent = uniqueChampPicks.size;

  // D. Negara Terpopuler Dipilih
  const champCounts = {};
  champions.forEach(c => {
    champCounts[c.countryId] = (champCounts[c.countryId] || 0) + 1;
  });

  let popularChamp = '-';
  let maxVotes = 0;
  Object.keys(champCounts).forEach(id => {
    if (champCounts[id] > maxVotes) {
      maxVotes = champCounts[id];
      const team = window.getTeamById(id);
      popularChamp = team ? `${team.name} (${maxVotes} Vote)` : '-';
    }
  });
  const elPopular = document.getElementById('stat-popular-champion');
  if (elPopular) elPopular.textContent = popularChamp;
}

// 2. Bar Chart: Negara Paling Banyak Dipilih Sebagai Juara Dunia
function renderChampionPicksChart() {
  const canvas = document.getElementById('chart-champion-picks');
  if (!canvas) return;

  if (typeof window.Chart === 'undefined') {
    canvas.parentElement.innerHTML = '<div class="alert alert-warning text-center">Chart.js gagal dimuat. Hubungkan ke internet.</div>';
    return;
  }

  // Hitung jumlah pilihan per negara
  const champions = window.getChampions();
  const counts = {};
  
  champions.forEach(c => {
    counts[c.countryId] = (counts[c.countryId] || 0) + 1;
  });

  // Susun data untuk Chart.js
  const labels = [];
  const dataValues = [];
  const bgColors = [];

  // Urutkan berdasarkan vote terbanyak
  const sortedPicks = Object.keys(counts)
    .map(key => ({ countryId: key, votes: counts[key] }))
    .sort((a, b) => b.votes - a.votes);

  sortedPicks.forEach((item, idx) => {
    const team = window.getTeamById(item.countryId);
    labels.push(team ? team.name : item.countryId);
    dataValues.push(item.votes);
    
    // Gradien warna bar (emas untuk ranking 1, biru untuk lainnya)
    if (idx === 0) bgColors.push('rgba(212, 175, 55, 0.85)'); // Gold
    else if (idx === 1) bgColors.push('rgba(0, 168, 107, 0.85)'); // Green
    else bgColors.push('rgba(15, 44, 89, 0.85)'); // Deep Blue
  });

  // Bersihkan grafik lama jika ada
  if (championChartInstance) {
    championChartInstance.destroy();
  }

  const ctx = canvas.getContext('2d');
  
  const isLight = document.body.classList.contains('light-theme');
  const textColor = isLight ? '#0f172a' : '#f8fafc';
  const gridColor = isLight ? 'rgba(15, 44, 89, 0.1)' : 'rgba(255, 255, 255, 0.05)';

  championChartInstance = new window.Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Jumlah Voting',
        data: dataValues,
        backgroundColor: bgColors,
        borderColor: isLight ? '#0f2c59' : '#d4af37',
        borderWidth: 1,
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: isLight ? 'rgba(255,255,255,0.9)' : 'rgba(9,14,26,0.9)',
          titleColor: isLight ? '#000' : '#fff',
          bodyColor: isLight ? '#000' : '#fff',
          borderColor: '#d4af37',
          borderWidth: 1
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: { color: gridColor },
          ticks: { color: textColor, stepSize: 1 }
        },
        x: {
          grid: { display: false },
          ticks: { color: textColor }
        }
      }
    }
  });
}

// 3. Pie Chart: Pembagian Akurasi Tebak Skor
function renderPredictionAccuracyChart() {
  const canvas = document.getElementById('chart-predictions-breakdown');
  if (!canvas) return;

  if (typeof window.Chart === 'undefined') return;

  const predictions = window.getPredictions();
  let exactCount = 0;
  let winnerCount = 0;
  let wrongCount = 0;
  let pendingCount = 0;

  predictions.forEach(pred => {
    const match = window.matches.find(m => m.id === pred.matchId);
    if (!match) return;

    if (match.status !== 'Selesai') {
      pendingCount++;
      return;
    }

    const actualA = match.actualScoreA;
    const actualB = match.actualScoreB;
    const predA = pred.scoreA;
    const predB = pred.scoreB;

    if (predA === actualA && predB === actualB) {
      exactCount++;
    } else {
      const actualWinner = actualA > actualB ? 'A' : (actualA < actualB ? 'B' : 'Draw');
      const predWinner = predA > predB ? 'A' : (predA < predB ? 'B' : 'Draw');
      
      if (actualWinner === predWinner) {
        winnerCount++;
      } else {
        wrongCount++;
      }
    }
  });

  const totalEvaluated = exactCount + winnerCount + wrongCount;

  // Jika belum ada prediksi yang selesai di-evaluasi, tampilkan placeholder chart kosong
  const labels = totalEvaluated === 0 ? ['Belum Ada Hasil Match'] : ['Skor Tepat (10 Poin)', 'Pemenang Tepat (5 Poin)', 'Salah Prediksi (0 Poin)'];
  const dataValues = totalEvaluated === 0 ? [100] : [exactCount, winnerCount, wrongCount];
  const bgColors = totalEvaluated === 0 
    ? ['rgba(148, 163, 184, 0.2)'] 
    : ['rgba(0, 168, 107, 0.85)', 'rgba(212, 175, 55, 0.85)', 'rgba(225, 29, 72, 0.85)']; // Green, Gold, Red

  if (accuracyChartInstance) {
    accuracyChartInstance.destroy();
  }

  const ctx = canvas.getContext('2d');
  const isLight = document.body.classList.contains('light-theme');
  const textColor = isLight ? '#0f172a' : '#f8fafc';

  accuracyChartInstance = new window.Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: dataValues,
        backgroundColor: bgColors,
        borderWidth: 2,
        borderColor: isLight ? '#ffffff' : '#0e172a'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: textColor, boxWidth: 12, font: { family: 'Outfit' } }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              if (totalEvaluated === 0) return 'Belum ada tebakan yang selesai dievaluasi.';
              const val = context.raw;
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const percentage = Math.round((val / total) * 100);
              return `${context.label}: ${val} (${percentage}%)`;
            }
          }
        }
      },
      cutout: '65%'
    }
  });
}
