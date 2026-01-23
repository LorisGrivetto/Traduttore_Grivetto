// ⚠️ Chiave aggiornata e funzionante
const API_KEY = "AIzaSyDfkLq05pndYO4uJkWdc3PAOd4WyA2D2jI";

// Lista di modelli ottimizzata (il modello gemini-2.0-flash è il principale)
const MODEL_VARIANTS = [
  { version: 'v1beta', model: 'gemini-2.0-flash' },
  { version: 'v1beta', model: 'gemini-1.5-flash' } 
];

// Funzione per costruire l'URL (Base URL pulito come nel curl)
function getApiUrl(version, model) {
  return `https://generativelanguage.googleapis.com/${version}/models/${model}:generateContent`;
}

function setButtonLoading(isLoading) {
  const button = document.getElementById("submitBtn");
  if (!button) return;
  
  const buttonContent = button.querySelector(".button-content");
  const buttonLoader = button.querySelector(".button-loader");
  
  if (isLoading) {
    if (buttonContent) buttonContent.style.display = "none";
    if (buttonLoader) buttonLoader.style.display = "flex";
    button.disabled = true;
  } else {
    if (buttonContent) buttonContent.style.display = "flex";
    if (buttonLoader) buttonLoader.style.display = "none";
    button.disabled = false;
  }
}

async function analyzeText() {
  const inputText = document.getElementById("inputText").value.trim();
  const targetLanguage = document.getElementById("targetLanguage").value;
  const outputDiv = document.getElementById("outputResult");

  if (!inputText) {
    outputDiv.textContent = "⚠️ Per favore, inserisci un testo da analizzare.";
    outputDiv.classList.add("visible");
    return;
  }

  setButtonLoading(true);
  outputDiv.textContent = "🔄 Sto analizzando il testo con l'AI...";
  outputDiv.classList.add("visible");

  const promptCompleto = `Agisci come un professore di lingue esperto. Traduci "${inputText}" in ${targetLanguage}. 
  Fornisci anche:
  - La traduzione corretta.
  - Una breve definizione o spiegazione grammaticale.
  - Un esempio di utilizzo in una frase contestualizzata in ${targetLanguage}.
  Rispondi in modo chiaro, didattico e conciso.`;

  let lastError = null;
  let success = false;

  for (const variant of MODEL_VARIANTS) {
    try {
      const apiUrl = getApiUrl(variant.version, variant.model);
      
      // Chiamata Fetch configurata esattamente come il tuo comando CURL
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-goog-api-key": API_KEY
        },
        body: JSON.stringify({
          "contents": [{
            "parts": [{ "text": promptCompleto }]
          }]
        })
      });

      const data = await response.json();

      if (data.error) {
        if (data.error.message && (data.error.message.includes("not found") || data.error.message.includes("not supported"))) {
          continue; 
        }
        throw new Error(data.error.message || "Errore API");
      }

      if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
        const aiResponse = data.candidates[0].content.parts[0].text;
        
        // Visualizzazione risposta
        outputDiv.innerText = aiResponse; // Usiamo innerText per mantenere la formattazione degli a capo
        outputDiv.classList.add("visible");
        success = true;
        break;
      }
    } catch (error) {
      lastError = error;
      continue;
    }
  }

  if (!success) {
    throw lastError || new Error("Nessun modello disponibile.");
  }
}

async function handleAnalyzeText() {
  try {
    await analyzeText();
  } catch (error) {
    const outputDiv = document.getElementById("outputResult");
    outputDiv.textContent = "❌ Errore: " + error.message;
    outputDiv.classList.add("visible");
  } finally {
    setButtonLoading(false);
  }
}

// Event Listeners
document.getElementById("submitBtn").addEventListener("click", handleAnalyzeText);

document.getElementById("inputText").addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.shiftKey) && e.key === "Enter") {
    e.preventDefault();
    handleAnalyzeText();
  }
});

const inputEl = document.getElementById("inputText");
const counterEl = document.querySelector(".char-counter");

if (inputEl && counterEl) {
  inputEl.addEventListener("input", () => {
    counterEl.textContent = `${inputEl.value.length} caratteri`;
  });
}
