// Leaderboard View Controller
// Merender tabel peringkat peserta berdasarkan kalkulasi poin dari storage
// Menggunakan variabel global window agar kompatibel dibuka langsung via file://

// Render Tabel Leaderboard Utama
window.renderLeaderboard = function(searchQuery = '') {
  const tableBody = document.getElementById('leaderboard-table-body');
  if (!tableBody) return;

  tableBody.innerHTML = '';
  
  // Ambil data leaderboard yang sudah diurutkan berdasarkan poin
  const leaderboardData = window.calculateLeaderboard();

  // Filter berdasarkan nama jika ada input search
  const filteredData = leaderboardData.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (filteredData.length === 0) {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td colspan="7" class="text-center text-muted py-4">
        <i class="bi bi-person-x fs-2 d-block mb-2"></i>
        Tidak ada data peserta ditemukan.
      </td>
    `;
    tableBody.appendChild(row);
    return;
  }

  // Render baris data
  filteredData.forEach((player, index) => {
    const row = document.createElement('tr');
    
    // Terapkan styling khusus untuk juara 1 (glowing gold)
    if (index === 0 && searchQuery === '') {
      row.className = 'leaderboard-rank-1';
    }

    // Badge Rank (1, 2, 3 mendapat warna khusus)
    let rankBadgeClass = 'rank-other';
    let rankContent = index + 1;
    if (index === 0) {
      rankBadgeClass = 'rank-1';
      rankContent = '<i class="bi bi-trophy-fill text-dark"></i>';
    } else if (index === 1) {
      rankBadgeClass = 'rank-2';
    } else if (index === 2) {
      rankBadgeClass = 'rank-3';
    }

    // Nama Negara Prediksi Juara beserta Bendera
    let champPickHtml = '-';
    if (player.championPick && player.championPick !== '-') {
      const team = window.getTeamById(player.championPick);
      if (team) {
        champPickHtml = `
          <div class="d-inline-flex align-items-center gap-2">
            <img src="https://flagcdn.com/w40/${team.flag}.png" alt="${team.name}" class="rounded border" style="width: 24px; height: auto;">
            <span>${team.name}</span>
          </div>
        `;
      }
    }

    row.innerHTML = `
      <td>
        <span class="rank-badge ${rankBadgeClass}">${rankContent}</span>
      </td>
      <td class="fw-bold">${player.name}</td>
      <td>
        <span class="badge bg-secondary px-3 py-2 fs-6">${player.scorePoints}</span>
      </td>
      <td>
        <span class="badge bg-secondary px-3 py-2 fs-6">${player.championPoints}</span>
      </td>
      <td>
        <span class="badge bg-success px-3 py-2 fs-6 fw-bold">${player.totalPoints}</span>
      </td>
      <td class="text-center">
        <span class="text-success fw-bold">${player.exactScoresCount}</span> / 
        <span class="text-info fw-bold">${player.correctWinnersCount}</span>
      </td>
      <td>${champPickHtml}</td>
    `;

    tableBody.appendChild(row);
  });
};

// Inisialisasi Event Pencarian Leaderboard
window.initLeaderboardPage = function() {
  const searchInput = document.getElementById('leaderboard-search');
  
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      window.renderLeaderboard(e.target.value.trim());
    });
  }

  // Tampilkan data awal
  window.renderLeaderboard();
  
  // Set global handler agar bisa dipanggil saat modul lain menambah/mengedit data
  window.refreshLeaderboardView = () => {
    window.renderLeaderboard(searchInput ? searchInput.value.trim() : '');
  };
};
