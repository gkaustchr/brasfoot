const TICKS_PER_SECOND = 3;
const MATCH_TIME = 45;
const INTERVAL_TIME = 15;
const ENERGY_MAIN = 0.4;
const ENERGY_SUPPORT = 0.2;
const ENERGY_DEF = 0.1;

let state = {
  tick: 0,
  second: 0,
  half: 0,
  running: false,
  possession: "home",
  score: { home: 0, away: 0 },
  ballPosition: { x: 50, y: 50 },
  playerWithBall: null
};

// ----------------- TEAMS -----------------
const home = createTeam("Casa", "4-3-3", "Equilibrado");
const away = createTeam("Fora", "4-4-2", "Equilibrado");

function createTeam(name, tactic, style) {
  const positions = assignPositions(tactic);
  return {
    name,
    tactic,
    style,
    players: Array.from({length:11},(_,i)=>({
      name: `${name} Jogador ${i+1}`,
      position: positions[i].role,
      x: positions[i].x,
      y: positions[i].y,
      energy:100,
      rating: Math.floor(60+Math.random()*40),
      morale: 100,
      cards:0
    }))
  };
}

function assignPositions(tactic){
  // Simple example: only 4-3-3 or 4-4-2
  let arr=[];
  if(tactic==="4-3-3"){
    arr.push({role:"GK",x:5,y:50});
    arr.push({role:"DEF",x:15,y:20});
    arr.push({role:"DEF",x:15,y:40});
    arr.push({role:"DEF",x:15,y:60});
    arr.push({role:"DEF",x:15,y:80});
    arr.push({role:"MID",x:40,y:20});
    arr.push({role:"MID",x:40,y:50});
    arr.push({role:"MID",x:40,y:80});
    arr.push({role:"ATT",x:70,y:30});
    arr.push({role:"ATT",x:70,y:50});
    arr.push({role:"ATT",x:70,y:70});
  } else { // 4-4-2
    arr.push({role:"GK",x:5,y:50});
    arr.push({role:"DEF",x:15,y:20});
    arr.push({role:"DEF",x:15,y:40});
    arr.push({role:"DEF",x:15,y:60});
    arr.push({role:"DEF",x:15,y:80});
    arr.push({role:"MID",x:40,y:20});
    arr.push({role:"MID",x:40,y:40});
    arr.push({role:"MID",x:40,y:60});
    arr.push({role:"MID",x:40,y:80});
    arr.push({role:"ATT",x:70,y:40});
    arr.push({role:"ATT",x:70,y:60});
  }
  return arr;
}

// ----------------- UI -----------------
const field = document.getElementById("field");
const logContainer = document.getElementById("log");
const homePlayersDiv = document.getElementById("homePlayers");
const awayPlayersDiv = document.getElementById("awayPlayers");

function log(text, side="system"){
  const div=document.createElement("div");
  div.className=`log-${side}`;
  div.textContent=text;
  logContainer.prepend(div);
}

// ----------------- LOOP -----------------
function tick(){
  if(!state.running) return;
  state.tick++;
  if(state.tick>=TICKS_PER_SECOND){
    state.tick=0;
    state.second++;

    // atualiza lances
    processAction();
    renderField();
    renderPlayers();

    document.getElementById("clock").textContent = `${state.second.toString().padStart(2,"0")}`;
    document.getElementById("homeScore").textContent=state.score.home;
    document.getElementById("awayScore").textContent=state.score.away;

    // verifica fim de tempo
    if(state.second>=MATCH_TIME){
      if(state.half===1){
        state.running=false;
        log("⏸ Intervalo", "system");
        resetBall();
        setTimeout(startSecondHalf, INTERVAL_TIME*1000);
      }else{
        state.running=false;
        log("🏁 Fim de jogo", "system");
        resetBall();
      }
    }
  }
}

// ----------------- LANCES -----------------
function teamPower(team){
  return team.players.reduce((s,p)=>s+p.energy/100*p.rating,0)/11;
}

function pickPlayer(team, allowGK=false){
  let list=team.players.filter(p=>p.energy>0);
  if(!allowGK) list=list.filter(p=>p.position!=="GK");
  return list[Math.floor(Math.random()*list.length)];
}

function drainEnergy(team, main){
  team.players.forEach(p=>{
    if(p===main) p.energy=Math.max(0,p.energy-ENERGY_MAIN);
    else p.energy=Math.max(0,p.energy-ENERGY_SUPPORT);
  });
}

function processAction(){
  const atk=state.possession==="home"?home:away;
  const def=atk===home?away:home;

  const attacker=pickPlayer(atk);
  state.playerWithBall=attacker;

  drainEnergy(atk,attacker);
  def.players.forEach(p=>p.energy=Math.max(0,p.energy-ENERGY_DEF));

  // movimento da bola
  state.ballPosition.x=attacker.x;
  state.ballPosition.y=attacker.y;

  const r=Math.random();
  if(r<0.05){ // gol
    state.score[state.possession]++;
    log(`⚽ GOL de ${attacker.name}!`, state.possession);
    state.possession = state.possession==="home"?"away":"home";
    resetBall();
  }else if(r<0.10){
    log(`🚨 Falta de ${attacker.name}`, state.possession);
  }else if(r<0.15){
    log(`🟨 Cartão amarelo`, state.possession);
  }else if(r<0.20){
    log(`Lateral`, state.possession);
  }else if(r<0.25){
    log(`Escanteio`, state.possession);
  }else{
    log(`Passe de ${attacker.name}`, state.possession);
  }
}

// ----------------- RENDER -----------------
function renderField(){
  field.innerHTML="";
  if(!state.playerWithBall) return;

  const div=document.createElement("div");
  div.className=`player-ball ${state.playerWithBall===null?"inactive-ball":state.possession+"-ball"}`;
  div.textContent=state.playerWithBall===null?"":state.playerWithBall.name.split(" ")[2];
  div.style.left=`${state.ballPosition.x*6}px`;
  div.style.top=`${state.ballPosition.y*4}px`;
  field.appendChild(div);

  if(state.playerWithBall){
    const nameDiv=document.createElement("div");
    nameDiv.className="player-ball-name";
    nameDiv.textContent=state.playerWithBall.name;
    nameDiv.style.left=`${state.ballPosition.x*6-20}px`;
    nameDiv.style.top=`${state.ballPosition.y*4-20}px`;
    field.appendChild(nameDiv);
  }
}

function renderPlayers(){
  homePlayersDiv.innerHTML=home.players.map(p=>`
    <div class="player">${p.name} | ${p.position} | ⚡${p.energy.toFixed(0)} | ⭐${p.rating}</div>
  `).join("");
  awayPlayersDiv.innerHTML=away.players.map(p=>`
    <div class="player">${p.name} | ${p.position} | ⚡${p.energy.toFixed(0)} | ⭐${p.rating}</div>
  `).join("");
}

function resetBall(){
  state.ballPosition={x:50,y:50};
  state.playerWithBall=null;
}

// ----------------- FLUXO -----------------
function startMatch(){
  log("⏳ Aguardando início...", "system");
  resetBall();
  state.possession="home";
  setTimeout(()=>{
    state.running=true;
    state.half=1;
    log("▶ Início da partida", "system");
  },5000);
}

function startSecondHalf(){
  resetBall();
  state.second=0;
  state.half=2;
  state.possession="away";
  state.running=true;
  log("▶ Segundo tempo", "system");
}

startMatch();
setInterval(tick, 1000/3);
