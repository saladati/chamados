
const DEFAULT_TEAMS = [
  { name: "Equipe 1", open: 0, resolved: 0 },
  { name: "Equipe 2", open: 0, resolved: 0 },
  { name: "Equipe 3", open: 0, resolved: 0 },
  { name: "Equipe 4", open: 0, resolved: 0 },
  { name: "Equipe 5", open: 0, resolved: 0 }
];

const STORAGE_KEY = "dashboardChamadosTI_v1";

let teams = loadData();
let chart = null;

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      const parsed = JSON.parse(saved);

      if (Array.isArray(parsed)) {
        return parsed.map(team => ({
          name: String(team.name || "Equipe"),
          open: Math.max(0, Number(team.open) || 0),
          resolved: Math.max(0, Number(team.resolved) || 0)
        }));
      }
    }
  } catch (error) {
    console.error("Erro ao carregar dados:", error);
  }

  return DEFAULT_TEAMS.map(team => ({ ...team }));
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(teams));
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("pt-BR");
}

function updateDate() {
  const now = new Date();

  document.getElementById("currentDate").textContent =
    now.toLocaleDateString("pt-BR", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
}

function updateDashboard() {
  const totalOpen = teams.reduce((sum, team) => sum + team.open, 0);
  const totalResolved = teams.reduce((sum, team) => sum + team.resolved, 0);
  const totalTickets = totalOpen + totalResolved;

  document.getElementById("totalOpen").textContent = formatNumber(totalOpen);
  document.getElementById("totalResolved").textContent = formatNumber(totalResolved);
  document.getElementById("totalTeams").textContent = formatNumber(teams.length);
  document.getElementById("totalTickets").textContent = formatNumber(totalTickets);

  updateTeamSelect();
  updateTable();
  updateRanking();
  updateChart();
  renderTeamManagement();
}

function updateTeamSelect() {
  const select = document.getElementById("teamSelect");
  const previousValue = select.value;

  select.innerHTML = "";

  teams.forEach((team, index) => {
    const option = document.createElement("option");
    option.value = index;
    option.textContent = team.name;
    select.appendChild(option);
  });

  if (previousValue !== "" && teams[Number(previousValue)]) {
    select.value = previousValue;
  }
}

function updateTable() {
  const tbody = document.getElementById("teamsTable");
  tbody.innerHTML = "";

  teams.forEach(team => {
    const total = team.open + team.resolved;
    const rate = total > 0
      ? ((team.resolved / total) * 100).toFixed(1)
      : "0.0";

    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    nameCell.className = "team-name";
    nameCell.textContent = team.name;

    const openCell = document.createElement("td");
    openCell.className = "open-number";
    openCell.textContent = formatNumber(team.open);

    const resolvedCell = document.createElement("td");
    resolvedCell.className = "resolved-number";
    resolvedCell.textContent = formatNumber(team.resolved);

    const totalCell = document.createElement("td");
    totalCell.textContent = formatNumber(total);

    const rateCell = document.createElement("td");
    rateCell.className = "rate";
    rateCell.textContent = rate + "%";

    row.append(nameCell, openCell, resolvedCell, totalCell, rateCell);
    tbody.appendChild(row);
  });
}

function updateRanking() {
  const container = document.getElementById("rankingList");
  container.innerHTML = "";

  const sorted = [...teams].sort((a, b) => b.resolved - a.resolved);
  const max = Math.max(...sorted.map(team => team.resolved), 1);

  sorted.forEach((team, index) => {
    const item = document.createElement("div");
    item.className = "ranking-item";

    const position = document.createElement("div");
    position.className = "ranking-position";
    position.textContent = String(index + 1).padStart(2, "0");

    const info = document.createElement("div");

    const name = document.createElement("div");
    name.className = "ranking-name";
    name.textContent = team.name;

    const bar = document.createElement("div");
    bar.className = "ranking-bar";

    const fill = document.createElement("div");
    fill.className = "ranking-fill";
    fill.style.width = (team.resolved / max * 100) + "%";

    bar.appendChild(fill);
    info.append(name, bar);

    const value = document.createElement("div");
    value.className = "ranking-value";
    value.textContent = formatNumber(team.resolved);

    item.append(position, info, value);
    container.appendChild(item);
  });
}

function updateChart() {
  const canvas = document.getElementById("teamsChart");

  if (chart) {
    chart.destroy();
  }

  chart = new Chart(canvas, {
    type: "bar",
    data: {
      labels: teams.map(team => team.name),
      datasets: [
        {
          label: "Chamados abertos",
          data: teams.map(team => team.open),
          backgroundColor: "#fbbf24",
          borderRadius: 5,
          barPercentage: 0.7
        },
        {
          label: "Chamados resolvidos",
          data: teams.map(team => team.resolved),
          backgroundColor: "#34d399",
          borderRadius: 5,
          barPercentage: 0.7
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index",
        intersect: false
      },
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            color: "#cbd5e1",
            usePointStyle: true,
            padding: 20
          }
        }
      },
      scales: {
        x: {
          ticks: {
            color: "#94a3b8"
          },
          grid: {
            display: false
          }
        },
        y: {
          beginAtZero: true,
          ticks: {
            color: "#94a3b8",
            precision: 0
          },
          grid: {
            color: "rgba(148, 163, 184, 0.12)"
          }
        }
      }
    }
  });
}

function showFeedback(message, isError = false) {
  const feedback = document.getElementById("feedback");
  feedback.textContent = message;
  feedback.style.color = isError ? "#fb7185" : "#34d399";
}

function renderTeamManagement() {
  const container = document.getElementById("teamManagementList");
  container.innerHTML = "";

  teams.forEach((team, index) => {
    const row = document.createElement("div");
    row.className = "team-edit-row";

    const input = document.createElement("input");
    input.type = "text";
    input.value = team.name;
    input.maxLength = 50;
    input.setAttribute("aria-label", "Nome da equipe " + (index + 1));

    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.className = "save-team-button";
    saveButton.textContent = "Salvar nome";

    saveButton.addEventListener("click", () => {
      renameTeam(index, input.value);
    });

    input.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        renameTeam(index, input.value);
      }
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-team-button";
    deleteButton.textContent = "Excluir";
    deleteButton.setAttribute("aria-label", "Excluir equipe " + team.name);

    deleteButton.addEventListener("click", () => {
      deleteTeam(index);
    });

    row.append(input, saveButton, deleteButton);
    container.appendChild(row);
  });
}

function renameTeam(index, newName) {
  const name = newName.trim();

  if (!teams[index]) {
    showFeedback("Equipe não encontrada.", true);
    return;
  }

  if (!name) {
    showFeedback("O nome da equipe não pode ficar vazio.", true);
    return;
  }

  const alreadyExists = teams.some((team, teamIndex) =>
    teamIndex !== index &&
    team.name.toLowerCase() === name.toLowerCase()
  );

  if (alreadyExists) {
    showFeedback("Já existe uma equipe com esse nome.", true);
    return;
  }

  teams[index].name = name;

  saveData();
  updateDashboard();

  showFeedback("Nome da equipe alterado com sucesso!");
}

function deleteTeam(index) {
  if (!teams[index]) {
    showFeedback("Equipe não encontrada.", true);
    return;
  }

  if (teams.length <= 1) {
    showFeedback("Não é possível excluir a última equipe cadastrada.", true);
    return;
  }

  const team = teams[index];

  const confirmed = confirm(
    `Tem certeza que deseja excluir a equipe "${team.name}"?\n\n` +
    `Chamados abertos: ${formatNumber(team.open)}\n` +
    `Chamados resolvidos: ${formatNumber(team.resolved)}\n\n` +
    "Essa ação removerá também os indicadores dessa equipe."
  );

  if (!confirmed) {
    return;
  }

  teams.splice(index, 1);

  saveData();
  updateDashboard();

  showFeedback(`Equipe "${team.name}" excluída com sucesso!`);
}

document.getElementById("updateForm").addEventListener("submit", event => {
  event.preventDefault();

  const index = Number(document.getElementById("teamSelect").value);
  const open = Number(document.getElementById("openInput").value);
  const resolved = Number(document.getElementById("resolvedInput").value);

  if (!teams[index]) {
    showFeedback("Selecione uma equipe válida.", true);
    return;
  }

  if (
    !Number.isSafeInteger(open) ||
    !Number.isSafeInteger(resolved) ||
    open < 0 ||
    resolved < 0
  ) {
    showFeedback("Informe números inteiros válidos, iguais ou maiores que zero.", true);
    return;
  }

  teams[index].open = open;
  teams[index].resolved = resolved;

  saveData();
  updateDashboard();

  showFeedback("Indicadores atualizados com sucesso!");
});

document.getElementById("addTeamButton").addEventListener("click", () => {
  const input = document.getElementById("newTeamInput");
  const name = input.value.trim();

  if (!name) {
    showFeedback("Informe o nome da equipe.", true);
    return;
  }

  const exists = teams.some(
    team => team.name.toLowerCase() === name.toLowerCase()
  );

  if (exists) {
    showFeedback("Essa equipe já está cadastrada.", true);
    return;
  }

  teams.push({
    name,
    open: 0,
    resolved: 0
  });

  saveData();
  updateDashboard();

  input.value = "";
  showFeedback("Equipe adicionada com sucesso!");
});

document.getElementById("exportButton").addEventListener("click", () => {
  const content = JSON.stringify(teams, null, 2);
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "backup-chamados-ti.json";
  link.click();

  URL.revokeObjectURL(url);
  showFeedback("Backup exportado com sucesso!");
});

document.getElementById("importInput").addEventListener("change", event => {
  const file = event.target.files[0];

  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);

      const valid = Array.isArray(imported) &&
        imported.length > 0 &&
        imported.every(team =>
          team &&
          typeof team.name === "string" &&
          team.name.trim().length > 0 &&
          Number.isSafeInteger(team.open) &&
          team.open >= 0 &&
          Number.isSafeInteger(team.resolved) &&
          team.resolved >= 0
        );

      if (!valid) {
        throw new Error("Formato inválido");
      }

      const names = imported.map(team => team.name.trim().toLowerCase());

      if (new Set(names).size !== names.length) {
        throw new Error("Existem equipes com nomes repetidos");
      }

      teams = imported.map(team => ({
        name: team.name.trim(),
        open: team.open,
        resolved: team.resolved
      }));

      saveData();
      updateDashboard();

      showFeedback("Backup importado com sucesso!");
    } catch (error) {
      showFeedback(
        "Não foi possível importar. Verifique o arquivo e seu conteúdo.",
        true
      );
    }

    event.target.value = "";
  };

  reader.readAsText(file);
});

document.getElementById("resetButton").addEventListener("click", () => {
  const confirmed = confirm(
    "Tem certeza que deseja zerar os indicadores de todas as equipes? Os nomes serão mantidos."
  );

  if (!confirmed) return;

  teams = teams.map(team => ({
    ...team,
    open: 0,
    resolved: 0
  }));

  saveData();
  updateDashboard();

  showFeedback("Todos os indicadores foram zerados. Os nomes das equipes foram mantidos.");
});

updateDate();
updateDashboard();
