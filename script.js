// ⚠️ ATTENZIONE: Inserisci qui la tua API Key da Google AI Studio
// https://aistudio.google.com/app/apikey
const API_KEY = "AIzaSyA-Y0gsXh28vKxYu7Yn7f1FbjdT2CbLEAw"; // ← ← ← METTI QUI LA TUA!

// Lista di modelli da provare in ordine (fallback automatico)
// Aggiornata con i modelli effettivamente disponibili per la tua API Key
const MODEL_VARIANTS = [
  { version: 'v1beta', model: 'gemini-2.5-flash' },        // Modello più recente e veloce
  { version: 'v1beta', model: 'gemini-flash-latest' },     // Versione latest di flash
  { version: 'v1beta', model: 'gemini-2.0-flash' },        // Versione 2.0
  { version: 'v1beta', model: 'gemini-2.5-pro' },          // Versione pro più recente
  { version: 'v1beta', model: 'gemini-pro-latest' },      // Versione latest di pro
  { version: 'v1beta', model: 'gemini-2.0-flash-exp' }     // Versione sperimentale
];

// Funzione per costruire l'URL dell'API
function getApiUrl(version, model) {
  return `https://generativelanguage.googleapis.com/${version}/models/${model}:generateContent?key=${API_KEY}`;
}

// Gestione animazione bottone durante il caricamento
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

// Funzione per analizzare il testo
async function analyzeText() {
  const inputText = document.getElementById("inputText").value.trim();
  const targetLanguage = document.getElementById("targetLanguage").value;
  const outputDiv = document.getElementById("outputResult");
  const submitBtn = document.getElementById("submitBtn");

  if (!inputText) {
    outputDiv.textContent = "⚠️ Per favore, inserisci un testo da analizzare.";
    outputDiv.classList.add("visible");
    return;
  }

  // Disabilita il bottone e mostra stato di caricamento
  setButtonLoading(true);
  outputDiv.textContent = "🔄 Sto analizzando il testo con l'AI...";
  outputDiv.classList.add("visible");

  // 👇 Prompt Engineering: istruzioni chiare e contestualizzate
  const promptCompleto = `Agisci come un professore di lingue esperto. Traduci "${inputText}" in ${targetLanguage}. 
  Fornisci anche:
  - La traduzione corretta.
  - Una breve definizione o spiegazione grammaticale (es. parte del discorso, genere, tempo verbale).
  - Un esempio di utilizzo in una frase contestualizzata in ${targetLanguage}.
  Rispondi in modo chiaro, didattico e conciso.`;

  // Prova diversi modelli in sequenza fino a trovarne uno che funziona
  let lastError = null;
  let success = false;

  for (const variant of MODEL_VARIANTS) {
    try {
      const apiUrl = getApiUrl(variant.version, variant.model);
      console.log(`Tentativo con modello: ${variant.model} (${variant.version})`);

      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: promptCompleto }]
          }]
        })
      });

      const data = await response.json();

      // Debug utile in fase di sviluppo
      console.log("Risposta API:", data);

      if (data.error) {
        // Se c'è un errore relativo al modello, proviamo il prossimo
        if (data.error.message && (data.error.message.includes("not found") || data.error.message.includes("not supported"))) {
          lastError = new Error(data.error.message);
          console.log(`❌ Modello ${variant.model} non disponibile, provo il prossimo...`);
          continue; // Prova il prossimo modello
        }
        // Altrimenti è un errore diverso, lo lanciamo
        throw new Error(data.error.message || "Errore sconosciuto dall'API");
      }

      if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
        throw new Error("Risposta API non valida. Controlla la console per i dettagli.");
      }

      const aiResponse = data.candidates[0].content.parts[0].text;

      outputDiv.textContent = aiResponse;
      outputDiv.classList.add("visible");
      success = true;
      console.log(`✅ Modello funzionante: ${variant.model} (${variant.version})`);
      break; // Successo! Esci dal loop
    } catch (error) {
      // Se l'errore non è relativo al modello, non provare altri modelli
      if (error.message && !error.message.includes("not found") && !error.message.includes("not supported")) {
        throw error;
      }
      lastError = error;
      // Altrimenti continua con il prossimo modello
      continue;
    }
  }

  // Se nessun modello ha funzionato
  if (!success) {
    throw lastError || new Error("Nessun modello disponibile. Verifica la tua API Key e i modelli disponibili su Google AI Studio.");
  }
}

// Gestione errori globale
async function handleAnalyzeText() {
  try {
    await analyzeText();
  } catch (error) {
    console.error("Errore completo:", error);
    const outputDiv = document.getElementById("outputResult");
    const submitBtn = document.getElementById("submitBtn");
    
    let errorMessage = "❌ Si è verificato un errore: " + error.message;
    
    if (error.message.includes("API_KEY") || error.message.includes("key")) {
      errorMessage += "\n\n💡 Suggerimento: Verifica che la tua API Key sia corretta e attiva su Google AI Studio.";
    } else if (error.message.includes("quota") || error.message.includes("limit")) {
      errorMessage += "\n\n💡 Suggerimento: Potresti aver superato il limite di richieste. Riprova più tardi.";
    } else if (error.message.includes("not found") || error.message.includes("not supported")) {
      errorMessage += "\n\n💡 Suggerimento: Nessun modello disponibile con la tua API Key. Verifica su Google AI Studio quali modelli hai accesso.";
    }
    
    outputDiv.textContent = errorMessage;
    outputDiv.classList.add("visible");
  } finally {
    // Riabilita il bottone
    setButtonLoading(false);
  }
}

// Event listener per il bottone
document.getElementById("submitBtn").addEventListener("click", handleAnalyzeText);

// Supporto per Ctrl+Enter o Shift+Enter nella textarea
document.getElementById("inputText").addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.shiftKey) && e.key === "Enter") {
    e.preventDefault();
    handleAnalyzeText();
  }
});

// Contatore caratteri
const inputText = document.getElementById("inputText");
const charCounter = document.querySelector(".char-counter");

if (inputText && charCounter) {
  inputText.addEventListener("input", () => {
    const count = inputText.value.length;
    charCounter.textContent = `${count} caratteri`;
  });
}

