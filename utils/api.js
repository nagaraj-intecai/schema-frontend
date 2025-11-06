
const API_BASE_URL = "http://localhost:5000/api";


export const registerUser = async (formData) => {
  const res = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(formData),
  });
  return res.json();
};

export const loginUser = async (formData) => {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(formData),
  });
  return res.json();
};


export const askAI = async (prompt) => {
  const res = await fetch(`${API_BASE_URL}/ai/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });

  if (!res.ok) throw new Error("Failed to fetch AI response");

  const data = await res.json();
  console.log("🧠 OpenAI raw response:", data);
  return data.reply;
};


export const askGemini = async (prompt) => {
  const res = await fetch(`${API_BASE_URL}/gemini/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });

  if (!res.ok) throw new Error("Failed to fetch Gemini response");

  const data = await res.json();
  console.log("🧠 Gemini raw response:", data);
  return data.reply || "⚠️ No Gemini reply";
};

