let data = JSON.parse(localStorage.getItem("symptoms")) || [];

// 🔹 ADD SYMPTOM
function addSymptom() {
  const symptom = document.getElementById("symptom").value;
  const severity = document.getElementById("severity").value;

  if (!symptom || !severity) {
    alert("Please fill all fields");
    return;
  }

  const entry = {
    symptom: symptom.toLowerCase(),
    severity: Number(severity),
    date: new Date().toLocaleDateString()
  };

  data.push(entry);
  localStorage.setItem("symptoms", JSON.stringify(data));

  render();
}

// 🔹 SHOW HISTORY
function render() {
  const list = document.getElementById("history");
  list.innerHTML = "";

  data.forEach(item => {
    const li = document.createElement("li");
    li.innerText = `${item.date} - ${item.symptom} (Severity: ${item.severity})`;
    list.appendChild(li);
  });
}

// 🔹 PATTERN DETECTION
function analyzePatterns() {
  let count = {};
  let warnings = [];

  data.forEach(d => {
    count[d.symptom] = (count[d.symptom] || 0) + 1;
  });

  for (let symptom in count) {
    if (count[symptom] >= 3) {
      warnings.push(`${symptom} repeated for ${count[symptom]} days`);
    }
  }

  return warnings;
}

// 🔹 SEVERITY TREND
function checkSeverityTrend() {
  let increasing = false;

  for (let i = 1; i < data.length; i++) {
    if (data[i].severity > data[i - 1].severity) {
      increasing = true;
    }
  }

  return increasing;
}

// 🔹 GEMINI API CALL
async function getAIResponse(summary) {
  const API_KEY = "API_KEY"; // 👈 paste your key

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: summary
            }]
          }]
        })
      }
    );

    const data = await response.json();

    return data.candidates?.[0]?.content?.parts?.[0]?.text || null;

  } catch (error) {
    console.error("AI Error:", error);
    return null;
  }
}

// 🔹 MAIN ANALYZE FUNCTION
async function analyze() {
  const loading = document.getElementById("loading");
  const resultDiv = document.getElementById("result");

  loading.classList.remove("hidden");
  resultDiv.innerHTML = "";

  setTimeout(async () => {

    const warnings = analyzePatterns();
    const trend = checkSeverityTrend();

    let resultHTML = "<h3>🧠 Analysis Result</h3>";

    if (warnings.length === 0 && !trend) {
      resultHTML += "<p>✅ No major patterns detected.</p>";
    } else {
      resultHTML += `<p>⚠️ ${warnings.join("<br>")}</p>`;

      if (trend) {
        resultHTML += "<p>⚠️ Severity is increasing over time.</p>";
      }

      // 🔥 AI PROMPT
      const summary = `
User symptom data:
${JSON.stringify(data)}

Detected patterns:
${warnings.join(", ")}

Explain clearly:
1. What might be happening
2. Risk level (Low / Medium / High)
3. What the user should do

IMPORTANT: Do NOT give medical diagnosis.
`;

      const aiText = await getAIResponse(summary);

      if (aiText) {
        resultHTML += `<h4>🤖 AI Insight</h4><p>${aiText}</p>`;
      } else {
        resultHTML += `
        <h4>💡 Suggestion</h4>
        <p>
        Based on your symptom history, there is a recurring pattern that may require attention.
        Please monitor your condition and consult a doctor if symptoms persist.
        </p>`;
      }
    }

    loading.classList.add("hidden");
    resultDiv.innerHTML = resultHTML;

  }, 2000);
}

// INIT
render();