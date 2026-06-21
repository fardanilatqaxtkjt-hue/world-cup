// Tournament Bracket Controller
// Mengelola tampilan visual bracket, dropdown pemenang, propagasi ronde berikutnya,
// progress pengisian, dan penyimpanan bracket per peserta ke LocalStorage.
// Menggunakan variabel global window agar kompatibel dibuka langsung via file://

// State Bracket aktif
let activeBracket = {
  participantName: '',
  winners: {
    r16: {},   // { 'R16-1': 'ARG', ... }
    qf: {},    // { 'QF-1': 'ARG', ... }
    sf: {},    // { 'SF-1': 'ARG', ... }
    final: ''  // ID tim pemenang final
  }
};

// Hubungan aliran bracket (Source Match -> Target Match & Posisi)
const BRACKET_FLOW = {
  // R16 -> QF
  'R16-1': { target: 'QF-1', slot: 'teamA' },
  'R16-2': { target: 'QF-1', slot: 'teamB' },
  'R16-3': { target: 'QF-2', slot: 'teamA' },
  'R16-4': { target: 'QF-2', slot: 'teamB' },
  'R16-5': { target: 'QF-3', slot: 'teamA' },
  'R16-6': { target: 'QF-3', slot: 'teamB' },
  'R16-7': { target: 'QF-4', slot: 'teamA' },
  'R16-8': { target: 'QF-4', slot: 'teamB' },

  // QF -> SF
  'QF-1': { target: 'SF-1', slot: 'teamA' },
  'QF-2': { target: 'SF-1', slot: 'teamB' },
  'QF-3': { target: 'SF-2', slot: 'teamA' },
  'QF-4': { target: 'SF-2', slot: 'teamB' },

  // SF -> Final
  'SF-1': { target: 'F-1', slot: 'teamA' },
  'SF-2': { target: 'F-1', slot: 'teamB' },

  // Final -> Juara
  'F-1': { target: 'CHAMPION', slot: 'winner' }
};

// Inisialisasi halaman Bracket
window.initBracketPage = function() {
  const nameInput = document.getElementById('bracket-participant-name');
  const saveBtn = document.getElementById('btn-save-bracket');
  const searchInput = document.getElementById('bracket-search-name');

  if (!nameInput || !saveBtn) return;

  // Event Listener: input nama peserta untuk load data yang sudah disimpan
  nameInput.addEventListener('input', (e) => {
    const name = e.target.value.trim();
    if (name) {
      loadUserBracket(name);
    } else {
      resetActiveBracketState();
      window.renderBracketVisual();
    }
  });

  // Event Listener: Simpan Bracket ke Local Storage
  saveBtn.addEventListener('click', () => {
    const name = nameInput.value.trim();
    if (!name) {
      window.showToast('Error', 'Silakan masukkan nama peserta terlebih dahulu.', 'bg-danger');
      nameInput.focus();
      return;
    }

    const progress = calculateProgress();
    window.saveBracket(name, activeBracket.winners, progress);
    window.showToast('Sukses', `Bracket untuk peserta "${name}" berhasil disimpan! (Progress: ${progress}%)`, 'bg-success');
    
    // Refresh ranking jika ada perubahan
    if (window.refreshLeaderboardView) {
      window.refreshLeaderboardView();
    }
  });

  // Event Listener: Cari & Load Bracket peserta dari list/search
  searchInput.addEventListener('change', (e) => {
    const selectedName = e.target.value;
    if (selectedName) {
      nameInput.value = selectedName;
      loadUserBracket(selectedName);
    }
  });

  // Reset awal & Render
  resetActiveBracketState();
  window.populateBracketParticipantsList();
  window.renderBracketVisual();
};

// Mengisi dropdown pencarian nama peserta bracket yang sudah ada
window.populateBracketParticipantsList = function() {
  const searchInput = document.getElementById('bracket-search-name');
  if (!searchInput) return;

  const brackets = window.getBrackets();
  
  // Reset dropdown pencarian
  searchInput.innerHTML = '<option value="">-- Load Bracket Tersimpan --</option>';
  brackets.forEach(b => {
    const opt = document.createElement('option');
    opt.value = b.participantName;
    opt.textContent = `${b.participantName} (${b.progress}% Selesai)`;
    searchInput.appendChild(opt);
  });
};

// Reset state bracket ke kosong
function resetActiveBracketState() {
  activeBracket = {
    participantName: '',
    winners: {
      r16: {},
      qf: {},
      sf: {},
      final: ''
    }
  };
  updateProgressBar(0);
}

// Memuat data bracket peserta tertentu
function loadUserBracket(name) {
  const brackets = window.getBrackets();
  const found = brackets.find(b => b.participantName.toLowerCase() === name.toLowerCase());

  if (found) {
    activeBracket.participantName = found.participantName;
    activeBracket.winners = JSON.parse(JSON.stringify(found.winners)); // Deep copy
    const progress = calculateProgress();
    updateProgressBar(progress);
    window.showToast('Info', `Bracket milik "${found.participantName}" berhasil dimuat.`, 'bg-info');
  } else {
    // Jika tidak ditemukan, keep namanya tapi reset tree
    const currentName = nameInputVal();
    resetActiveBracketState();
    activeBracket.participantName = currentName;
  }
  window.renderBracketVisual();
}

function nameInputVal() {
  const el = document.getElementById('bracket-participant-name');
  return el ? el.value.trim() : '';
}

// Menghitung progress pengisian bracket (total ada 15 pilihan pemenang)
function calculateProgress() {
  let filledCount = 0;
  
  // Round of 16 (8 matches)
  filledCount += Object.keys(activeBracket.winners.r16).filter(k => activeBracket.winners.r16[k]).length;
  // Quarter (4 matches)
  filledCount += Object.keys(activeBracket.winners.qf).filter(k => activeBracket.winners.qf[k]).length;
  // Semi (2 matches)
  filledCount += Object.keys(activeBracket.winners.sf).filter(k => activeBracket.winners.sf[k]).length;
  // Final (1 match)
  if (activeBracket.winners.final) filledCount += 1;

  const percent = Math.round((filledCount / 15) * 100);
  return percent;
}

// Mengupdate progress bar UI
function updateProgressBar(percent) {
  const bar = document.getElementById('bracket-progress-bar');
  const text = document.getElementById('bracket-progress-text');
  if (bar && text) {
    bar.style.width = `${percent}%`;
    text.textContent = `Progress: ${percent}%`;
  }
}

// Propagasi pemenang ke ronde berikutnya & reset cabang yang terputus
function handleWinnerSelection(matchId, winnerId) {
  const roundType = matchId.startsWith('R16') ? 'r16' : 
                    matchId.startsWith('QF') ? 'qf' : 
                    matchId.startsWith('SF') ? 'sf' : 'final';
  
  const oldWinnerId = roundType === 'final' ? activeBracket.winners.final : activeBracket.winners[roundType][matchId];
  
  // Jika pemenang tidak berubah, abaikan
  if (oldWinnerId === winnerId) return;

  // Update state pemenang ronde saat ini
  if (roundType === 'final') {
    activeBracket.winners.final = winnerId;
  } else {
    activeBracket.winners[roundType][matchId] = winnerId;
  }

  // Lakukan reset cascades untuk match anak/cucu di ronde selanjutnya
  resetCascadeWinners(matchId);

  // Alirkan ke ronde berikutnya
  propagateWinner(matchId, winnerId);

  // Update progress bar
  const progress = calculateProgress();
  updateProgressBar(progress);

  // Render ulang visual bracket dengan animasi
  window.renderBracketVisual(matchId);
}

// Reset beruntun pemenang jika koneksi tim diubah di tengah jalan
function resetCascadeWinners(sourceMatchId) {
  let matchesToReset = [];
  
  if (sourceMatchId.startsWith('R16')) {
    const qfTarget = BRACKET_FLOW[sourceMatchId].target; // misal QF-1
    matchesToReset.push(qfTarget);
    
    const sfTarget = BRACKET_FLOW[qfTarget]?.target; // misal SF-1
    if (sfTarget) matchesToReset.push(sfTarget);
    
    const fTarget = BRACKET_FLOW[sfTarget]?.target; // misal F-1
    if (fTarget) matchesToReset.push(fTarget);
  } else if (sourceMatchId.startsWith('QF')) {
    const sfTarget = BRACKET_FLOW[sourceMatchId].target;
    matchesToReset.push(sfTarget);
    
    const fTarget = BRACKET_FLOW[sfTarget]?.target;
    if (fTarget) matchesToReset.push(fTarget);
  } else if (sourceMatchId.startsWith('SF')) {
    const fTarget = BRACKET_FLOW[sourceMatchId].target;
    matchesToReset.push(fTarget);
  }

  // Jalankan reset di state
  matchesToReset.forEach(mId => {
    if (mId.startsWith('QF')) {
      activeBracket.winners.qf[mId] = '';
    } else if (mId.startsWith('SF')) {
      activeBracket.winners.sf[mId] = '';
    } else if (mId === 'F-1') {
      activeBracket.winners.final = '';
    }
  });
}

// Mengalirkan pemenang ke match selanjutnya
function propagateWinner(matchId, winnerId) {
  const flow = BRACKET_FLOW[matchId];
  if (!flow) return;

  const { target, slot } = flow;
  if (target === 'CHAMPION') {
    // Final winner
    activeBracket.winners.final = winnerId;
  }
}

// Dapatkan tim di match Quarter, Semi, atau Final berdasarkan pemenang match sebelumnya
function getTeamInUpperRound(roundMatchId, slot) {
  // Cari di map BRACKET_FLOW ke belakang
  const sourceMatchId = Object.keys(BRACKET_FLOW).find(
    key => BRACKET_FLOW[key].target === roundMatchId && BRACKET_FLOW[key].slot === slot
  );

  if (!sourceMatchId) return null;

  // Cari pemenang dari sourceMatchId di state kita
  let winnerId = '';
  if (sourceMatchId.startsWith('R16')) {
    winnerId = activeBracket.winners.r16[sourceMatchId];
  } else if (sourceMatchId.startsWith('QF')) {
    winnerId = activeBracket.winners.qf[sourceMatchId];
  } else if (sourceMatchId.startsWith('SF')) {
    winnerId = activeBracket.winners.sf[sourceMatchId];
  }

  return winnerId ? window.getTeamById(winnerId) : null;
}

// Render visual bracket ke DOM
window.renderBracketVisual = function(highlightMatchId = null) {
  const container = document.getElementById('bracket-container-visual');
  if (!container) return;

  container.innerHTML = '';

  // 1. Definisikan Struktur Ronde Bracket
  const rounds = [
    { title: 'Babak 16 Besar', key: 'r16', count: 8, prefix: 'R16' },
    { title: 'Perempat Final', key: 'qf', count: 4, prefix: 'QF' },
    { title: 'Semifinal', key: 'sf', count: 2, prefix: 'SF' },
    { title: 'Final', key: 'final', count: 1, prefix: 'F' }
  ];

  // 2. Loop rendering setiap kolom ronde
  rounds.forEach((round, rIdx) => {
    const col = document.createElement('div');
    col.className = 'bracket-col';
    
    const title = document.createElement('div');
    title.className = 'bracket-col-title';
    title.textContent = round.title;
    col.appendChild(title);

    // Render node-node pertandingan pada ronde ini
    for (let i = 1; i <= round.count; i++) {
      const matchId = `${round.prefix}-${i}`;
      let teamA = null;
      let teamB = null;
      let selectedWinner = '';

      if (round.prefix === 'R16') {
        // Ronde 16: Diambil dari data/matches.js langsung
        const m = window.matches.find(x => x.id === matchId);
        teamA = m ? window.getTeamById(m.teamA) : null;
        teamB = m ? window.getTeamById(m.teamB) : null;
        selectedWinner = activeBracket.winners.r16[matchId] || '';
      } else {
        // Ronde atas: Diambil dari pemenang ronde sebelumnya
        teamA = getTeamInUpperRound(matchId, 'teamA');
        teamB = getTeamInUpperRound(matchId, 'teamB');
        
        if (round.prefix === 'QF') {
          selectedWinner = activeBracket.winners.qf[matchId] || '';
        } else if (round.prefix === 'SF') {
          selectedWinner = activeBracket.winners.sf[matchId] || '';
        } else if (round.prefix === 'F') {
          selectedWinner = activeBracket.winners.final || '';
        }
      }

      // Buat node card match
      const node = document.createElement('div');
      node.className = `bracket-match-node my-3 ${highlightMatchId === matchId ? 'animate__animated animate__pulse' : ''}`;
      node.id = `node-${matchId}`;

      // Info teks label match
      const info = document.createElement('div');
      info.className = 'bracket-node-match-info d-flex justify-content-between';
      info.innerHTML = `<span>Match ${matchId}</span>`;
      node.appendChild(info);

      // Slot Tim A
      const slotA = renderTeamSlot(teamA, selectedWinner && selectedWinner === teamA?.id, selectedWinner && selectedWinner !== teamA?.id);
      node.appendChild(slotA);

      // Slot Tim B
      const slotB = renderTeamSlot(teamB, selectedWinner && selectedWinner === teamB?.id, selectedWinner && selectedWinner !== teamB?.id);
      node.appendChild(slotB);

      // Dropdown Pilih Pemenang
      const select = document.createElement('select');
      select.className = 'form-select form-select-sm form-control-custom mt-2 select-bracket-winner';
      select.style.padding = '5px 10px';
      select.style.fontSize = '0.8rem';
      
      const optDefault = document.createElement('option');
      optDefault.value = '';
      optDefault.textContent = '-- Pilih Pemenang --';
      select.appendChild(optDefault);

      if (teamA) {
        const optA = document.createElement('option');
        optA.value = teamA.id;
        optA.textContent = teamA.name;
        if (selectedWinner === teamA.id) optA.selected = true;
        select.appendChild(optA);
      }

      if (teamB) {
        const optB = document.createElement('option');
        optB.value = teamB.id;
        optB.textContent = teamB.name;
        if (selectedWinner === teamB.id) optB.selected = true;
        select.appendChild(optB);
      }

      // Matikan select jika kedua tim belum terisi
      if (!teamA || !teamB) {
        select.disabled = true;
      }

      // Event listener ganti pemenang
      select.addEventListener('change', (e) => {
        handleWinnerSelection(matchId, e.target.value);
      });

      node.appendChild(select);

      // Tambah garis konektor visual (jika bukan Final)
      if (round.prefix !== 'F') {
        const connector = document.createElement('div');
        connector.className = 'bracket-node-connector';
        node.appendChild(connector);
      }

      col.appendChild(node);
    }

    container.appendChild(col);
  });

  // 3. Kolom terakhir: Tampilan Juara Dunia
  const champCol = document.createElement('div');
  champCol.className = 'bracket-col';
  
  const champTitle = document.createElement('div');
  champTitle.className = 'bracket-col-title';
  champTitle.textContent = 'Juara Dunia 🏆';
  champCol.appendChild(champTitle);

  const champNode = document.createElement('div');
  champNode.className = 'champion-card glass-card text-center p-4';
  
  const trophy = document.createElement('i');
  trophy.className = 'bi bi-trophy-fill champion-trophy d-block mb-3';
  champNode.appendChild(trophy);

  const champTeam = activeBracket.winners.final ? window.getTeamById(activeBracket.winners.final) : null;
  
  const nameLabel = document.createElement('h4');
  nameLabel.className = 'fw-bold mt-2';
  
  if (champTeam) {
    const flag = document.createElement('img');
    flag.src = `https://flagcdn.com/w80/${champTeam.flag}.png`;
    flag.alt = champTeam.name;
    flag.className = 'd-block mx-auto mb-2 border rounded shadow-sm';
    flag.style.width = '70px';
    champNode.appendChild(flag);
    
    nameLabel.textContent = champTeam.name;
    nameLabel.style.color = 'var(--fifa-gold)';
  } else {
    nameLabel.textContent = 'Belum Ada';
    nameLabel.className = 'text-muted fs-5';
  }
  
  champNode.appendChild(nameLabel);
  champCol.appendChild(champNode);
  container.appendChild(champCol);
};

// Render elemen slot tim di bracket
function renderTeamSlot(team, isWinner, isLoser) {
  const slot = document.createElement('div');
  slot.className = 'bracket-team-slot';
  if (isWinner) slot.classList.add('winner');
  if (isLoser) slot.classList.add('loser');

  const info = document.createElement('div');
  info.className = 'bracket-team-info';

  if (team) {
    const flag = document.createElement('img');
    flag.src = `https://flagcdn.com/w40/${team.flag}.png`;
    flag.alt = team.name;
    flag.className = 'bracket-team-flag';
    info.appendChild(flag);

    const name = document.createElement('span');
    name.className = 'bracket-team-name';
    name.textContent = team.name;
    info.appendChild(name);
  } else {
    const emptyIcon = document.createElement('i');
    emptyIcon.className = 'bi bi-dash text-muted';
    info.appendChild(emptyIcon);

    const name = document.createElement('span');
    name.className = 'bracket-team-name text-muted';
    name.textContent = 'Menunggu Pemenang';
    info.appendChild(name);
  }

  slot.appendChild(info);
  return slot;
}
