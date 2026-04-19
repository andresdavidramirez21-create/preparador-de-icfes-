/* ===== VARIABLES ===== */
let seleccionActual = null;
let preguntas = [];
let actual = 0;
let puntaje = 0;
let modoActual = "";

let usadas = JSON.parse(localStorage.getItem("usadas")) || [];

let stats = JSON.parse(localStorage.getItem("stats")) || {
  matematicas:{correctas:0,total:0},
  lectura:{correctas:0,total:0},
  ciencias:{correctas:0,total:0},
  sociales:{correctas:0,total:0},
  ingles:{correctas:0,total:0}
};

/* ===== UTIL ===== */
function mezclar(a){
  return a.sort(()=>Math.random()-0.5);
}

/* ===== NO REPETIR ===== */
function tomarSinRepetir(filtro, cantidad){
  let disponibles = banco.filter(p => filtro(p) && !usadas.includes(p.id));

  if(disponibles.length < cantidad){
    usadas = [];
    localStorage.setItem("usadas", JSON.stringify(usadas));
    disponibles = banco.filter(filtro);
  }

  let seleccion = mezclar(disponibles).slice(0, cantidad);

  seleccion.forEach(p => usadas.push(p.id));
  localStorage.setItem("usadas", JSON.stringify(usadas));

  return seleccion;
}

/* ===== NIVEL ===== */
function nivelMateria(m){
  let s = stats[m];
  if(s.total === 0) return "medio";

  let r = s.correctas / s.total;

  if(r < 0.4) return "facil";
  if(r < 0.7) return "medio";
  return "dificil";
}

/* ===== GENERADOR ADAPTATIVO ===== */
function generarAdaptativo(total){
  let materiasList = ["matematicas","lectura","ciencias","sociales","ingles"];
  let resultado = [];

  materiasList.forEach(m=>{
    let nivel = nivelMateria(m);
    let cantidad = Math.floor(total / materiasList.length);

    resultado.push(
      ...tomarSinRepetir(p => p.m === m && p.d === nivel, cantidad)
    );
  });

  return mezclar(resultado);
}

/* ===== SIMULACRO ICFES ===== */
function generarICFES(total){
  return mezclar([
    ...tomarSinRepetir(p=>p.m==="matematicas", Math.round(total*0.25)),
    ...tomarSinRepetir(p=>p.m==="lectura", Math.round(total*0.25)),
    ...tomarSinRepetir(p=>p.m==="ciencias", Math.round(total*0.25)),
    ...tomarSinRepetir(p=>p.m==="sociales", Math.round(total*0.15)),
    ...tomarSinRepetir(p=>p.m==="ingles", Math.round(total*0.10))
  ]);
}

/* ===== MODOS ===== */
function startModo(modo){
  modoActual = modo;

  if(modo === "practica"){
    preguntas = tomarSinRepetir(p=>true, 15);
  }

  if(modo === "entrenamiento"){
    preguntas = generarAdaptativo(25);
  }

  if(modo === "simulacro"){
    preguntas = generarICFES(63);
  }

  actual = 0;
  puntaje = 0;

  quiz();
}

/* ===== POR MATERIA ===== */
function practicarMateria(m){
  preguntas = tomarSinRepetir(p=>p.m===m, 10);
  actual = 0;
  puntaje = 0;
  quiz();
}

/* ===== QUIZ ===== */
function quiz(){
  let p = preguntas[actual];

  /* ===== CASO ===== */
  if(p.tipo === "caso"){
    let sub = p.preguntas.map((q,i)=>`
      <p>${q.p}</p>
      ${q.o.map((op,j)=>`<button onclick="responderCaso(${i},${j})">${op}</button>`).join("")}
    `).join("");

    document.getElementById("app").innerHTML = `
      <div class="card">
        <p><strong>${p.texto}</strong></p>
        ${sub}
      </div>
    `;
    return;
  }

  /* ===== NORMAL + GRAFICA ===== */
  let graf = p.tipo === "grafica" ? `<canvas id="miGrafica"></canvas>` : "";

  let ops = "";
  p.o.forEach((op,i)=>{
    let seleccionado = (seleccionActual === i) ? "style='background:#38bdf8'" : "";
    ops += `<button ${seleccionado} onclick="seleccionar(${i})">${op}</button>`;
  });

  document.getElementById("app").innerHTML = `
    <div class="card">
      <h3>Pregunta ${actual+1} / ${preguntas.length}</h3>
      ${p.texto ? `<p><strong>${p.texto}</strong></p>` : ""}
      <p>${p.p}</p>

      ${graf}

      ${ops}

      <button onclick="confirmar()" ${seleccionActual===null?"disabled":""}>
        Confirmar respuesta
      </button>

      <button class="atras" onclick="atras()">⬅ Atrás</button>
    </div>
  `;

  /* ===== CREAR GRÁFICA ===== */
  if(p.tipo === "grafica"){
    new Chart(document.getElementById("miGrafica"),{
      type:"bar",
      data:{
        labels:p.datos.labels,
        datasets:[{
          data:p.datos.valores
        }]
      }
    });
  }
}
/* ===== RESPONDER ===== */

function responder(i){
  let p = preguntas[actual];

  stats[p.m].total++;

  if(i === p.c){
    puntaje++;
    stats[p.m].correctas++;
  }

  localStorage.setItem("stats", JSON.stringify(stats));

  seleccionActual = null; 

  actual++;

  if(actual < preguntas.length) quiz();
  else resultado();
}
/* ===== RESULTADO ===== */
function porcentaje(m){
  let s = stats[m];
  if(s.total === 0) return 0;
  return Math.round((s.correctas / s.total)*100);
}

function resultado(){
  let score = Math.round((puntaje/preguntas.length)*500);

  document.getElementById("app").innerHTML = `
    <div class="card">
      <h2>Puntaje: ${score}</h2>

      <p>Matemáticas: ${porcentaje("matematicas")}%</p>
      <p>Lectura: ${porcentaje("lectura")}%</p>
      <p>Ciencias: ${porcentaje("ciencias")}%</p>
      <p>Sociales: ${porcentaje("sociales")}%</p>
      <p>Inglés: ${porcentaje("ingles")}%</p>

      <button onclick="inicio()">Volver</button>
    </div>
  `;
}

/* ===== INICIO ===== */
function inicio(){

  function porcentaje(m){
    let s = stats[m];
    if(s.total === 0) return 0;
    return Math.round((s.correctas / s.total)*100);
  }

  let promedio = Math.round((
    porcentaje("matematicas") +
    porcentaje("lectura") +
    porcentaje("ciencias") +
    porcentaje("sociales") +
    porcentaje("ingles")
  ) / 5);

  document.getElementById("app").innerHTML = `
    <div class="card fade">

      <h1 class="titulo">Bienvenido a ICFES PRO 🚀</h1>
      <p class="subtitulo">Entrena y mejora tu rendimiento</p>

      <div class="stats">

        <div class="stat">
          <h3>${porcentaje("matematicas")}%</h3>
          <p>Matemáticas</p>
        </div>

        <div class="stat">
          <h3>${porcentaje("lectura")}%</h3>
          <p>Lectura</p>
        </div>

        <div class="stat">
          <h3>${porcentaje("ciencias")}%</h3>
          <p>Ciencias</p>
        </div>

        <div class="stat">
          <h3>${porcentaje("sociales")}%</h3>
          <p>Sociales</p>
        </div>

        <div class="stat">
          <h3>${porcentaje("ingles")}%</h3>
          <p>Inglés</p>
        </div>

      </div>

      <h2 class="promedio">Promedio: ${promedio}%</h2>

    </div>
  `;
}
function menuModos(){
  document.getElementById("app").innerHTML = `
    <div class="card">
      <h2>Selecciona modo</h2>

      <button onclick="startModo('practica')">🧠 Práctica</button>
      <button onclick="startModo('entrenamiento')">🔥 Entrenamiento</button>
      <button onclick="startModo('simulacro')">📊 Simulacro ICFES</button>

      <button class="atras" onclick="inicio()">⬅ Volver</button>
    </div>
  `;
}

function menuMaterias(){
  document.getElementById("app").innerHTML = `
    <div class="card">
      <h2>Materias</h2>

      <button onclick="practicarMateria('matematicas')">Matemáticas</button>
      <button onclick="practicarMateria('lectura')">Lectura</button>
      <button onclick="practicarMateria('ciencias')">Ciencias</button>
      <button onclick="practicarMateria('sociales')">Sociales</button>
      <button onclick="practicarMateria('ingles')">Inglés</button>
    </div>
  `;
}

function verPuntajes(){
  function porcentaje(m){
    let s = stats[m];
    if(s.total === 0) return 0;
    return Math.round((s.correctas / s.total)*100);
  }

  document.getElementById("app").innerHTML = `
    <div class="card">
      <h2>Puntajes</h2>

      <p>Matemáticas: ${porcentaje("matematicas")}%</p>
      <p>Lectura: ${porcentaje("lectura")}%</p>
      <p>Ciencias: ${porcentaje("ciencias")}%</p>
      <p>Sociales: ${porcentaje("sociales")}%</p>
      <p>Inglés: ${porcentaje("ingles")}%</p>
    </div>
  `;
}
/* ===== CONTROL SIDEBAR ===== */
function activarBoton(id){
  document.querySelectorAll(".sidebar button").forEach(b=>{
    b.classList.remove("activo");
  });

  document.getElementById(id).classList.add("activo");
}

/* ===== NAVEGACIÓN CENTRAL ===== */
function irSeccion(seccion){

  if(seccion === "inicio"){
    activarBoton("btnInicio");
    inicio();
  }

  if(seccion === "pruebas"){
    activarBoton("btnPruebas");
    menuModos();
  }

  if(seccion === "materias"){
    activarBoton("btnMaterias");
    menuMaterias();
  }

  if(seccion === "puntajes"){
    activarBoton("btnPuntajes");
    verPuntajes();
  }
}
function seleccionar(i){
  seleccionActual = i;
  quiz();
}

function confirmar(){
  if(seleccionActual === null){
    alert("Selecciona una respuesta");
    return;
  }

  responder(seleccionActual);
  seleccionActual = null;
}

/* ===== ARRANQUE ===== */
irSeccion("inicio");
