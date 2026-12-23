
import { auth, db, ADMIN_EMAIL } from "./firebase-config.js";

import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
  doc,
  setDoc,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";


const DEFAULT_TEAMS = [
  { name: "Equipe 1", open: 0, resolved: 0 },
  { name: "Equipe 2", open: 0, resolved: 0 },
  { name: "Equipe 3", open: 0, resolved: 0 },
  { name: "Equipe 4", open: 0, resolved: 0 },
  { name: "Equipe 5", open: 0, resolved: 0 }
];

const STORAGE_KEY = "dashboardChamadosTI_v1";
const dashboardRef = doc(db, "dashboard", "current");

let teams = DEFAULT_TEAMS.map(team => ({ ...team }));
let chart = null;
let performanceChart = null;
let currentUser = null;
let isAdmin = false;
let unsubscribeDashboard = null;
let creatingInitialDocument = false;

const $ = id => document.getElementById(id);


// =====================================================
// EFEITO 3D SUTIL NOS GRÁFICOS
// =====================================================

function shadeColor(color, factor) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return color;

  const r = Math.min(255, Math.round(parseInt(color.slice(1, 3), 16) * factor));
  const g = Math.min(255, Math.round(parseInt(color.slice(3, 5), 16) * factor));
  const b = Math.min(255, Math.round(parseInt(color.slice(5, 7), 16) * factor));

  return "#" + [r, g, b]
    .map(value => value.toString(16).padStart(2, "0"))
    .join("");
}

const subtle3DPlugin = {

  id: "subtle3D",

  beforeDatasetsDraw(chartInstance) {

    if (chartInstance.config.type !== "pie") return;

    const ctx = chartInstance.ctx;
    const meta = chartInstance.getDatasetMeta(0);
    const dataset = chartInstance.data.datasets[0];

    ctx.save();

    meta.data.forEach((arc, index) => {

      const p = arc.getProps([
        "x",
        "y",
        "startAngle",
        "endAngle",
        "outerRadius"
      ], true);

      if (!p.outerRadius || p.outerRadius <= 0) return;

      const colors = dataset.backgroundColor;
      const color = Array.isArray(colors) ? colors[index] : colors;

      ctx.beginPath();
      ctx.moveTo(p.x, p.y + 7);

      ctx.arc(
        p.x,
        p.y + 7,
        p.outerRadius,
        p.startAngle,
        p.endAngle
      );

      ctx.closePath();

      ctx.fillStyle = shadeColor(color, 0.62);
      ctx.shadowColor = "rgba(0, 0, 0, 0.22)";
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;

      ctx.fill();
    });

    ctx.restore();
  },

  afterDatasetsDraw(chartInstance) {

    if (chartInstance.config.type !== "bar") return;

    const ctx = chartInstance.ctx;
    const meta = chartInstance.getDatasetMeta(0);
    const dataset = chartInstance.data.datasets[0];
    const color = dataset.backgroundColor;

    ctx.save();

    meta.data.forEach(bar => {

      const p = bar.getProps([
        "x",
        "y",
        "base",
        "width"
      ], true);

      if (p.base <= p.y + 0.5) return;

      const left = p.x - p.width / 2;
      const right = p.x + p.width / 2;
      const top = p.y;
      const bottom = p.base;

      const depthX = 5;
      const depthY = 3;

      ctx.beginPath();
      ctx.moveTo(right, top);
      ctx.lineTo(right + depthX, top - depthY);
      ctx.lineTo(right + depthX, bottom - depthY);
      ctx.lineTo(right, bottom);
      ctx.closePath();

      ctx.fillStyle = shadeColor(color, 0.68);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(left, top);
      ctx.lineTo(right, top);
      ctx.lineTo(right + depthX, top - depthY);
      ctx.lineTo(left + depthX, top - depthY);
      ctx.closePath();

      ctx.fillStyle = shadeColor(color, 1.18);
      ctx.fill();
    });

    ctx.restore();
  }
};


// =====================================================
// DADOS E FUNÇÕES GERAIS
// =====================================================

function normalizeTeams(value) {
  if (!Array.isArray(value) || value.length === 0) return null;

  const normalized = value.map(team => ({
    name: String(team?.name || "").trim(),
    open: Number(team?.open),
    resolved: Number(team?.resolved ?? 0)
  }));

  const valid = normalized.every(team =>
    team.name &&
    Number.isSafeInteger(team.open) && team.open >= 0 &&
    Number.isSafeInteger(team.resolved) && team.resolved >= 0
  );

  if (!valid) return null;

  const names = normalized.map(team => team.name.toLowerCase());

  if (new Set(names).size !== names.length) return null;

  return normalized;
}


function readLocalBackup() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return null;
    return normalizeTeams(JSON.parse(saved));
  } catch (error) {
    console.warn("Não foi possível ler os dados locais:", error);
    return null;
  }
}


function formatNumber(value) {
  return Number(value || 0).toLocaleString("pt-BR");
}


function showFeedback(message, isError = false) {
  const element = $("feedback");
  if (!element) return;

  element.textContent = message;
  element.style.color = isError ? "#fb7185" : "#34d399";
}


function showLoginFeedback(message, isError = false) {
  const element = $("loginFeedback");
  element.textContent = message;
  element.style.color = isError ? "#fb7185" : "#34d399";
}


function setConnectionStatus(message, isError = false) {
  const element = $("connectionStatus");
  element.textContent = message;
  element.style.color = isError ? "#fb7185" : "";
}


function updateDate() {
  $("currentDate").textContent = new Date().toLocaleDateString("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}


// =====================================================
// DESTAQUES: EQUIPE COM MAIS E MENOS CHAMADOS
// =====================================================

function updateTeamHighlights() {

  const topName = $("topTeamName");
  const topCount = $("topTeamCount");
  const bottomName = $("bottomTeamName");
  const bottomCount = $("bottomTeamCount");

  if (!teams.length) {
    topName.textContent = "—";
    topCount.textContent = "Nenhuma equipe cadastrada";

    bottomName.textContent = "—";
    bottomCount.textContent = "Nenhuma equipe cadastrada";

    return;
  }

  const totalOpen = teams.reduce((sum, team) => sum + team.open, 0);

  // Quando todas as equipes estão zeradas
  if (totalOpen === 0) {
    topName.textContent = "Sem chamados";
    topCount.textContent = "0 chamados abertos";

    bottomName.textContent = "Sem chamados";
    bottomCount.textContent = "0 chamados abertos";

    return;
  }

  const highest = Math.max(...teams.map(team => team.open));
  const lowest = Math.min(...teams.map(team => team.open));

  const topTeams = teams.filter(team => team.open === highest);
  const bottomTeams = teams.filter(team => team.open === lowest);

  topName.textContent = topTeams.length > 1
    ? "Empate: " + topTeams.map(team => team.name).join(", ")
    : topTeams[0].name;

  topCount.textContent = formatNumber(highest) + " chamados abertos";

  bottomName.textContent = bottomTeams.length > 1
    ? "Empate: " + bottomTeams.map(team => team.name).join(", ")
    : bottomTeams[0].name;

  bottomCount.textContent = formatNumber(lowest) + " chamados abertos";
}


// =====================================================
// ATUALIZAÇÃO DO DASHBOARD
// =====================================================

function updateDashboard() {
  const totalOpen = teams.reduce((sum, team) => sum + team.open, 0);

  $("totalOpen").textContent = formatNumber(totalOpen);
  $("totalTeams").textContent = formatNumber(teams.length);

  updateTeamHighlights();
  updateTeamSelect();
  updateTable();
  updateChart();
  updatePerformanceChart();

  if (isAdmin) renderTeamManagement();
}


function updateTeamSelect() {
  const select = $("teamSelect");
  if (!select) return;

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
  const tbody = $("teamsTable");
  tbody.innerHTML = "";

  teams.forEach(team => {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    nameCell.textContent = team.name;
    nameCell.className = "team-name";

    const openCell = document.createElement("td");
    openCell.textContent = formatNumber(team.open);
    openCell.className = "open-number";

    row.append(nameCell, openCell);
    tbody.appendChild(row);
  });
}


// =====================================================
// GRÁFICO PRINCIPAL DE BARRAS COM EFEITO 3D
// =====================================================

function updateChart() {
  const canvas = $("teamsChart");

  if (chart) chart.destroy();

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
        }
      ]
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      layout: {
        padding: {
          top: 12,
          right: 8
        }
      },

      plugins: {
        legend: {
          display: false
        },

        datalabels: {
          anchor: "end",
          align: "top",
          color: "#ffffff",
          font: {
            weight: "bold",
            size: 13
          },
          formatter: value => formatNumber(value)
        }
      },

      scales: {
        x: {
          ticks: { color: "#94a3b8" },
          grid: { display: false }
        },

        y: {
          beginAtZero: true,
          grace: "15%",
          ticks: {
            color: "#94a3b8",
            precision: 0
          },
          grid: {
            color: "rgba(148, 163, 184, 0.12)"
          }
        }
      }
    },

    plugins: [subtle3DPlugin, ChartDataLabels]
  });
}


// =====================================================
// GRÁFICO DE PIZZA COM EFEITO 3D
// =====================================================

function updatePerformanceChart() {
  const canvas = $("performanceChart");

  if (performanceChart) performanceChart.destroy();

  const totalOpen = teams.reduce((sum, team) => sum + team.open, 0);

  performanceChart = new Chart(canvas, {
    type: "pie",

    data: {
      labels: teams.map(team => team.name),

      datasets: [
        {
          data: teams.map(team => team.open),
          backgroundColor: [
            "#fbbf24",
            "#38bdf8",
            "#34d399",
            "#a78bfa",
            "#fb7185",
            "#f97316",
            "#2dd4bf",
            "#818cf8",
            "#e879f9",
            "#a3e635"
          ],
          borderColor: "#0b1220",
          borderWidth: 3
        }
      ]
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      plugins: {
        legend: {
          position: "bottom",
          labels: {
            color: "#cbd5e1",
            usePointStyle: true,
            padding: 15
          }
        },

        datalabels: {
          color: "#ffffff",
          font: {
            weight: "bold",
            size: 12
          },
          formatter: (value) => {
            if (!totalOpen || value === 0) return "";

            const percentage = (value / totalOpen) * 100;

            return formatNumber(value) + "\n" + percentage.toFixed(1) + "%";
          }
        }
      }
    },

    plugins: [subtle3DPlugin, ChartDataLabels]
  });
}


// =====================================================
// SALVAR NO FIRESTORE
// =====================================================

async function saveToFirestore(message = "Dados salvos e sincronizados.") {
  if (
    !isAdmin ||
    currentUser?.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()
  ) {
    throw new Error("Somente o administrador autorizado pode salvar alterações.");
  }

  await setDoc(dashboardRef, {
    teams,
    updatedAt: new Date().toISOString(),
    updatedBy: currentUser.email
  });

  showFeedback(message);
}


// =====================================================
// GERENCIAMENTO DE EQUIPES
// =====================================================

function renderTeamManagement() {
  const container = $("teamManagementList");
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

    deleteButton.addEventListener("click", () => {
      deleteTeam(index);
    });

    row.append(input, saveButton, deleteButton);
    container.appendChild(row);
  });
}


async function renameTeam(index, newName) {
  const name = newName.trim();

  if (!teams[index] || !name) {
    return showFeedback("Informe um nome válido.", true);
  }

  if (
    teams.some((team, i) =>
      i !== index && team.name.toLowerCase() === name.toLowerCase()
    )
  ) {
    return showFeedback("Já existe uma equipe com esse nome.", true);
  }

  const previous = teams.map(team => ({ ...team }));
  teams[index].name = name;

  try {
    await saveToFirestore("Nome da equipe salvo e sincronizado.");
    updateDashboard();
  } catch (error) {
    teams = previous;
    updateDashboard();
    showFeedback("Falha ao salvar no Firestore: " + error.message, true);
  }
}


async function deleteTeam(index) {
  if (!teams[index]) return;

  if (teams.length <= 1) {
    return showFeedback("Não é possível excluir a última equipe.", true);
  }

  const team = teams[index];

  if (!confirm(`Tem certeza que deseja excluir a equipe "${team.name}" e seus indicadores?`)) {
    return;
  }

  const previous = teams.map(item => ({ ...item }));
  teams.splice(index, 1);

  try {
    await saveToFirestore("Equipe excluída e sincronizada.");
    updateDashboard();
  } catch (error) {
    teams = previous;
    updateDashboard();
    showFeedback("Falha ao excluir: " + error.message, true);
  }
}


// =====================================================
// LOGIN
// =====================================================

async function handleLogin(event) {
  event.preventDefault();

  const email = $("loginEmail").value.trim().toLowerCase();
  const password = $("loginPassword").value;

  if (email !== ADMIN_EMAIL.toLowerCase()) {
    showLoginFeedback(
      "Este e-mail não está autorizado a administrar o painel.",
      true
    );
    return;
  }

  $("loginButton").disabled = true;

  try {
    await signInWithEmailAndPassword(auth, email, password);
    $("loginPassword").value = "";
    showLoginFeedback("Login realizado.");
  } catch (error) {
    console.error(error);
    showLoginFeedback(
      "Não foi possível entrar. Confira o e-mail e a senha.",
      true
    );
  } finally {
    $("loginButton").disabled = false;
  }
}


// =====================================================
// FIRESTORE E SINCRONIZAÇÃO
// =====================================================

async function startFirestoreListener(user) {
  if (unsubscribeDashboard) {
    unsubscribeDashboard();
  }

  setConnectionStatus("Sincronizando...");

  unsubscribeDashboard = onSnapshot(
    dashboardRef,

    async snapshot => {
      if (snapshot.exists()) {
        const remoteTeams = normalizeTeams(snapshot.data().teams);

        if (!remoteTeams) {
          setConnectionStatus("Dados inválidos no banco", true);
          showFeedback(
            "O documento do Firestore existe, mas os dados de equipes estão em formato inválido.",
            true
          );
          return;
        }

        teams = remoteTeams;
        updateDashboard();
        setConnectionStatus("Dados sincronizados");
        return;
      }

      if (isAdmin && !creatingInitialDocument) {
        creatingInitialDocument = true;

        try {
          const localTeams = readLocalBackup();

          teams = localTeams || DEFAULT_TEAMS.map(team => ({ ...team }));

          await setDoc(dashboardRef, {
            teams,
            updatedAt: new Date().toISOString(),
            updatedBy: user.email,
            migratedFromLocalStorage: Boolean(localTeams)
          });

          updateDashboard();

          showFeedback(
            localTeams
              ? "Seus dados locais foram migrados para o Firebase!"
              : "Banco inicializado. Agora você pode cadastrar os indicadores."
          );

        } catch (error) {
          console.error(error);
          setConnectionStatus("Erro ao inicializar banco", true);
          showFeedback(
            "Não foi possível gravar no Firestore: " + error.message,
            true
          );
        } finally {
          creatingInitialDocument = false;
        }

      } else {
        teams = DEFAULT_TEAMS.map(team => ({ ...team }));
        updateDashboard();
        setConnectionStatus("Aguardando administrador inicializar os dados");
      }
    },

    error => {
      console.error("Erro na leitura do Firestore:", error);
      setConnectionStatus("Erro de conexão com o banco", true);
      showFeedback("Erro ao ler Firestore: " + error.message, true);
    }
  );
}


function configureAdminControls() {
  $("loginPanel").hidden = isAdmin;
  $("adminPanel").hidden = !isAdmin;

  if (isAdmin) {
    $("adminIdentity").textContent = `Conectado como ${currentUser.email}`;
  }
}


// =====================================================
// EVENTOS
// =====================================================

$("loginForm").addEventListener("submit", handleLogin);


$("logoutButton").addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    showFeedback("Erro ao sair: " + error.message, true);
  }
});


// =====================================================
// ATUALIZAR INDICADORES
// =====================================================

$("updateForm").addEventListener("submit", async event => {
  event.preventDefault();

  const index = Number($("teamSelect").value);
  const open = Number($("openInput").value);

  if (!teams[index]) {
    return showFeedback("Selecione uma equipe válida.", true);
  }

  if (!Number.isSafeInteger(open) || open < 0) {
    return showFeedback(
      "Informe um número inteiro válido, igual ou maior que zero.",
      true
    );
  }

  const previous = teams.map(team => ({ ...team }));

  teams[index].open = open;

  try {
    await saveToFirestore(
      "Indicadores atualizados e sincronizados para todos!"
    );
    updateDashboard();
  } catch (error) {
    teams = previous;
    updateDashboard();
    showFeedback("Falha ao salvar: " + error.message, true);
  }
});


// =====================================================
// ADICIONAR EQUIPE
// =====================================================

$("addTeamButton").addEventListener("click", async () => {
  const input = $("newTeamInput");
  const name = input.value.trim();

  if (!name) {
    return showFeedback("Informe o nome da equipe.", true);
  }

  if (teams.some(team => team.name.toLowerCase() === name.toLowerCase())) {
    return showFeedback("Essa equipe já está cadastrada.", true);
  }

  teams.push({
    name,
    open: 0,
    resolved: 0
  });

  try {
    await saveToFirestore("Equipe adicionada e sincronizada.");
    input.value = "";
    updateDashboard();
  } catch (error) {
    teams.pop();
    updateDashboard();
    showFeedback("Falha ao salvar: " + error.message, true);
  }
});


// =====================================================
// EXPORTAR BACKUP
// =====================================================

$("exportButton").addEventListener("click", () => {
  const blob = new Blob(
    [JSON.stringify(teams, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "backup-chamados-ti.json";
  link.click();

  URL.revokeObjectURL(url);
  showFeedback("Backup exportado com sucesso!");
});


// =====================================================
// IMPORTAR BACKUP
// =====================================================

$("importInput").addEventListener("change", event => {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = async () => {
    let imported;

    try {
      imported = normalizeTeams(JSON.parse(reader.result));
    } catch (error) {
      imported = null;
    }

    if (!imported) {
      showFeedback("Backup inválido. Nenhuma alteração foi feita.", true);
      event.target.value = "";
      return;
    }

    const previous = teams.map(team => ({ ...team }));
    teams = imported;

    try {
      await saveToFirestore("Backup importado para o Firebase e sincronizado!");
      updateDashboard();
    } catch (error) {
      teams = previous;
      updateDashboard();
      showFeedback("Falha ao importar: " + error.message, true);
    }

    event.target.value = "";
  };

  reader.onerror = () => {
    showFeedback("Não foi possível ler o arquivo.", true);
  };

  reader.readAsText(file);
});


// =====================================================
// ZERAR INDICADORES
// =====================================================

$("resetButton").addEventListener("click", async () => {
  if (!confirm(
    "Tem certeza que deseja zerar os indicadores de todas as equipes? Os nomes serão mantidos."
  )) {
    return;
  }

  const previous = teams.map(team => ({ ...team }));

  teams = teams.map(team => ({
    ...team,
    open: 0,
    resolved: 0
  }));

  try {
    await saveToFirestore("Indicadores zerados e sincronizados.");
    updateDashboard();
  } catch (error) {
    teams = previous;
    updateDashboard();
    showFeedback("Falha ao zerar: " + error.message, true);
  }
});


// =====================================================
// AUTENTICAÇÃO E SINCRONIZAÇÃO FIREBASE
// =====================================================

onAuthStateChanged(auth, async user => {
  currentUser = user;

  isAdmin = Boolean(
    user &&
    user.email &&
    user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  if (user && !isAdmin) {
    await signOut(auth);
    currentUser = null;
    isAdmin = false;
  }

  configureAdminControls();

  if (unsubscribeDashboard) {
    unsubscribeDashboard();
    unsubscribeDashboard = null;
  }

  if (isAdmin) {
    setConnectionStatus("Administrador conectado");
    await startFirestoreListener(currentUser);
  } else {
    await startFirestoreListener(null);
  }
});


// =====================================================
// INICIALIZAÇÃO
// =====================================================

updateDate();
updateDashboard();
