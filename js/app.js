// Main App Shell Controller (app.js)
// Mengatur SPA routing, countdown timer, live clock, audio synthesizer,
// form tebak skor & juara dunia, reset data, dark mode, dan memanggil modul pendukung.
// Menggunakan variabel global window agar kompatibel dibuka langsung via file://

// State global app
let currentPredictionsPage = 1;
const predictionsPerPage = 5;
let filteredPredictions = [];
let editPredictionId = null; // ID jika sedang mengedit prediksi

// Web Audio API Synthesizer (Stadium Ambient Music)
let audioCtx = null;
let ambientNodes = []; // Array oscillator/gain nodes
let isMusicPlaying = false;

// --------------------------------------------------------------------------
// INITIALIZATION
// --------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  // 1. Seed data awal jika masih kosong
  window.seedInitialData();

  // 2. Sembunyikan Loading Screen setelah aset termuat
  setTimeout(() => {
    const loader = document.getElementById('loading-screen');
    if (loader) {
      loader.style.opacity = '0';
      loader.style.visibility = 'hidden';
    }
  }, 800);

  // 3. Jalankan Clocks & Timers
  initClocks();

  // 4. Inisialisasi SPA Views Router
  initNavigation();

  // 5. Inisialisasi Modul-Modul Halaman
  window.initBracketPage();
  window.initLeaderboardPage();
  window.initStatsDashboard();
  window.initAiPage();
  
  // 6. Inisialisasi Halaman Jadwal & Tebak Skor
  renderSchedulePage();
  populateMatchesDropdown();
  populateChampionsDropdown();
  renderPredictionsTable();
  renderChampionsCards();

  // 7. Setup Custom Event Listeners
  setupFormEventListeners();
  setupGlobalActions();
  setupThemeMusicToggles();
});

// --------------------------------------------------------------------------
// CLOCK & COUNTDOWN TIMER
// --------------------------------------------------------------------------

function initClocks() {
  const clockElement = document.getElementById('live-digital-clock');
  if (!clockElement) return;
  
  // Real-time Clock
  setInterval(() => {
    const now = new Date();
    clockElement.innerHTML = `<i class="bi bi-clock-fill me-2"></i> ${now.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} - ${now.toLocaleTimeString('id-ID')}`;
  }, 1000);

  // Countdown ke Final Piala Dunia (19 Juli 2026)
  const finalDate = new Date('2026-07-19T20:00:00Z').getTime();

  setInterval(() => {
    const now = new Date().getTime();
    const diff = finalDate - now;

    const daysEl = document.getElementById('cd-days');
    if (!daysEl) return;

    if (diff < 0) {
      document.getElementById('countdown-timer').innerHTML = '<div class="fs-4 text-warning">FINAL PIALA DUNIA 2026 SEDANG BERLANGSUNG! 🏆</div>';
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    daysEl.textContent = String(days).padStart(2, '0');
    document.getElementById('cd-hours').textContent = String(hours).padStart(2, '0');
    document.getElementById('cd-minutes').textContent = String(minutes).padStart(2, '0');
    document.getElementById('cd-seconds').textContent = String(seconds).padStart(2, '0');
  }, 1000);
}

// --------------------------------------------------------------------------
// SPA ROUTER (NAVIGATION)
// --------------------------------------------------------------------------

function initNavigation() {
  const navLinks = document.querySelectorAll('.nav-link, .nav-btn-action');
  const sections = document.querySelectorAll('.page-section');

  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = link.getAttribute('data-target');

      if (!targetId) return;

      // Hapus kelas aktif dari link & seksi lainnya
      navLinks.forEach(l => l.classList.remove('active'));
      sections.forEach(s => s.classList.remove('active'));

      // Aktifkan seksi target
      const targetSection = document.getElementById(targetId);
      if (targetSection) {
        targetSection.classList.add('active');
      }

      // Aktifkan link navbar pendukung
      const correspondingNav = document.querySelector(`.navbar-nav .nav-link[data-target="${targetId}"]`);
      if (correspondingNav) {
        correspondingNav.classList.add('active');
      }

      // Reset form edit tebak skor jika user berpindah halaman
      if (targetId !== 'page-tebakskor') {
        cancelEditPrediction();
      }

      // Re-init data stats dashboard jika berpindah ke halaman Statistik
      if (targetId === 'page-statistik') {
        window.initStatsDashboard();
      }

      // Auto-close navbar di mobile view
      const navbarCollapse = document.getElementById('navbarNav');
      if (navbarCollapse.classList.contains('show')) {
        const bsCollapse = bootstrap.Collapse.getInstance(navbarCollapse);
        if (bsCollapse) bsCollapse.hide();
      }

      // Scroll ke atas halaman
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

// --------------------------------------------------------------------------
// HALAMAN JADWAL (SCHEDULE)
// --------------------------------------------------------------------------

function renderSchedulePage() {
  const container = document.getElementById('schedule-cards-container');
  if (!container) return;

  container.innerHTML = '';

  window.matches.forEach(match => {
    const teamA = window.getTeamById(match.teamA);
    const teamB = window.getTeamById(match.teamB);

    const card = document.createElement('div');
    card.className = 'col-md-6 col-lg-4 mb-4';

    // Status Badge & Skor
    const isFinished = match.status === 'Selesai';
    const statusClass = isFinished ? 'status-finished' : 'status-upcoming';
    const scoreText = isFinished ? `${match.actualScoreA} - ${match.actualScoreB}` : 'VS';

    card.innerHTML = `
      <div class="glass-card match-card h-100 animate__animated animate__fadeIn">
        <div class="match-details">
          <div class="d-flex justify-content-between align-items-center">
            <span>Match ${match.id}</span>
            <span class="match-status-badge ${statusClass}">${match.status}</span>
          </div>
          <div class="mt-2 text-start">
            <i class="bi bi-calendar3 me-1 text-warning"></i> ${new Date(match.date).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })}
            <i class="bi bi-clock me-1 ms-2 text-warning"></i> ${match.time}
          </div>
          <div class="text-start mt-1">
            <i class="bi bi-geo-alt me-1 text-warning"></i> ${match.stadium}, ${match.city}
          </div>
        </div>

        <div class="match-teams-row">
          <div class="match-team">
            <img src="https://flagcdn.com/w80/${teamA.flag}.png" alt="${teamA.name}" class="team-flag-img">
            <div class="team-name-lbl">${teamA.name}</div>
          </div>
          <div class="match-vs-lbl">${scoreText}</div>
          <div class="match-team">
            <img src="https://flagcdn.com/w80/${teamB.flag}.png" alt="${teamB.name}" class="team-flag-img">
            <div class="team-name-lbl">${teamB.name}</div>
          </div>
        </div>

        <div class="text-center mt-3">
          <button class="btn btn-gold btn-sm w-100 btn-predict-match" data-match-id="${match.id}">
            <i class="bi bi-pencil-square"></i> Prediksi Skor
          </button>
        </div>
      </div>
    `;

    // Event prediksi langsung dari jadwal
    card.querySelector('.btn-predict-match').addEventListener('click', () => {
      // Buka halaman Tebak Skor
      document.querySelector('[data-target="page-tebakskor"]').click();
      
      // Pilih pertandingan di dropdown
      const select = document.getElementById('pred-match-id');
      if (select) {
        select.value = match.id;
      }
    });

    container.appendChild(card);
  });
}

// --------------------------------------------------------------------------
// HALAMAN TEBAK SKOR (PREDICTIONS CRUD)
// --------------------------------------------------------------------------

function populateMatchesDropdown() {
  const select = document.getElementById('pred-match-id');
  const filterSelect = document.getElementById('filter-match');
  if (!select) return;

  // Dropdown Input Form
  select.innerHTML = '<option value="">-- Pilih Pertandingan --</option>';
  // Dropdown Filter Tabel
  filterSelect.innerHTML = '<option value="">Semua Pertandingan</option>';

  window.matches.forEach(m => {
    const teamA = window.getTeamById(m.teamA);
    const teamB = window.getTeamById(m.teamB);
    const text = `${m.id}: ${teamA.name} vs ${teamB.name} (${m.status})`;

    const opt1 = document.createElement('option');
    opt1.value = m.id;
    opt1.textContent = text;
    select.appendChild(opt1);

    const opt2 = document.createElement('option');
    opt2.value = m.id;
    opt2.textContent = text;
    filterSelect.appendChild(opt2);
  });
}

function setupFormEventListeners() {
  const form = document.getElementById('form-tebakskor');
  
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const name = document.getElementById('pred-participant-name').value.trim();
      const matchId = document.getElementById('pred-match-id').value;
      const scoreA = document.getElementById('pred-score-a').value;
      const scoreB = document.getElementById('pred-score-b').value;

      if (!name || !matchId || scoreA === '' || scoreB === '') {
        window.showToast('Peringatan', 'Silakan lengkapi seluruh formulir!', 'bg-warning');
        return;
      }

      try {
        window.savePrediction(name, matchId, scoreA, scoreB, editPredictionId);
        
        if (editPredictionId) {
          window.showToast('Sukses', 'Prediksi skor berhasil diperbarui!', 'bg-success');
          cancelEditPrediction();
        } else {
          window.showToast('Sukses', 'Prediksi skor Anda berhasil disimpan!', 'bg-success');
        }

        form.reset();
        
        // Refresh Tampilan Terkait
        renderPredictionsTable();
        window.renderLeaderboard();
        window.initStatsDashboard();
        
        // Refresh dropdown bracket jika ada
        window.populateBracketParticipantsList();
      } catch (err) {
        window.showToast('Gagal Menyimpan', err.message, 'bg-danger');
      }
    });
  }

  // Cancel Edit Button
  const btnCancel = document.getElementById('btn-cancel-edit');
  if (btnCancel) {
    btnCancel.addEventListener('click', cancelEditPrediction);
  }
}

// Render Tabel Riwayat Tebakan
function renderPredictionsTable() {
  const tableBody = document.getElementById('predictions-table-body');
  if (!tableBody) return;

  const searchVal = document.getElementById('search-participant').value.trim();
  const filterMatchVal = document.getElementById('filter-match').value;
  const sortVal = document.getElementById('sort-predictions').value;

  const predictions = window.getPredictions();

  // 1. Filter
  filteredPredictions = predictions.filter(p => {
    const match = window.matches.find(m => m.id === p.matchId);
    const teamA = match ? window.getTeamById(match.teamA)?.name : '';
    const teamB = match ? window.getTeamById(match.teamB)?.name : '';
    
    const matchesSearch = p.participantName.toLowerCase().includes(searchVal.toLowerCase()) || 
                          teamA.toLowerCase().includes(searchVal.toLowerCase()) || 
                          teamB.toLowerCase().includes(searchVal.toLowerCase());
    
    const matchesFilter = !filterMatchVal || p.matchId === filterMatchVal;

    return matchesSearch && matchesFilter;
  });

  // 2. Sorting
  filteredPredictions.sort((a, b) => {
    if (sortVal === 'date-desc') {
      return new Date(b.date) - new Date(a.date);
    } else if (sortVal === 'date-asc') {
      return new Date(a.date) - new Date(b.date);
    } else if (sortVal === 'name-asc') {
      return a.participantName.localeCompare(b.participantName);
    } else if (sortVal === 'name-desc') {
      return b.participantName.localeCompare(a.participantName);
    }
    return 0;
  });

  // 3. Paginate
  const totalItems = filteredPredictions.length;
  const totalPages = Math.ceil(totalItems / predictionsPerPage);
  
  if (currentPredictionsPage > totalPages) currentPredictionsPage = Math.max(1, totalPages);
  
  const startIndex = (currentPredictionsPage - 1) * predictionsPerPage;
  const paginatedItems = filteredPredictions.slice(startIndex, startIndex + predictionsPerPage);

  // Render rows
  tableBody.innerHTML = '';

  if (paginatedItems.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-4">Belum ada tebakan skor yang terdaftar.</td></tr>`;
    updatePaginationControls(0, 0);
    return;
  }

  paginatedItems.forEach((p, index) => {
    const match = window.matches.find(m => m.id === p.matchId);
    const teamA = window.getTeamById(match.teamA);
    const teamB = window.getTeamById(match.teamB);
    const scoreEval = evaluatePredictionPointsText(p, match);

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${startIndex + index + 1}</td>
      <td class="fw-bold">${p.participantName}</td>
      <td>
        <div class="d-flex align-items-center gap-2">
          <img src="https://flagcdn.com/w40/${teamA.flag}.png" style="width: 24px;" class="border" alt="${teamA.name}">
          <span>${teamA.name}</span>
          <span class="fw-bold px-1 text-warning">${p.scoreA} - ${p.scoreB}</span>
          <span>${teamB.name}</span>
          <img src="https://flagcdn.com/w40/${teamB.flag}.png" style="width: 24px;" class="border" alt="${teamB.name}">
        </div>
        <div class="small text-muted mt-1">Match ${match.id} (${match.stadium})</div>
      </td>
      <td>${scoreEval}</td>
      <td class="small text-muted">${new Date(p.date).toLocaleString('id-ID')}</td>
      <td>
        <button class="btn btn-sm btn-outline-info me-1 btn-edit-pred" data-id="${p.id}"><i class="bi bi-pencil"></i></button>
        <button class="btn btn-sm btn-outline-danger btn-delete-pred" data-id="${p.id}"><i class="bi bi-trash"></i></button>
      </td>
    `;

    // Action listener edit
    tr.querySelector('.btn-edit-pred').addEventListener('click', () => startEditPrediction(p));
    // Action listener delete
    tr.querySelector('.btn-delete-pred').addEventListener('click', () => {
      const confirmDeleteModal = new bootstrap.Modal(document.getElementById('confirmDeleteModal'));
      const btnConfirmDelete = document.getElementById('btn-confirm-delete-action');
      
      btnConfirmDelete.onclick = () => {
        window.deletePrediction(p.id);
        renderPredictionsTable();
        window.renderLeaderboard();
        window.initStatsDashboard();
        window.showToast('Sukses', 'Prediksi skor berhasil dihapus!', 'bg-success');
        confirmDeleteModal.hide();
      };
      
      confirmDeleteModal.show();
    });

    tableBody.appendChild(tr);
  });

  updatePaginationControls(currentPredictionsPage, totalPages);
}

// Menghitung status poin teks untuk tabel
function evaluatePredictionPointsText(pred, match) {
  if (match.status !== 'Selesai') {
    return `<span class="badge bg-secondary">Menunggu Match</span>`;
  }
  
  const actualA = match.actualScoreA;
  const actualB = match.actualScoreB;
  const predA = pred.scoreA;
  const predB = pred.scoreB;

  if (predA === actualA && predB === actualB) {
    return `<span class="badge bg-success" title="Skor Tepat">+10 Poin (Skor Tepat)</span>`;
  } else {
    const actualWinner = actualA > actualB ? 'A' : (actualA < actualB ? 'B' : 'Draw');
    const predWinner = predA > predB ? 'A' : (predA < predB ? 'B' : 'Draw');
    
    if (actualWinner === predWinner) {
      return `<span class="badge bg-primary" title="Pemenang Tepat">+5 Poin (Menang/Seri Tepat)</span>`;
    }
  }
  return `<span class="badge bg-danger">0 Poin (Salah Tebak)</span>`;
}

// Fungsi Edit Prediksi
function startEditPrediction(pred) {
  editPredictionId = pred.id;
  
  document.getElementById('pred-participant-name').value = pred.participantName;
  document.getElementById('pred-participant-name').disabled = true; // Lock nama untuk konsistensi poin
  document.getElementById('pred-match-id').value = pred.matchId;
  document.getElementById('pred-score-a').value = pred.scoreA;
  document.getElementById('pred-score-b').value = pred.scoreB;

  document.getElementById('btn-save-pred-text').textContent = 'Perbarui Prediksi';
  document.getElementById('btn-cancel-edit').classList.remove('d-none');

  // Scroll ke form tebak skor
  document.getElementById('form-tebakskor').scrollIntoView({ behavior: 'smooth' });
}

function cancelEditPrediction() {
  editPredictionId = null;
  const nameField = document.getElementById('pred-participant-name');
  if (nameField) {
    nameField.disabled = false;
    document.getElementById('form-tebakskor').reset();
    document.getElementById('btn-save-pred-text').textContent = 'Simpan Prediksi';
    document.getElementById('btn-cancel-edit').classList.add('d-none');
  }
}

// Update Kontrol Pagination
function updatePaginationControls(currentPage, totalPages) {
  const container = document.getElementById('predictions-pagination');
  if (!container) return;

  container.innerHTML = '';

  if (totalPages <= 1) return;

  // Prev Button
  const prevLi = document.createElement('li');
  prevLi.className = `page-item ${currentPage === 1 ? 'disabled' : ''}`;
  prevLi.innerHTML = `<a class="page-link" href="#" aria-label="Previous"><span aria-hidden="true">&laquo;</span></a>`;
  prevLi.addEventListener('click', (e) => {
    e.preventDefault();
    if (currentPage > 1) {
      currentPredictionsPage--;
      renderPredictionsTable();
    }
  });
  container.appendChild(prevLi);

  // Page Numbers
  for (let i = 1; i <= totalPages; i++) {
    const li = document.createElement('li');
    li.className = `page-item ${currentPage === i ? 'active' : ''}`;
    li.innerHTML = `<a class="page-link" href="#">${i}</a>`;
    li.addEventListener('click', (e) => {
      e.preventDefault();
      currentPredictionsPage = i;
      renderPredictionsTable();
    });
    container.appendChild(li);
  }

  // Next Button
  const nextLi = document.createElement('li');
  nextLi.className = `page-item ${currentPage === totalPages ? 'disabled' : ''}`;
  nextLi.innerHTML = `<a class="page-link" href="#" aria-label="Next"><span aria-hidden="true">&raquo;</span></a>`;
  nextLi.addEventListener('click', (e) => {
    e.preventDefault();
    if (currentPage < totalPages) {
      currentPredictionsPage++;
      renderPredictionsTable();
    }
  });
  container.appendChild(nextLi);
}

// --------------------------------------------------------------------------
// HALAMAN JUARA DUNIA (WORLD CHAMPION CRUD)
// --------------------------------------------------------------------------

function populateChampionsDropdown() {
  const select = document.getElementById('champ-country-id');
  if (!select) return;

  const sortedTeams = [...window.teams].sort((a, b) => a.name.localeCompare(b.name));
  
  select.innerHTML = '<option value="">-- Pilih Negara Juara --</option>';
  sortedTeams.forEach(team => {
    const opt = document.createElement('option');
    opt.value = team.id;
    opt.textContent = `${team.name} (Rank FIFA: ${team.rank})`;
    select.appendChild(opt);
  });
}

function renderChampionsCards() {
  const container = document.getElementById('champion-cards-container');
  if (!container) return;

  container.innerHTML = '';
  
  const champions = window.getChampions();

  if (champions.length === 0) {
    container.innerHTML = `
      <div class="col-12 text-center text-muted py-5">
        <i class="bi bi-emoji-neutral fs-1 d-block mb-2 text-warning"></i>
        Belum ada prediksi Juara Dunia yang dibuat.
      </div>
    `;
    return;
  }

  champions.forEach(c => {
    const team = window.getTeamById(c.countryId);
    if (!team) return;

    const col = document.createElement('div');
    col.className = 'col-sm-6 col-md-4 col-lg-3 mb-4';
    col.innerHTML = `
      <div class="glass-card champion-card h-100 text-center p-3 animate__animated animate__fadeIn">
        <button class="btn-close float-end btn-delete-champion text-danger" style="font-size: 0.8rem;" data-id="${c.id}"></button>
        <i class="bi bi-award-fill text-warning fs-3 mb-1"></i>
        <div class="fw-bold mb-2 text-white">${c.name}</div>
        <img src="https://flagcdn.com/w80/${team.flag}.png" alt="${team.name}" class="d-block mx-auto mb-2 border rounded shadow-sm" style="width: 50px; height: auto;">
        <h5 class="fw-bold text-warning mb-1">${team.name}</h5>
        <div class="small text-muted mt-1">Submitted: ${new Date(c.date).toLocaleDateString('id-ID')}</div>
      </div>
    `;

    // Action listener delete champion
    col.querySelector('.btn-delete-champion').addEventListener('click', () => {
      const confirmDeleteModal = new bootstrap.Modal(document.getElementById('confirmDeleteModal'));
      const btnConfirmDelete = document.getElementById('btn-confirm-delete-action');

      btnConfirmDelete.onclick = () => {
        window.deleteChampion(c.id);
        renderChampionsCards();
        window.renderLeaderboard();
        window.initStatsDashboard();
        window.showToast('Sukses', 'Prediksi Juara Dunia berhasil dihapus!', 'bg-success');
        confirmDeleteModal.hide();
      };
      
      confirmDeleteModal.show();
    });

    container.appendChild(col);
  });
}

// --------------------------------------------------------------------------
// THEME & MUSIC TOGGLES (DARK/LIGHT MODE & WEB AUDIO SYNTH)
// --------------------------------------------------------------------------

function setupThemeMusicToggles() {
  const themeToggle = document.getElementById('theme-toggle-btn');
  const musicToggle = document.getElementById('music-toggle-btn');

  // A. Dark/Light Mode
  const settings = JSON.parse(localStorage.getItem('fifa2026_settings') || '{}');
  if (settings.theme === 'light') {
    document.body.classList.add('light-theme');
    themeToggle.innerHTML = '<i class="bi bi-moon-fill"></i>';
  }

  themeToggle.addEventListener('click', () => {
    const isLight = document.body.classList.toggle('light-theme');
    themeToggle.innerHTML = isLight ? '<i class="bi bi-moon-fill"></i>' : '<i class="bi bi-sun-fill"></i>';
    
    // Simpan ke local storage
    const currentSettings = JSON.parse(localStorage.getItem('fifa2026_settings') || '{}');
    currentSettings.theme = isLight ? 'light' : 'dark';
    localStorage.setItem('fifa2026_settings', JSON.stringify(currentSettings));
    
    // Refresh stats charts untuk menyesuaikan skema warna teks
    window.initStatsDashboard();
    
    // Redraw bracket visual
    window.renderBracketVisual();
    
    window.showToast('Tema Diubah', `Tema diganti menjadi mode ${isLight ? 'Terang' : 'Gelap'}.`, 'bg-info');
  });

  // B. Web Audio Synthesizer (Lounge Background Music)
  musicToggle.addEventListener('click', () => {
    if (isMusicPlaying) {
      // Matikan musik
      stopAmbientMusic();
      musicToggle.innerHTML = '<i class="bi bi-volume-mute-fill"></i>';
      window.showToast('Musik Mati', 'Musik latar dinonaktifkan.', 'bg-info');
    } else {
      // Jalankan musik
      startAmbientMusic();
      musicToggle.innerHTML = '<i class="bi bi-volume-up-fill text-warning"></i>';
      window.showToast('Musik Aktif', 'Memutar synthesizer musik latar premium FIFA.', 'bg-success');
    }
    isMusicPlaying = !isMusicPlaying;
  });
}

// Menjalankan Synthesizer Musik Latar Premium via Web Audio API (gentle chord pad)
function startAmbientMusic() {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const chordBaseFreqs = [174.61, 196.00, 220.00, 261.63];
    let chordIdx = 0;

    const masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.04, audioCtx.currentTime);
    masterGain.connect(audioCtx.destination);
    
    const biquadFilter = audioCtx.createBiquadFilter();
    biquadFilter.type = 'lowpass';
    biquadFilter.frequency.setValueAtTime(450, audioCtx.currentTime);
    biquadFilter.connect(masterGain);

    ambientNodes.push(masterGain);
    ambientNodes.push(biquadFilter);

    // Generator Node
    function playChord() {
      if (!isMusicPlaying) return;

      const baseFreq = chordBaseFreqs[chordIdx];
      const oscillators = [];

      let freqs = [baseFreq, baseFreq * 1.25, baseFreq * 1.5]; // Major chord default ratios
      if (chordIdx === 2) {
        freqs = [baseFreq, baseFreq * 1.2, baseFreq * 1.5]; // Minor chord ratio for Am
      }

      const chordGain = audioCtx.createGain();
      chordGain.gain.setValueAtTime(0, audioCtx.currentTime);
      chordGain.gain.linearRampToValueAtTime(0.8, audioCtx.currentTime + 3);
      chordGain.gain.setValueAtTime(0.8, audioCtx.currentTime + 9);
      chordGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 12);
      chordGain.connect(biquadFilter);

      freqs.forEach(freq => {
        const osc = audioCtx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        osc.connect(chordGain);
        osc.start();
        oscillators.push(osc);
      });

      // Stop oscillators setelah fade-out selesai
      setTimeout(() => {
        oscillators.forEach(osc => {
          try { osc.stop(); } catch(e) {}
        });
      }, 12000);

      // Pindah ke chord berikutnya setiap 10 detik
      chordIdx = (chordIdx + 1) % chordBaseFreqs.length;
      
      const timerId = setTimeout(playChord, 10000);
      ambientNodes.push({ stop: () => clearTimeout(timerId) });
    }

    playChord();

  } catch (e) {
    console.error('Gagal menjalankan Web Audio API:', e);
  }
}

function stopAmbientMusic() {
  ambientNodes.forEach(node => {
    try {
      if (node.stop) {
        node.stop();
      } else {
        node.disconnect();
      }
    } catch(e) {}
  });
  ambientNodes = [];
}

// --------------------------------------------------------------------------
// GLOBAL ACTIONS (RESET, EXPORTS, MODALS)
// --------------------------------------------------------------------------

function setupGlobalActions() {
  // A. Filter & Sort Tebak Skor Page
  const inputs = ['search-participant', 'filter-match', 'sort-predictions'];
  inputs.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', () => {
        currentPredictionsPage = 1;
        renderPredictionsTable();
      });
    }
  });

  // B. Submit Juara Dunia Form
  const champForm = document.getElementById('form-juara-dunia');
  if (champForm) {
    champForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const name = document.getElementById('champ-participant-name').value.trim();
      const countryId = document.getElementById('champ-country-id').value;

      if (!name || !countryId) {
        window.showToast('Peringatan', 'Silakan lengkapi formulir Juara Dunia!', 'bg-warning');
        return;
      }

      window.saveChampion(name, countryId);
      window.showToast('Sukses', `Prediksi Juara Dunia untuk "${name}" berhasil disimpan!`, 'bg-success');
      
      champForm.reset();
      renderChampionsCards();
      window.renderLeaderboard();
      window.initStatsDashboard();
      
      // Update dropdown bracket jika ada
      window.populateBracketParticipantsList();
    });
  }

  // C. Reset All Data Button
  const btnReset = document.getElementById('btn-reset-data');
  if (btnReset) {
    btnReset.addEventListener('click', () => {
      const confirmResetModal = new bootstrap.Modal(document.getElementById('confirmResetModal'));
      const btnConfirmReset = document.getElementById('btn-confirm-reset-action');

      btnConfirmReset.onclick = () => {
        window.resetAllData();
        
        // Refresh All Views
        renderSchedulePage();
        populateMatchesDropdown();
        populateChampionsDropdown();
        renderPredictionsTable();
        renderChampionsCards();
        window.initBracketPage(); // Reset bracket & lists
        window.renderLeaderboard();
        window.initStatsDashboard();

        window.showToast('Sukses', 'Seluruh data prediksi telah di-reset ke default!', 'bg-success');
        confirmResetModal.hide();
      };
      
      confirmResetModal.show();
    });
  }

  // D. Export ke Excel
  const btnExcel = document.getElementById('btn-export-excel');
  if (btnExcel) {
    btnExcel.addEventListener('click', () => {
      window.exportToExcel();
      window.showToast('Unduhan Mulai', 'Data prediksi diexport ke format Excel.', 'bg-success');
    });
  }

  // E. Export ke PDF
  const btnPDF = document.getElementById('btn-export-pdf');
  if (btnPDF) {
    btnPDF.addEventListener('click', () => {
      window.exportToPDF();
      window.showToast('Unduhan Mulai', 'Laporan Leaderboard PDF sedang dibuat.', 'bg-success');
    });
  }

  // F. Back to Top Button
  const backToTopBtn = document.getElementById('back-to-top');
  if (backToTopBtn) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 300) {
        backToTopBtn.classList.add('show');
      } else {
        backToTopBtn.classList.remove('show');
      }
    });

    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

// --------------------------------------------------------------------------
// TOAST NOTIFICATIONS UTILITY
// --------------------------------------------------------------------------

window.showToast = function(title, message, bgClass = 'bg-info') {
  const toastContainer = document.getElementById('toast-container-custom');
  if (!toastContainer) return;

  const id = 'toast-' + Date.now();
  const toastHtml = `
    <div id="${id}" class="toast toast-custom hide text-white" role="alert" aria-live="assertive" aria-atomic="true">
      <div class="toast-header text-white">
        <i class="bi bi-bell-fill me-2 text-warning"></i>
        <strong class="me-auto">${title}</strong>
        <small class="text-muted">Baru saja</small>
        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>
      <div class="toast-body ${bgClass} bg-opacity-25 fw-semibold">
        ${message}
      </div>
    </div>
  `;

  // Append new toast to container
  toastContainer.insertAdjacentHTML('beforeend', toastHtml);

  // Trigger Bootstrap Toast Show
  const toastElement = document.getElementById(id);
  const bsToast = new bootstrap.Toast(toastElement, { delay: 4000 });
  bsToast.show();

  // Bersihkan DOM setelah toast disembunyikan
  toastElement.addEventListener('hidden.bs.toast', () => {
    toastElement.remove();
  });
};
