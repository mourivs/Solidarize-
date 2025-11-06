const API_URL = "http://localhost:8080/usuarios";

// 🔹 READ - Buscar todos os usuários
async function getUsuarios() {
  const response = await fetch(API_URL);
  return await response.json();
}

// 🔹 CREATE - Adicionar novo usuário/doação
async function createUsuario(dados) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dados)
  });
  return await response.json();
}

// 🔹 UPDATE - Atualizar um registro existente
async function updateUsuario(id, dados) {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(dados)
  });
  return await response.json();
}

// 🔹 DELETE - Deletar um usuário/doação
async function deleteUsuario(id) {
  const response = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
  return response.ok;
}
