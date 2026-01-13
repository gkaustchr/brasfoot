// --- DADOS ---
const TIMES_DB = [
    { id: 0, nome: "Meu Time", saldo: 1000, pontos: 0, v: 0, sg: 0, jogadores: [
        { nome: "Alisson", pos: "GOL", atk: 5, def: 90 },
        { nome: "Marquinhos", pos: "DEF", atk: 20, def: 85 },
        { nome: "Casemiro", pos: "MEI", atk: 55, def: 75 },
        { nome: "Neymar", pos: "ATA", atk: 92, def: 15 },
        { nome: "Vini Jr", pos: "ATA", atk: 90, def: 10 }
    ]},
    { id: 1, nome: "Flamengo", forca: 82, pontos: 0, v: 0, sg: 0, jogadores: [
        { nome: "Rossi", pos: "GOL", atk: 5, def: 82 },
        { nome: "David Luiz", pos: "DEF", atk: 15, def: 78 },
        { nome: "Arrascaeta", pos: "MEI", atk: 85, def: 30 },
        { nome: "Pedro", pos: "ATA", atk: 88, def: 10 }
    ]}
];

const MERCADO_JOGADORES = [
    { nome: "Mbappé", atk: 98, def: 10, preco: 900 },
    { nome: "De Bruyne", atk: 85, def: 70, preco: 750 },
    { nome: "Van Dijk", atk: 15, def: 95, preco: 800 }
];

let playerTime = TIMES_DB[0];
let matchStats = {};

// --- NAVEGAÇÃO ---
function showTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(t => t.style.display = 'none');
    document.getElementById(tabId).style.display = 'block';
    if(tabId === 'tab-elenco') renderElenco();
    if(tabId === 'tab-mercado') renderMercado();
    if(tabId === 'tab-tabela') renderTabela();
}

function renderElenco() {
    document.getElementById('lista-elenco').innerHTML = playerTime.jogadores.map(j => `
        <div class="card"><h4>${j.nome}</h4><p>${j.pos} | ATK: ${j.atk} DEF: ${j.def}</p></div>
    `).join('');
}

function renderMercado() {
    document.getElementById('lista-mercado').innerHTML = MERCADO_JOGADORES.map((j, i) => `
        <div class="card"><h4>${j.nome}</h4><p>ATK: ${j.atk} DEF: ${j.def}</p><p>R$ ${j.preco}</p>
        <button onclick="comprarJogador(${i})">CONTRATAR</button></div>
    `).join('');
}

function comprarJogador(idx) {
    const j = MERCADO_JOGADORES[idx];
    if(playerTime.saldo >= j.preco) {
        playerTime.saldo -= j.preco;
        playerTime.jogadores.push({...j, pos: j.atk > j.def ? "ATA" : "DEF"});
        document.getElementById('meuSaldo').innerText = "R$ " + playerTime.saldo;
        renderMercado();
        alert(j.nome + " contratado!");
    } else alert("Saldo insuficiente!");
}

function renderTabela() {
    const p = [...TIMES_DB].sort((a,b) => b.pontos - a.pontos || b.sg - a.sg);
    document.querySelector('#tabela-pontos tbody').innerHTML = p.map((t, i) => `
        <tr><td>${i+1}</td><td>${t.nome}</td><td>${t.pontos}</td><td>1</td><td>${t.v}</td><td>${t.sg}</td></tr>
    `).join('');
}

// --- ENGINE ---
const canvas = document.getElementById('campo');
const ctx = canvas.getContext('2d');

const engine = {
    minuto: 0, rodando: false, pausado: false, ment: 1.0,
    casa: null, visitante: null, golsC: 0, golsV: 0,
    bola: { x: 350, y: 225, aX: 350, aY: 225 },
    jogadorBola: null, timeBola: 'casa',

    start() {
        if(this.rodando) return;
        this.casa = playerTime; this.visitante = TIMES_DB[1];
        this.rodando = true; this.minuto = 0; this.golsC = 0; this.golsV = 0;
        this.resetStats();
        
        document.getElementById('startMatchBtn').style.display = 'none';
        document.getElementById('end-screen').style.display = 'none';
        document.getElementById('match-log').innerHTML = "";
        
        const loop = setInterval(() => {
            if(!this.rodando) clearInterval(loop);
            else if(!this.pausado) this.processarMinuto();
        }, 1000);
        this.animar();
    },

    resetStats() {
        matchStats = {
            c: { chutes:0, chutesGol:0, faltas:0, amarela:0, vermelha:0, escanteio:0 },
            v: { chutes:0, chutesGol:0, faltas:0, amarela:0, vermelha:0, escanteio:0 }
        };
        this.atualizarPainelStats();
    },

    processarMinuto() {
        this.minuto++;
        document.getElementById('m-tempo').innerText = this.minuto.toString().padStart(2, '0') + "'";

        // Decidir posse
        this.timeBola = Math.random() > 0.5 ? 'c' : 'v';
        const tAtk = this.timeBola === 'c' ? this.casa : this.visitante;
        const tDef = this.timeBola === 'c' ? this.visitante : this.casa;
        this.jogadorBola = tAtk.jogadores[Math.floor(Math.random() * tAtk.jogadores.length)];

        let rng = Math.random() * 100;
        if(rng > 94) this.processarChute(tAtk, tDef);
        else if(rng > 90) this.processarFalta(tAtk, tDef);
        else if(rng > 87) this.processarEscanteio(tAtk);
        else {
            this.bola.aX = 100 + Math.random() * 500;
            this.bola.aY = 50 + Math.random() * 350;
        }

        this.atualizarPainelStats();
        if(this.minuto >= 90) this.finalizarPartida();
    },

    processarChute(tAtk, tDef) {
        matchStats[this.timeBola].chutes++;
        const goleiro = tDef.jogadores.find(j => j.pos === "GOL") || {nome: "Goleiro", def: 50};
        
        this.bola.aX = this.timeBola === 'c' ? 680 : 20;
        this.bola.aY = 225;

        if(Math.random() * this.jogadorBola.atk > Math.random() * goleiro.def + 20) {
            matchStats[this.timeBola].chutesGol++;
            this.marcarGol(this.jogadorBola);
        } else if(Math.random() > 0.5) {
            matchStats[this.timeBola].chutesGol++;
            this.log(`${goleiro.nome} defende chute de ${this.jogadorBola.nome}!`);
            this.exibirEvento("DEFESA!", "#fff");
        } else {
            this.log(`${this.jogadorBola.nome} chutou para fora.`);
        }
    },

    processarFalta(tAtk, tDef) {
        const infrator = tDef.jogadores[Math.floor(Math.random() * tDef.jogadores.length)];
        matchStats[this.timeBola === 'c' ? 'v' : 'c'].faltas++;
        
        let r = Math.random();
        if(r > 0.9) {
            matchStats[this.timeBola === 'c' ? 'v' : 'c'].vermelha++;
            this.log(`VERMELHO! ${infrator.nome} expulso por falta em ${this.jogadorBola.nome}!`, "red");
        } else if(r > 0.6) {
            matchStats[this.timeBola === 'c' ? 'v' : 'c'].amarela++;
            this.log(`Amarelo para ${infrator.nome}.`);
        } else {
            this.log(`Falta de ${infrator.nome} em ${this.jogadorBola.nome}.`);
        }
    },

    processarEscanteio(tAtk) {
        matchStats[this.timeBola].escanteio++;
        this.log(`Escanteio para o ${tAtk.nome}.`);
        this.bola.aX = this.timeBola === 'c' ? 690 : 10;
        this.bola.aY = 10;
    },

    marcarGol(autor) {
        this.pausado = true;
        if(this.timeBola === 'c') this.golsC++; else this.golsV++;
        document.getElementById('m-placar').innerText = `${this.golsC} - ${this.golsV}`;
        this.exibirEvento("GOL!", "#fbff00");
        this.log(`GOOOOL de ${autor.nome}!`, "#00ff00");
        this.bola.aX = 350; this.bola.aY = 225;
        setTimeout(() => this.pausado = false, 2000);
    },

    exibirEvento(txt, cor) {
        const el = document.getElementById('event-overlay');
        const tx = document.getElementById('event-text');
        tx.innerText = txt; tx.style.color = cor;
        el.classList.add('active'); canvas.classList.add('shake');
        setTimeout(() => { el.classList.remove('active'); canvas.classList.remove('shake'); }, 2000);
    },

    log(msg, cor) {
        const div = document.getElementById('match-log');
        div.innerHTML = `<div style="color:${cor || '#ccc'}">${this.minuto}' - ${msg}</div>` + div.innerHTML;
    },

    atualizarPainelStats() {
        const sC = matchStats.c; const sV = matchStats.v;
        const rows = [
            [sC.chutes, "Finalizações", sV.chutes],
            [sC.chutesGol, "No Gol", sV.chutesGol],
            [sC.escanteio, "Escanteios", sV.escanteio],
            [sC.faltas, "Faltas", sV.faltas],
            [sC.amarela, "Amarelos", sV.amarela],
            [sC.vermelha, "Vermelhos", sV.vermelha]
        ];
        document.getElementById('stats-body').innerHTML = rows.map(r => `
            <tr><td>${r[0]}</td><td class="stat-label">${r[1]}</td><td>${r[2]}</td></tr>
        `).join('');
    },

    finalizarPartida() {
        this.rodando = false;
        document.getElementById('end-screen').style.display = 'flex';
        document.getElementById('end-placar').innerText = `${this.golsC} x ${this.golsV}`;
        if(this.golsC > this.golsV) { this.casa.pontos += 3; this.casa.v++; }
        else if(this.golsC === this.golsV) { this.casa.pontos += 1; }
        this.casa.sg += (this.golsC - this.golsV);
        document.getElementById('startMatchBtn').style.display = 'block';
    },

    mudarMentalidade(v) { this.ment = parseFloat(v); },

    animar() {
        if(!this.rodando) return;
        ctx.fillStyle = "#2e7d32"; ctx.fillRect(0,0,700,450);
        ctx.strokeStyle = "rgba(255,255,255,0.4)"; ctx.lineWidth = 2;
        ctx.strokeRect(10,10,680,430); ctx.beginPath();
        ctx.moveTo(350,10); ctx.lineTo(350,440); ctx.stroke();
        ctx.beginPath(); ctx.arc(350,225,50,0,Math.PI*2); ctx.stroke();

        this.bola.x += (this.bola.aX - this.bola.x) * 0.1;
        this.bola.y += (this.bola.aY - this.bola.y) * 0.1;
        
        ctx.fillStyle = "#fff"; ctx.beginPath();
        ctx.arc(this.bola.x, this.bola.y, 6, 0, Math.PI*2); ctx.fill();

        const lbl = document.getElementById('player-label');
        lbl.style.left = this.bola.x + "px"; lbl.style.top = this.bola.y + "px";
        lbl.innerText = this.jogadorBola ? this.jogadorBola.nome : "";

        requestAnimationFrame(() => this.animar());
    }
};

function showMatchPane(p) {
    document.getElementById('match-log').style.display = p === 'log' ? 'block' : 'none';
    document.getElementById('match-stats').style.display = p === 'stats' ? 'block' : 'none';
}

showTab('tab-elenco');