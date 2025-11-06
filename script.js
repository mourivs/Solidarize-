// script.js - SPA + CRUD + Auth (JWT) + image base64 upload
const API_BASE = "http://localhost:8080";
const ENDPOINTS = {
  login: `${API_BASE}/login`,
  usuarios: `${API_BASE}/usuarios`,
  doacoes: `${API_BASE}/doacoes`
};

document.addEventListener("DOMContentLoaded", () => {
  // UI elements
  const pages = document.querySelectorAll(".page");
  const navLinks = document.querySelectorAll(".nav-link");
  const menuToggle = document.getElementById("menu-toggle");
  const nav = document.querySelector(".main-nav");

  // users
  const listaUsuarios = document.getElementById("listaUsuarios");
  const btnCriarUsuario = document.getElementById("btnCriarUsuario");
  const nomeUsuario = document.getElementById("nomeUsuario");
  const emailUsuario = document.getElementById("emailUsuario");
  const senhaUsuario = document.getElementById("senhaUsuario");

  // doacoes
  const listaDoacoes = document.getElementById("listaDoacoes");
  const tituloDoacao = document.getElementById("tituloDoacao");
  const categoriaDoacao = document.getElementById("categoriaDoacao");
  const descricaoDoacao = document.getElementById("descricaoDoacao");
  const imgDoacao = document.getElementById("imgDoacao");
  const previewImg = document.getElementById("previewImg");
  const btnCriarDoacao = document.getElementById("btnCriarDoacao");

  // login
  const loginEmail = document.getElementById("loginEmail");
  const loginSenha = document.getElementById("loginSenha");
  const btnLogin = document.getElementById("btnLogin");
  const loginMsg = document.getElementById("loginMsg");

  // KPIs (simple)
  const kpiItems = document.getElementById("kpi-items");
  const kpiFamilies = document.getElementById("kpi-families");
  const kpiConnections = document.getElementById("kpi-connections");

  // navigation helpers
  function showPage(id) {
    pages.forEach(p => p.style.display = (p.id === id ? "block" : "none"));
    navLinks.forEach(l => l.classList.toggle("active", l.dataset.target === id));
    if (window.innerWidth < 900) nav.style.display = "none";
    if (id === "usuarios") renderUsuarios();
    if (id === "doacoes") renderDoacoes();
    if (id === "inicio") loadKPIs();
  }

  navLinks.forEach(link => {
    link.addEventListener("click", (e) => { e.preventDefault(); showPage(link.dataset.target); });
  });

  menuToggle.addEventListener("click", () => {
    nav.style.display = nav.style.display === "flex" ? "none" : "flex";
  });

  // token helper
  function getToken() { return localStorage.getItem("auth_token"); }
  function setToken(t) { if (t) localStorage.setItem("auth_token", t); else localStorage.removeItem("auth_token"); }

  // safe fetch with optional JWT
  async function apiFetch(url, opts = {}) {
    opts.headers = opts.headers || {};
    const token = getToken();
    if (token) opts.headers["Authorization"] = `Bearer ${token}`;
    try {
      const res = await fetch(url, opts);
      if (!res.ok) {
        const txt = await res.text().catch(()=>"");
        throw new Error(`${res.status} ${res.statusText} ${txt}`);
      }
      const ct = res.headers.get("content-type") || "";
      if (ct.includes("application/json")) return await res.json();
      return await res.text();
    } catch (err) {
      console.error("API error:", err);
      throw err;
    }
  }

  /* ================= USERS CRUD ================= */
  async function renderUsuarios() {
    if (!listaUsuarios) return;
    listaUsuarios.innerHTML = "<p>Carregando usuários...</p>";
    try {
      const users = await apiFetch(ENDPOINTS.usuarios);
      if (!users || !users.length) return listaUsuarios.innerHTML = "<p>Nenhum usuário.</p>";
      listaUsuarios.innerHTML = users.map(u => `
        <div class="donation-card">
          <div class="card-body">
            <strong>${escapeHtml(u.nome)}</strong>
            <small class="muted">${escapeHtml(u.email)}</small>
            <div class="card-actions">
              <button class="btn btn-outline" data-id="${u.id}" data-action="edit-user">Editar</button>
              <button class="btn btn-ghost" data-id="${u.id}" data-action="del-user">Excluir</button>
            </div>
          </div>
        </div>
      `).join("");

      // hooks
      listaUsuarios.querySelectorAll("[data-action='del-user']").forEach(b => {
        b.addEventListener("click", async () => {
          const id = b.dataset.id;
          if (!confirm("Excluir usuário?")) return;
          try { await apiFetch(`${ENDPOINTS.usuarios}/${id}`, { method: "DELETE" }); alert("Removido"); renderUsuarios(); }
          catch { alert("Erro ao excluir (veja console)"); }
        });
      });

      listaUsuarios.querySelectorAll("[data-action='edit-user']").forEach(b => {
        b.addEventListener("click", async () => {
          const id = b.dataset.id;
          const novoNome = prompt("Novo nome:");
          const novoEmail = prompt("Novo email:");
          if (!novoNome || !novoEmail) return;
          try {
            await apiFetch(`${ENDPOINTS.usuarios}/${id}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ nome: novoNome, email: novoEmail })
            });
            alert("Atualizado");
            renderUsuarios();
          } catch { alert("Erro ao atualizar"); }
        });
      });

    } catch (err) {
      listaUsuarios.innerHTML = "<p>Erro ao carregar usuários. Veja console.</p>";
    }
  }

  if (btnCriarUsuario) {
    btnCriarUsuario.addEventListener("click", async () => {
      const nome = (nomeUsuario.value || "").trim();
      const email = (emailUsuario.value || "").trim();
      const senha = (senhaUsuario.value || "").trim();
      if (!nome || !email || !senha) return alert("Preencha nome, email e senha.");
      try {
        await apiFetch(ENDPOINTS.usuarios, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nome, email, senha })
        });
        nomeUsuario.value = emailUsuario.value = senhaUsuario.value = "";
        alert("Usuário criado");
        renderUsuarios();
        showPage("usuarios");
      } catch (err) {
        alert("Erro ao criar usuário. Veja console.");
      }
    });
  }

  /* ================= DOAÇÕES CRUD (com imagem base64) ================= */
  let imagemBase64 = "";
  if (imgDoacao) {
    imgDoacao.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) { imagemBase64 = ""; previewImg.innerHTML = ""; return; }
      const reader = new FileReader();
      reader.onload = () => {
        imagemBase64 = reader.result;
        previewImg.innerHTML = `<img src="${imagemBase64}" style="max-width:160px;border-radius:8px">`;
      };
      reader.readAsDataURL(file);
    });
  }

  async function renderDoacoes() {
    if (!listaDoacoes) return;
    listaDoacoes.innerHTML = "<p>Carregando doações...</p>";
    try {
      const ds = await apiFetch(ENDPOINTS.doacoes);
      if (!ds || !ds.length) return listaDoacoes.innerHTML = "<p>Nenhuma doação.</p>";
      listaDoacoes.innerHTML = ds.map(d => `
        <article class="donation-card">
          <img src="${d.imagem || 'https://via.placeholder.com/400x250/27a745/ffffff?text=Doacao'}" alt="${escapeHtml(d.titulo||d.nome||'Doação')}">
          <div class="card-body">
            <h3>${escapeHtml(d.titulo||d.nome||'--')}</h3>
            <p class="muted">${escapeHtml(d.descricao||'')}</p>
            <small class="muted">${escapeHtml(d.categoria||'')}</small>
            <div class="card-actions">
              <button class="btn btn-outline" data-id="${d.id}" data-action="edit-do">Editar</button>
              <button class="btn btn-ghost" data-id="${d.id}" data-action="del-do">Excluir</button>
            </div>
          </div>
        </article>
      `).join("");

      // hooks
      listaDoacoes.querySelectorAll("[data-action='del-do']").forEach(b => {
        b.addEventListener("click", async () => {
          const id = b.dataset.id;
          if (!confirm("Excluir doação?")) return;
          try { await apiFetch(`${ENDPOINTS.doacoes}/${id}`, { method: "DELETE" }); alert("Excluído"); renderDoacoes(); }
          catch { alert("Erro ao excluir"); }
        });
      });

      listaDoacoes.querySelectorAll("[data-action='edit-do']").forEach(b => {
        b.addEventListener("click", async () => {
          const id = b.dataset.id;
          const novoTitulo = prompt("Novo título:");
          const novaDescricao = prompt("Nova descrição:");
          if (!novoTitulo || !novaDescricao) return;
          try {
            await apiFetch(`${ENDPOINTS.doacoes}/${id}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ titulo: novoTitulo, descricao: novaDescricao })
            });
            alert("Atualizado");
            renderDoacoes();
          } catch { alert("Erro ao atualizar"); }
        });
      });

    } catch (err) {
      listaDoacoes.innerHTML = "<p>Erro ao carregar doações. Veja console.</p>";
    }
  }

  if (btnCriarDoacao) {
    btnCriarDoacao.addEventListener("click", async () => {
      const titulo = (tituloDoacao.value || "").trim();
      const descricao = (descricaoDoacao.value || "").trim();
      const categoria = (categoriaDoacao.value || "Outros").trim();
      if (!titulo || !descricao) return alert("Preencha título e descrição.");
      const payload = {
        titulo,
        descricao,
        categoria,
        status: "pendente",
        data_cadastro: new Date().toISOString(),
        imagem: imagemBase64 || null
      };
      try {
        await apiFetch(ENDPOINTS.doacoes, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        tituloDoacao.value = descricaoDoacao.value = ""; categoriaDoacao.value = "Outros";
        imgDoacao.value = ""; previewImg.innerHTML = ""; imagemBase64 = "";
        alert("Doação criada");
        renderDoacoes();
        showPage("doacoes");
      } catch {
        alert("Erro ao criar doação. Veja console.");
      }
    });
  }

  /* ================ LOGIN (JWT) ================ */
  if (btnLogin) {
    btnLogin.addEventListener("click", async () => {
      const email = (loginEmail.value || "").trim();
      const senha = (loginSenha.value || "").trim();
      if (!email || !senha) return loginMsg && (loginMsg.textContent = "Preencha email e senha");
      try {
        const res = await fetch(ENDPOINTS.login, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, senha })
        });
        if (!res.ok) {
          loginMsg.style.color = "red";
          loginMsg.textContent = "Credenciais inválidas";
          return;
        }
        const data = await res.json();
        if (data.token) { setToken(data.token); loginMsg.style.color = "green"; loginMsg.textContent = "Logado com sucesso"; showPage("usuarios"); renderUsuarios(); }
        else { loginMsg.style.color = "red"; loginMsg.textContent = "Resposta inválida do servidor"; }
      } catch (err) {
        console.error(err);
        loginMsg.style.color = "red";
        loginMsg.textContent = "Erro no login (veja console)";
      }
    });
  }

  /* KPIs simples */
  async function loadKPIs() {
    try {
      const doacoes = await apiFetch(ENDPOINTS.doacoes);
      kpiItems.textContent = doacoes.length || 0;
      kpiFamilies.textContent = "—";
      kpiConnections.textContent = "—";
    } catch {
      kpiItems.textContent = "—";
    }
  }

  /* utilities */
  function escapeHtml(s="") {
    return String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
  }

  // initial render
  loadKPIs();
  renderUsuarios();
  renderDoacoes();
  showPage("inicio");
});

// global helpers used by inline prompts
function navigateTo(id) {
  const el = document.querySelector(`.nav-link[data-target="${id}"]`);
  if (el) el.click();
}
function getToken() { return localStorage.getItem("auth_token"); }
function setToken(t) { if (t) localStorage.setItem("auth_token", t); else localStorage.removeItem("auth_token"); }
