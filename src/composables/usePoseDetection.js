import { ref, onBeforeUnmount } from "vue";
import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";

export function usePoseDetection() {
  // Estado da deteção corporal
  const ready = ref(false);
  const detected = ref(false);
  const direction = ref(0);
  const shield = ref(false);
  const landmarks = ref([]);
  const error = ref("");

  // Variáveis internas
  let model;
  let stream;
  let frame;
  let last = -1;
  let epoch = 0;

  /**
   * Termina a deteção corporal e liberta os recursos.
   */
  function stop() {
    epoch++;

    ready.value = false;
    detected.value = false;
    direction.value = 0;
    shield.value = false;
    landmarks.value = [];

    cancelAnimationFrame(frame);

    stream?.getTracks().forEach((track) => {
      track.stop();
    });

    stream = null;

    model?.close();
    model = null;

    last = -1;
  }

  /**
   * Inicializa o MediaPipe e a webcam.
   */
  async function initialize(video) {
    stop();

    error.value = "";

    const token = epoch;

    try {
      // Carregar os ficheiros WASM
      const vision = await FilesetResolver.forVisionTasks(`${import.meta.env.BASE_URL}wasm`);

      // Carregar o modelo de deteção corporal
      const m = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: `${import.meta.env.BASE_URL}models/pose_landmarker_lite.task`,
        },

        runningMode: "VIDEO",
        numPoses: 1,

        minPoseDetectionConfidence: 0.6,
        minPosePresenceConfidence: 0.6,
        minTrackingConfidence: 0.6,
      });

      // Verificar se a inicialização foi cancelada
      if (token !== epoch) {
        m.close();
        return;
      }

      model = m;

      // Solicitar acesso à webcam
      const s = await navigator.mediaDevices.getUserMedia({
        video: {
          width: 640,
          height: 480,
          facingMode: "user",
        },
        audio: false,
      });

      if (token !== epoch) {
        s.getTracks().forEach((track) => {
          track.stop();
        });

        return;
      }

      stream = s;

      // Associar a webcam ao elemento de vídeo
      video.srcObject = s;

      await video.play();

      if (token !== epoch) {
        return;
      }

      ready.value = true;

      // Iniciar a deteção corporal
      detect(video);
    } catch (e) {
      if (token === epoch) {
        stop();

        error.value = "Falha ao iniciar a câmara ou o modelo. " + "Verifica as permissões e os ficheiros WASM.";

        console.error(e);
      }
    }
  }

  /**
   * Analisa continuamente as imagens da webcam.
   */
  function detect(video) {
    if (!ready.value || !model) {
      return;
    }

    try {
      // Evitar processar duas vezes a mesma imagem
      if (video.readyState >= 2 && video.currentTime !== last) {
        last = video.currentTime;

        // Obter os pontos de referência do corpo
        const result = model.detectForVideo(video, performance.now());

        const p = result.landmarks[0] || [];

        landmarks.value = p;

        // Verificar a visibilidade de um ponto
        const visible = (i) => p[i] && (p[i].visibility ?? 1) > 0.6;

        // Verificar ombros e ancas
        detected.value = [11, 12, 23, 24].every(visible);

        if (detected.value) {
          // Calcular a inclinação do corpo
          const lean = -((p[11].x + p[12].x - p[23].x - p[24].x) / 2) / Math.max(0.01, Math.abs(p[11].x - p[12].x));

          // Determinar a direção da nave
          direction.value = Math.abs(lean) > 0.15 ? Math.sign(lean) : 0;

          // Ativar o escudo quando os braços estão levantados
          shield.value = visible(15) && visible(16) && p[15].y < p[11].y && p[16].y < p[12].y;
        } else {
          direction.value = 0;
          shield.value = false;
        }
      }

      // Processar a próxima imagem
      frame = requestAnimationFrame(() => {
        detect(video);
      });
    } catch (e) {
      stop();

      error.value = "A deteção corporal foi interrompida. " + "Reinicia a câmara.";

      console.error(e);
    }
  }

  // Libertar os recursos quando o componente é destruído
  onBeforeUnmount(stop);

  return {
    ready,
    detected,
    direction,
    shield,
    landmarks,
    error,
    initialize,
    stop,
  };
}
