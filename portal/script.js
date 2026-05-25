// ==========================================
// [BMO] CORE SYSTEM & NAVIGATION (SPA)
// ==========================================

// Funcția de rutare (Single Page Application)
async function navigate(pageName) {
    const contentArea = document.getElementById('bmo-content');
    if (!contentArea) return;
    
    try {
        contentArea.innerHTML = '<h2 class="loading">Se încarcă ' + pageName + '...</h2>';
        
        const response = await fetch(pageName);
        if (!response.ok) {
            throw new Error(`Eroare HTTP: ${response.status}`);
        }
        
        const html = await response.text();
        contentArea.innerHTML = html;

        // Declanșăm logica specifică paginii încărcate
        if (pageName === 'pages/dashboard.html') {
            incarcaDateDashboard();
        }
        if (pageName === 'pages/quiz.html' || pageName === 'quiz.html') {
            incarcaQuizuri();
        }

    } catch (error) {
        contentArea.innerHTML = `
            <div class="error-box">
                <h2>Eroare 404</h2>
                <p>Nu am putut încărca fișierul <b>${pageName}</b> de pe cardul SD.</p>
                <p>Detalii tehnice: ${error.message}</p>
            </div>
        `;
    }
}

// Când se deschide prima dată pagina, încărcăm automat Dashboard-ul
window.onload = () => {
    navigate('pages/dashboard.html');
};

// ==========================================
// [BMO] DASHBOARD LOGIC
// ==========================================

async function incarcaDateDashboard() {
    const ramElement = document.getElementById('dash-ram');
    if (!ramElement) return; // Scut în caz că nu suntem pe dashboard

    try {
        ramElement.innerText = "Se încarcă...";
        const response = await fetch('/api/status');
        if (!response.ok) throw new Error("Nu am putut contacta serverul BMO.");

        const data = await response.json();

        document.getElementById('dash-ram').innerText = data.ram;
        document.getElementById('dash-uptime').innerText = data.uptime;
        document.getElementById('dash-battery').innerText = data.battery;
        
        document.getElementById('dash-sd-status').innerText = data.sd_status;
        document.getElementById('dash-sd-total').innerText = data.sd_total;
        document.getElementById('dash-sd-free').innerText = data.sd_free;
        
        document.getElementById('dash-ip').innerText = data.ip;
        document.getElementById('dash-wifi').innerText = data.wifi;
        document.getElementById('dash-state').innerText = data.state;

    } catch (error) {
        console.error("Eroare la aducerea datelor:", error);
        const stateEl = document.getElementById('dash-state');
        if(stateEl) {
            stateEl.innerText = "EROARE CONEXIUNE";
            stateEl.style.color = "#ff6b6b";
        }
    }
}

// ==========================================
// [BMO] MANAGEMENT OPERATIONS (Restart / Commands)
// ==========================================

async function trimiteComanda(endpoint) {
    if (!confirm("Ești sigur că vrei să trimiți această comandă către BMO?")) return;
    
    try {
        const response = await fetch(endpoint, { method: 'POST' });
        if (response.ok) {
            alert("Comandă executată cu succes! BMO se resetează...");
        } else {
            alert("BMO a refuzat comanda.");
        }
    } catch (error) {
        console.error("Eroare la trimiterea comenzii:", error);
        alert("Nu s-a putut comunica cu consola.");
    }
}

// ==========================================
// [BMO] QUIZ MANAGER LOGIC
// ==========================================

let intrebariQuiz = []; 

async function incarcaQuizuri() {
    const container = document.getElementById('quiz-list');
    if (!container) return; 

    container.innerHTML = '<p style="opacity: 0.7;">Se descarcă întrebările de pe cardul SD...</p>';

    try {
        const response = await fetch('/intrebari.json?t=' + Date.now()); 
        
        if (!response.ok) {
            intrebariQuiz = []; 
        } else {
            const text = await response.text(); 
            if (!text || text.trim() === "") {
                intrebariQuiz = [];
            } else {
                intrebariQuiz = JSON.parse(text);
            }
        }
        renderQuizuri(); 
    } catch (error) {
        console.error("Eroare la descărcare:", error);
        container.innerHTML = '<p style="color: #ff6b6b;">Eroare de comunicare cu BMO la citirea JSON.</p>';
    }
}

function renderQuizuri() {
    const container = document.getElementById('quiz-list');
    if (!container) return;

    container.innerHTML = '';

    if (intrebariQuiz.length === 0) {
        container.innerHTML = '<p style="opacity: 0.7;">Baza de date este goală. Adaugă prima întrebare!</p>';
        return;
    }

    intrebariQuiz.forEach((item, index) => {
        const indexCorect = parseInt(item.corect);
        const textVariantaCorecta = item.variante[indexCorect] || "Nedefinită";

        const div = document.createElement('div');
        div.style.borderBottom = "1px solid rgba(255,255,255,0.1)";
        div.style.paddingBottom = "15px";
        div.style.marginBottom = "15px";

        div.innerHTML = `
            <h4 style="margin-bottom: 10px;">Q${index + 1}: ${item.intrebare}</h4>
            <ul style="list-style: none; padding-left: 0; opacity: 0.9; margin-bottom: 10px;">
                <li>1. ${item.variante[0]}</li>
                <li>2. ${item.variante[1]}</li>
                <li>3. ${item.variante[2]}</li>
                <li>4. ${item.variante[3]}</li>
            </ul>
            <p><strong>Răspuns Corect:</strong> <span style="color: #4CAF50;">Varianta ${indexCorect + 1} (${textVariantaCorecta})</span></p>
            <button class="btn-action" style="background-color: #ff4757; color: white; border: none; padding: 5px 10px; cursor: pointer; border-radius: 4px;" onclick="stergeIntrebare(${index})">🗑️ Șterge</button>
        `;
        container.appendChild(div);
    });
}

async function adaugaIntrebare() {
    const q = document.getElementById('q-text').value;
    const v1 = document.getElementById('q-opt0').value;
    const v2 = document.getElementById('q-opt1').value;
    const v3 = document.getElementById('q-opt2').value;
    const v4 = document.getElementById('q-opt3').value;
    const ans = document.getElementById('q-ans').value; 

    if (!q || !v1 || !v2 || !v3 || !v4) {
        alert("Te rog completează întrebarea și toate cele 4 variante!");
        return;
    }

    intrebariQuiz.push({
        intrebare: q,
        variante: [v1, v2, v3, v4],
        corect: ans
    });

    // Resetăm formularul
    document.getElementById('q-text').value = '';
    document.getElementById('q-opt0').value = '';
    document.getElementById('q-opt1').value = '';
    document.getElementById('q-opt2').value = '';
    document.getElementById('q-opt3').value = '';
    document.getElementById('q-ans').value = '0';

    updateCounter('q-text', 'counter-q', 60);

    renderQuizuri();
    await salveazaPeBMO();
}

// SCUT URIAȘ: Mapăm și vechiul nume de funcție în caz că HTML-ul tău o cere încă pe aceasta!
function salveazaIntrebare() {
    adaugaIntrebare();
}

async function stergeIntrebare(index) {
    if(confirm("Ești sigur că vrei să ștergi această întrebare?")) {
        intrebariQuiz.splice(index, 1);
        renderQuizuri();
        await salveazaPeBMO();
    }
}

async function salveazaPeBMO() {
    const btn = document.querySelector('.submit-btn'); 
    if (btn) {
        btn.innerText = "⏳ Se salvează pe SD...";
        btn.disabled = true;
    }

    try {
        const payload = JSON.stringify(intrebariQuiz);
        const response = await fetch('/api/save_questions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payload
        });

        if (!response.ok) throw new Error("Eroare de la ESP32");
        
    } catch (error) {
        console.error("Eroare la salvare:", error);
        alert("Eroare la scrierea datelor pe cardul SD.");
    } finally {
        if (btn) {
            btn.innerText = "> Salvează pe SD";
            btn.disabled = false;
        }
    }
}


// Funcție dinamică pentru actualizarea oricărui contor de caractere
function updateCounter(inputId, counterId, maxLength) {
    const input = document.getElementById(inputId);
    const counter = document.getElementById(counterId);
    
    if (input && counter) {
        const currentLength = input.value.length;
        counter.innerText = currentLength + '/' + maxLength;
        
        // Când ajungi la ultimele 5 caractere, textul se face roșu pentru avertizare
        if (currentLength >= maxLength - 5) {
            counter.style.color = '#ff4757'; // Roșu BMO
            counter.style.fontWeight = 'bold';
        } else {
            counter.style.color = '#888';
            counter.style.fontWeight = 'normal';
        }
    }
}