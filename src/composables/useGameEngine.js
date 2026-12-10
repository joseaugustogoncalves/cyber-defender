import { ref, onBeforeUnmount } from "vue";

export function useGameEngine(direction, gesture, detected) {
  // Estado reativo do jogo
  const score = ref(0);
  const lives = ref(3);
  const time = ref(60);
  const state = ref("idle");
  const shield = ref("READY");
  const record = ref(0);

  // Recuperar o recorde guardado
  try {
    record.value = Number(localStorage.getItem("cyber-record")) || 0;
  } catch {}

  // Variáveis internas do motor de jogo
  let frame = 0;
  let x = 400;
  let objects = [];
  let elapsed = 0;
  let spawn = 0;
  let last = 0;

  // Controlo do escudo e invulnerabilidade
  let protection = 0;
  let recharge = 0;
  let inv = 0;
  let previousGesture = false;

  // Recursos gráficos e sonoros
  let canvas;
  let audio;

  /**
   * Reproduz um efeito sonoro.
   */
  function sound(freq) {
    try {
      audio ||= new AudioContext();

      const oscillator = audio.createOscillator();
      const gain = audio.createGain();

      oscillator.frequency.value = freq;

      gain.gain.setValueAtTime(0.035, audio.currentTime);

      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.12);

      oscillator.connect(gain);
      gain.connect(audio.destination);

      oscillator.start();
      oscillator.stop(audio.currentTime + 0.13);
    } catch {}
  }

  /**
   * Desenha todos os elementos do jogo.
   */
  function draw() {
    if (!canvas) return;

    const c = canvas.getContext("2d");

    // Fundo do jogo
    c.fillStyle = "#081426";
    c.fillRect(0, 0, 800, 500);

    // Grelha tecnológica
    c.strokeStyle = "#193651";

    // Linhas verticais
    for (let i = 0; i < 800; i += 40) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i, 500);
      c.stroke();
    }

    // Linhas horizontais
    for (let i = 0; i < 500; i += 40) {
      c.beginPath();
      c.moveTo(0, i);
      c.lineTo(800, i);
      c.stroke();
    }

    // Desenhar cristais e obstáculos
    for (const o of objects) {
      c.save();
      c.translate(o.x, o.y);

      c.fillStyle = o.good ? "#43d46b" : "#ff5268";

      c.beginPath();

      if (o.good) {
        // Cristal verde
        c.moveTo(0, -15);
        c.lineTo(15, 0);
        c.lineTo(0, 15);
        c.lineTo(-15, 0);
      } else {
        // Obstáculo vermelho
        c.arc(0, 0, 17, 0, Math.PI * 2);
      }

      c.closePath();
      c.fill();
      c.restore();
    }

    // Posicionar a nave
    c.save();
    c.translate(x, 440);

    // Desenhar o escudo
    if (protection > 0) {
      c.strokeStyle = "#43d46b";
      c.lineWidth = 4;

      c.beginPath();
      c.arc(0, 0, 42, 0, Math.PI * 2);
      c.stroke();
    }

    // Efeito intermitente após uma colisão
    c.globalAlpha = inv > 0 && Math.floor(elapsed * 10) % 2 ? 0.35 : 1;

    // Corpo da nave
    c.fillStyle = "#498dc1";
    c.strokeStyle = "#b5e3ff";
    c.lineWidth = 2;

    c.beginPath();
    c.moveTo(0, -32);
    c.lineTo(28, 24);
    c.lineTo(0, 13);
    c.lineTo(-28, 24);
    c.closePath();

    c.fill();
    c.stroke();

    // Cockpit da nave
    c.fillStyle = "#f4ed32";

    c.beginPath();
    c.moveTo(0, -20);
    c.lineTo(9, 5);
    c.lineTo(-9, 5);
    c.fill();

    c.restore();
  }

  /**
   * Termina a partida e atualiza o recorde.
   */
  function finish() {
    state.value = "finished";

    cancelAnimationFrame(frame);

    // Atualizar o recorde
    record.value = Math.max(record.value, score.value);

    // Guardar o recorde no navegador
    try {
      localStorage.setItem("cyber-record", String(record.value));
    } catch {}

    sound(180);
  }

  /**
   * Ciclo principal do jogo.
   */
  function tick(now) {
    if (state.value !== "playing") return;

    // Tempo decorrido desde a última frame
    const dt = Math.min(0.05, (now - last) / 1000);

    last = now;

    // O jogo só avança quando o jogador é detetado
    if (detected.value) {
      // Atualizar o temporizador
      elapsed += dt;

      time.value = Math.max(0, Math.ceil(60 - elapsed));

      // Movimentar a nave horizontalmente
      x = Math.max(32, Math.min(768, x + direction.value * 400 * dt));

      // Atualizar os temporizadores de proteção
      protection = Math.max(0, protection - dt);
      recharge = Math.max(0, recharge - dt);
      inv = Math.max(0, inv - dt);

      // Ativar o escudo através do gesto corporal
      if (gesture.value && !previousGesture && recharge === 0) {
        protection = 3;
        recharge = 8;

        sound(660);
      }

      previousGesture = gesture.value;

      // Atualizar o estado visual do escudo
      shield.value = protection > 0 ? "ACTIVE" : recharge > 0 ? "RECHARGING" : "READY";

      // Controlar a criação de objetos
      spawn += dt;

      if (spawn >= Math.max(0.25, 0.75 - elapsed * 0.008)) {
        spawn = 0;

        objects.push({
          x: 25 + Math.random() * 750,
          y: -20,
          good: Math.random() > 0.43,
        });
      }

      // Atualizar a posição dos objetos
      for (const o of objects) {
        // A velocidade aumenta ao longo do jogo
        o.y += (140 + elapsed * 3) * dt;

        // Verificar colisões com a nave
        const distance = Math.hypot(o.x - x, o.y - 440);

        const collisionRadius = protection > 0 ? 48 : 32;

        if (distance < collisionRadius) {
          o.dead = true;

          if (o.good) {
            // Recolher cristal
            score.value += 20;

            sound(880);
          } else if (protection === 0 && inv === 0) {
            // Colisão com obstáculo
            lives.value--;

            // Invulnerabilidade temporária
            inv = 1;

            sound(120);
          }
        }
      }

      // Remover objetos destruídos ou fora do ecrã
      objects = objects.filter((o) => !o.dead && o.y < 530);
    }

    // Atualizar o Canvas
    draw();

    // Verificar condições de fim de jogo
    if (time.value === 0 || lives.value <= 0) {
      finish();
      return;
    }

    // Solicitar a próxima frame
    frame = requestAnimationFrame(tick);
  }

  /**
   * Inicia uma nova partida.
   */
  function start(element) {
    cancelAnimationFrame(frame);

    canvas = element;

    // Reiniciar o estado do jogo
    score.value = 0;
    lives.value = 3;
    time.value = 60;

    // Reiniciar a posição da nave
    x = 400;

    // Remover objetos anteriores
    objects = [];

    // Reiniciar os temporizadores
    elapsed = 0;
    spawn = 0;
    protection = 0;
    recharge = 0;
    inv = 0;

    previousGesture = gesture.value;

    shield.value = "READY";
    state.value = "playing";

    last = performance.now();

    // Inicializar o áudio
    try {
      audio ||= new AudioContext();
      audio.resume();
    } catch {}

    // Iniciar o ciclo do jogo
    frame = requestAnimationFrame(tick);
  }

  /**
   * Regressa ao estado inicial.
   */
  function reset() {
    cancelAnimationFrame(frame);

    state.value = "idle";

    objects = [];
    x = 400;

    draw();
  }

  /**
   * Libertar os recursos quando o componente
   * é destruído.
   */
  onBeforeUnmount(() => {
    cancelAnimationFrame(frame);

    audio?.close();
  });

  // Interface pública do composable
  return {
    score,
    lives,
    time,
    state,
    shield,
    record,
    start,
    reset,
  };
}
