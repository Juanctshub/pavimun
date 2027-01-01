import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  CalendarDays,
  Check,
  ChevronRight,
  Eye,
  Landmark,
  Lock,
  MapPin,
  Megaphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Invitacion } from '../data/invitaciones';

const BASE = '/invitaciones/oea';
const VIDEO = `${BASE}/oea-protesta.mp4`;
const POSTER = `${BASE}/oea-protesta-poster.jpg`;
const MUSICA = `${BASE}/they-dont-care-about-us.mp3`;
const LOGO_OEA = `${BASE}/oea-logo.webp`;
/** Duración del montaje recortado de la protesta. */
const VIDEO_DURATION = 14.211;
/** En el MP3, la canción del video empieza en 18,0735 s (medido por correlación). */
const SONG_OFFSET = 18.0735;
/** Punto del MP3 donde continúa la canción al cortarse el video. */
const SONG_CONTINUE = SONG_OFFSET + VIDEO_DURATION;
const MUSIC_VOLUME = 0.85;

const FIRMAS = [
  { nombre: 'Oriana Bernal', cargo: 'Secretaria General', img: `${BASE}/firma-oriana.webp` },
  { nombre: 'Samuel Agreda', cargo: 'Secretario Académico', img: `${BASE}/firma-samuel.webp` },
];

const EJES = [
  {
    Icono: Megaphone,
    titulo: 'Desinformación',
    texto: 'Operaciones coordinadas y noticias falsas que buscan inclinar la percepción pública.',
  },
  {
    Icono: Eye,
    titulo: 'Observación electoral',
    texto: 'Misiones que verifican actas, condiciones de competencia e integridad de la jornada.',
  },
  {
    Icono: Landmark,
    titulo: 'Institucionalidad',
    texto: 'Respuestas cuando las reglas, los árbitros o los resultados son cuestionados.',
  },
] as const;

/** true solo cuando el navegador declara que permite autoplay con sonido. */
function autoplayConSonidoPermitido(): boolean {
  try {
    const nav = navigator as Navigator & { getAutoplayPolicy?: (type: string) => string };
    return nav.getAutoplayPolicy?.('mediaelement') === 'allowed';
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------- gráficos

/** Boleta decorativa, sin imágenes externas. */
function Boleta({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 400" aria-hidden className={className} fill="none">
      <rect x="1" y="1" width="298" height="398" rx="10" fill="#f4f0e6" stroke="#1a2164" strokeOpacity=".25" strokeWidth="2" />
      <rect x="22" y="24" width="90" height="8" rx="4" fill="#1a2164" opacity=".8" />
      <rect x="196" y="24" width="82" height="8" rx="4" fill="#1a2164" opacity=".25" />
      <line x1="22" y1="52" x2="278" y2="52" stroke="#1a2164" strokeOpacity=".2" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(22 ${76 + i * 66})`}>
          <rect width="20" height="20" rx="3" stroke="#1a2164" strokeWidth="2" />
          {i === 1 && (
            <path d="M4 10l5 5 9-11" stroke="#1f7058" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          )}
          <rect x="34" y="2" width={i === 1 ? 150 : 118} height="7" rx="3.5" fill="#1a2164" opacity=".55" />
          <rect x="34" y="16" width={i === 1 ? 96 : 72} height="5" rx="2.5" fill="#1a2164" opacity=".25" />
        </g>
      ))}
      <rect x="22" y="348" width="256" height="26" rx="4" fill="#1a2164" opacity=".08" />
      <circle cx="238" cy="332" r="26" stroke="#b3261e" strokeOpacity=".65" strokeWidth="2.5" strokeDasharray="4 3" />
    </svg>
  );
}

// ---------------------------------------------------------------- arranque

function GateOEA({
  onOpen,
  onHandoff,
  reducir,
}: {
  onOpen: () => void;
  onHandoff: (videoTime: number) => void;
  reducir: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const progresoRef = useRef<HTMLDivElement>(null);
  const [silencio, setSilencio] = useState(() => !autoplayConSonidoPermitido());
  const abiertoRef = useRef(false);
  const handoffRef = useRef(false);
  const desbloqueadoRef = useRef(false);

  const abrirExpediente = useCallback(() => {
    if (abiertoRef.current) return;
    abiertoRef.current = true;
    videoRef.current?.pause();
    onOpen();
  }, [onOpen]);

  // Primer gesto en cualquier parte: enciende el sonido del video (sin botón ni aviso).
  const desbloquearSonido = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (handoffRef.current) {
      onHandoff(VIDEO_DURATION);
      return;
    }
    if (!desbloqueadoRef.current) {
      desbloqueadoRef.current = true;
      v.muted = false;
      v.volume = 1;
      setSilencio(false);
      void v.play().catch(() => undefined);
    }
  }, [onHandoff]);

  // Arranque fiable en celular: autoplay silenciado (siempre permitido) y listo.
  // Solo intenta sonar desde el inicio si el navegador declara que lo permite;
  // si no, el primer toque lo activa sin mostrar botón.
  useEffect(() => {
    if (reducir) {
      abrirExpediente();
      return;
    }
    const v = videoRef.current;
    if (!v) return;
    const puedeSonar = autoplayConSonidoPermitido();
    v.muted = !puedeSonar;
    if (puedeSonar) desbloqueadoRef.current = true;
    v.volume = 1;
    v.currentTime = 0;
    void v.play().catch(() => {
      v.muted = true;
      setSilencio(true);
      desbloqueadoRef.current = false;
      void v.play().catch(() => undefined);
    });
    return () => {
      v.pause();
    };
  }, [reducir, abrirExpediente]);

  // Red de seguridad: si la cinta no carga o no arranca, se abre igual.
  useEffect(() => {
    if (reducir) return;
    const id = window.setTimeout(abrirExpediente, 22000);
    return () => window.clearTimeout(id);
  }, [reducir, abrirExpediente]);

  // Cualquier toque, tecla o clic activa el sonido.
  useEffect(() => {
    if (reducir) return;
    const activar = () => desbloquearSonido();
    const opts = { passive: true } as const;
    window.addEventListener('pointerdown', activar, opts);
    window.addEventListener('touchstart', activar, opts);
    window.addEventListener('touchend', activar, opts);
    window.addEventListener('click', activar, opts);
    window.addEventListener('keydown', activar, opts);
    return () => {
      window.removeEventListener('pointerdown', activar);
      window.removeEventListener('touchstart', activar);
      window.removeEventListener('touchend', activar);
      window.removeEventListener('click', activar);
      window.removeEventListener('keydown', activar);
    };
  }, [reducir, desbloquearSonido]);

  const alTiempo = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (progresoRef.current && Number.isFinite(v.duration) && v.duration > 0) {
      progresoRef.current.style.width = `${Math.min(100, (v.currentTime / v.duration) * 100)}%`;
    }
    // Handoff: 0,6 s antes del final, el MP3 sigue la canción desde el punto exacto
    // y silenciamos el video para que no se solapen.
    if (!handoffRef.current && Number.isFinite(v.duration) && v.duration - v.currentTime <= 0.6) {
      handoffRef.current = true;
      onHandoff(v.currentTime);
      v.muted = true;
      setSilencio(true);
    }
  }, [onHandoff]);

  const handleEnd = useCallback(() => {
    if (!handoffRef.current) {
      handoffRef.current = true;
      onHandoff(VIDEO_DURATION);
    }
    if (progresoRef.current) progresoRef.current.style.width = '100%';
    abrirExpediente();
  }, [onHandoff, abrirExpediente]);

  const reintentarPlay = useCallback(() => {
    const v = videoRef.current;
    if (v && v.paused) void v.play().catch(() => undefined);
  }, []);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#050505]" aria-busy="true">
      <p role="status" className="sr-only">
        Cargando la invitación.
      </p>

      {/* fondo: póster ampliado y desenfocado */}
      <img
        src={POSTER}
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-40 blur-2xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 45%, rgba(179,38,30,.26) 0%, rgba(0,0,0,.90) 74%)',
        }}
      />
      <div aria-hidden className="film-lineas pointer-events-none absolute inset-0 opacity-35" />

      <div className="relative flex h-full flex-col">
        {/* marca */}
        <div className="relative z-20 flex w-full items-center justify-between gap-3 px-5 pt-[calc(1.25rem+env(safe-area-inset-top))] sm:px-7 sm:pt-6">
          <div className="flex items-center gap-2.5">
            <img src="/brand/pavimun-mark-yellow-512.webp" alt="PAVIMUN" className="h-7 w-auto" />
            <span className="font-mono text-[10px] font-bold tracking-[0.26em] text-white/65">
              PAVIMUN
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-white/55">
              Comité OEA
            </span>
            <img
              src={LOGO_OEA}
              alt="OEA"
              width={512}
              height={512}
              decoding="async"
              className="h-9 w-9 shrink-0 drop-shadow-[0_2px_10px_rgba(0,0,0,.65)]"
            />
          </div>
        </div>

        {/* video centrado, más grande que la pantalla en móvil para que llene los bordes */}
        <div className="relative flex flex-1 items-center justify-center overflow-hidden">
          <div className="relative aspect-video w-[150%] max-w-none shrink-0 overflow-hidden shadow-[0_0_120px_rgba(0,0,0,.9)] ring-1 ring-white/10 sm:w-[min(100%,calc((100svh_-_6.5rem)*16/9))] sm:max-w-[70rem]">
            <video
              ref={videoRef}
              src={VIDEO}
              poster={POSTER}
              muted={silencio}
              autoPlay={!reducir}
              playsInline
              preload="auto"
              controls={false}
              disablePictureInPicture
              onLoadedData={reintentarPlay}
              onCanPlay={reintentarPlay}
              onTimeUpdate={alTiempo}
              onEnded={handleEnd}
              onError={handleEnd}
              aria-label="Video de archivo: protestas ciudadanas en las calles"
              className="cinta-inestable absolute inset-0 h-full w-full object-cover"
            />
            <div aria-hidden className="film-lineas pointer-events-none absolute inset-0 opacity-45" />
            <div aria-hidden className="grano-cinta pointer-events-none absolute inset-0" />
            <div
              aria-hidden
              className="fuga-cinta pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at 12% 100%, rgba(179,38,30,.42) 0%, rgba(5,5,5,0) 55%), radial-gradient(ellipse at 92% 0%, rgba(245,213,15,.14) 0%, rgba(5,5,5,0) 45%)',
              }}
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(0,0,0,0) 42%, rgba(0,0,0,.72) 100%)',
              }}
            />
          </div>
        </div>

        {/* línea de progreso */}
        <div className="relative z-20 px-5 pb-[calc(1.35rem+env(safe-area-inset-bottom))] sm:px-7">
          <div className="h-[3px] w-full overflow-hidden bg-white/15">
            <div
              ref={progresoRef}
              className="h-full w-0 bg-[#f5d50f] transition-[width] duration-150 ease-linear"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- secciones

function Amenaza() {
  const filas = [
    { texto: 'Integridad de la información', estado: 'En riesgo', mal: true },
    { texto: 'Neutralidad institucional', estado: 'Bajo observación', mal: false },
    { texto: 'Participación ciudadana', estado: 'Verificada', mal: false },
  ];

  return (
    <section
      id="amenaza"
      aria-labelledby="t-amenaza"
      className="oea-paper relative scroll-mt-[4.5rem] overflow-hidden bg-[#f2ecdf] px-5 py-12 text-[#101322] sm:px-8 sm:py-20 lg:py-24"
    >
      <div className="relative mx-auto w-full max-w-[72rem]">
        <div className="flex items-end justify-between gap-4 border-b-2 border-[#101322] pb-2.5">
          <span className="font-mono text-[10px] font-black uppercase tracking-[0.2em]">
            01 · La amenaza
          </span>
          <span className="inline-block -rotate-1 bg-[#c1121f] px-2.5 py-1 font-mono text-[9px] font-black uppercase tracking-[0.14em] text-[#fbf8f0] shadow-[2px_2px_0_#101322]">
            La calle responde
          </span>
        </div>

        <div className="mt-6 grid gap-9 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="lg:col-span-7">
            <h2
              id="t-amenaza"
              className="font-serif text-[clamp(2.5rem,10vw,4.8rem)] font-black leading-[0.95] tracking-[-0.035em] text-[#101322] [text-wrap:balance]"
            >
              El voto no se manipula <span className="italic text-[#c1121f]">solo.</span>
            </h2>

            <p className="mt-6 text-[15.5px] leading-[1.75] text-[#2f2c28] first-letter:float-left first-letter:mr-2 first-letter:font-serif first-letter:text-[3.8rem] first-letter:font-black first-letter:leading-[0.78] first-letter:text-[#c1121f] sm:text-[17px]">
              <span className="sm:hidden">
                Desinformación y presión institucional pueden torcer una elección antes del último
                conteo. Su tarea: detectarlo y responder.
              </span>
              <span className="hidden sm:inline">
                Desinformación, campañas coordinadas, presión institucional y fallas de observación
                pueden torcer una elección antes de que se cuente el último voto. La amenaza no
                siempre entra por la puerta de las urnas: entra por los datos, las narrativas y las
                instituciones.
              </span>
            </p>

            <p className="mt-7 flex items-center gap-3 font-serif text-[21px] font-bold italic leading-snug text-[#101322] sm:text-[25px]">
              <span aria-hidden className="h-[3px] w-8 shrink-0 bg-[#c1121f]" />
              Por eso pensamos en usted.
            </p>
          </div>

          <div className="lg:col-span-5">
            <figure className="relative mx-auto max-w-md rotate-[-1.2deg] border-2 border-[#101322] bg-[#fbf8f0] p-5 pt-7 shadow-[7px_7px_0_#c1121f] sm:p-6 sm:pt-8">
              <span
                aria-hidden
                className="absolute -top-4 left-1/2 h-7 w-28 -translate-x-1/2 -rotate-2 bg-[#d8c79c]/80 shadow-sm"
              />
              <div className="flex items-start justify-between gap-3 border-b-2 border-[#101322] pb-3">
                <div>
                  <p className="font-mono text-[9px] font-black uppercase tracking-[0.18em] text-[#c1121f]">
                    Acta de verificación
                  </p>
                  <p className="mt-1 font-serif text-[22px] font-black leading-tight text-[#101322]">
                    Lo que sostiene una elección.
                  </p>
                </div>
                <span
                  aria-hidden
                  className="shrink-0 -rotate-[8deg] rounded-full border-[3px] border-[#c1121f] px-2 py-1 text-center font-mono text-[8px] font-black uppercase leading-tight tracking-[0.1em] text-[#c1121f] sm:text-[9px]"
                >
                  Bajo
                  <br />
                  alerta
                </span>
              </div>
              <ul>
                {filas.map((fila) => (
                  <li
                    key={fila.texto}
                    className="flex items-center justify-between gap-3 border-b border-[#101322]/15 py-3 last:border-b-0"
                  >
                    <span className="flex items-center gap-2.5 text-[13px] font-bold text-[#101322] sm:text-[13.5px]">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center border-2 ${
                          fila.mal
                            ? 'border-[#c1121f] bg-[#c1121f] text-[#fbf8f0]'
                            : 'border-[#101322] text-[#101322]'
                        }`}
                      >
                        <Check className="h-3 w-3" aria-hidden />
                      </span>
                      {fila.texto}
                    </span>
                    <span
                      className={`shrink-0 font-mono text-[8.5px] font-black uppercase tracking-[0.08em] ${
                        fila.mal ? 'text-[#c1121f]' : 'text-[#1f7058]'
                      }`}
                    >
                      {fila.estado}
                    </span>
                  </li>
                ))}
              </ul>
              <figcaption className="mt-4 border-t border-[#101322]/20 pt-3 font-mono text-[9px] uppercase tracking-[0.12em] text-[#57534e]">
                La integridad electoral se defiende en cada eslabón.
              </figcaption>
            </figure>
          </div>
        </div>

        <ul className="mt-12 grid grid-cols-1 gap-6 border-y-2 border-[#101322] py-6 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-[#101322]/25 sm:py-7">
          {EJES.map(({ Icono, titulo, texto }, i) => (
            <li key={titulo} className="sm:px-5 sm:first:pl-0 sm:last:pr-0">
              <div className="flex items-center justify-between gap-3">
                <span className="font-serif text-[2.1rem] font-black italic leading-none text-[#c1121f]">
                  0{i + 1}
                </span>
                <Icono className="h-5 w-5 text-[#101322]" aria-hidden />
              </div>
              <p className="mt-3 text-[13.5px] font-black uppercase leading-tight tracking-tight text-[#101322]">
                {titulo}
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#4a453e]">{texto}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Comision() {
  return (
    <section
      aria-labelledby="t-comision"
      className="relative overflow-hidden bg-[#0b0b12] px-5 py-12 text-[#f2ecdf] sm:px-8 sm:py-20 lg:py-24"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 8% 100%, rgba(193,18,31,.50) 0%, rgba(11,11,18,0) 55%), radial-gradient(ellipse at 95% 0%, rgba(245,213,15,.10) 0%, rgba(11,11,18,0) 45%)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -top-10 right-[-2rem] select-none text-[28vw] font-black leading-none tracking-[-0.08em] text-transparent opacity-[0.12] lg:text-[20rem]"
        style={{ WebkitTextStroke: '2px #f2ecdf' }}
      >
        OEA
      </span>
      <Boleta className="pointer-events-none absolute -left-20 bottom-[-3rem] hidden w-[20rem] rotate-[-10deg] opacity-[0.10] lg:block" />

      <div className="relative mx-auto w-full max-w-[72rem]">
        <div className="flex items-end justify-between gap-4 border-b-2 border-[#f2ecdf]/80 pb-2.5">
          <span className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-[#f5d50f]">
            02 · El comité
          </span>
          <span className="hidden font-serif text-[15px] italic text-[#f2ecdf]/70 sm:inline">
            Tres días de trabajo
          </span>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <h2
              id="t-comision"
              className="text-[clamp(2.5rem,10vw,4.6rem)] font-black uppercase leading-[0.9] tracking-[-0.04em] text-[#f2ecdf]"
            >
              Comité <span className="block text-[#ff6b5e]">OEA.</span>
            </h2>
            <p className="mt-6 text-[15px] leading-[1.8] text-[#cfc8ba] sm:text-[16.5px]">
              <span className="sm:hidden">
                Tres días para analizar cómo se manipulan los procesos electorales y cómo
                defenderlos.
              </span>
              <span className="hidden sm:inline">
                Durante tres días, la mesa analiza cómo se manipulan y vulneran los procesos
                electorales en el continente: desinformación, observación, actores externos y
                respuestas institucionales. La Carta Democrática Interamericana es el marco de
                referencia.
              </span>
            </p>
          </div>

          <ol className="lg:col-span-7 lg:pt-2">
            {[
              {
                t: 'Desinformación y campañas coordinadas',
                d: 'Detectar operaciones que alteran la percepción pública antes y después del voto.',
              },
              {
                t: 'Observación y garantías electorales',
                d: 'Evaluar misiones de observación, actas y condiciones reales de competencia.',
              },
              {
                t: 'Institucionalidad democrática',
                d: 'Qué hacer cuando las reglas, los árbitros o los resultados son cuestionados.',
              },
            ].map((item, i) => (
              <li
                key={item.t}
                className="grid grid-cols-[2.6rem_1fr] gap-4 border-t border-[#f2ecdf]/20 py-4 last:border-b last:border-[#f2ecdf]/20 sm:grid-cols-[3.2rem_1fr] sm:gap-6 sm:py-5"
              >
                <span className="font-serif text-[2rem] font-black italic leading-none text-[#f5d50f] sm:text-[2.4rem]">
                  0{i + 1}
                </span>
                <div>
                  <p className="text-[15px] font-black uppercase leading-tight tracking-tight text-white sm:text-[17px]">
                    {item.t}
                  </p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#c9c2b2] sm:text-[14px]">
                    {item.d}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Cartel de protesta */}
        <div className="relative mx-auto mt-12 max-w-3xl sm:mt-14">
          <div
            aria-hidden
            className="absolute left-1/2 top-0 h-6 w-24 -translate-x-1/2 -translate-y-1/2 -rotate-2 bg-[#d8c79c]/80"
          />
          <div className="relative rotate-[-0.8deg] border-2 border-[#101322] bg-[#f2ecdf] px-5 py-7 text-[#101322] shadow-[9px_9px_0_#c1121f] sm:rotate-[-1.2deg] sm:px-10 sm:py-9">
            <p className="font-mono text-[9.5px] font-black uppercase tracking-[0.18em] text-[#c1121f]">
              La pregunta de la mesa
            </p>
            <p className="mt-3 font-serif text-[clamp(1.45rem,5vw,2.4rem)] font-black leading-[1.08] tracking-[-0.02em] text-[#101322]">
              ¿Cómo debe responder la comunidad interamericana cuando un proceso electoral es
              manipulado o vulnerado?
            </p>
            <p className="mt-4 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#57534e]">
              Desinformación · Observación · Instituciones · Soberanía
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Invitacion({ data }: { data: Invitacion }) {
  const parrafos = [
    `En nombre del equipo que conforma la dirección de PAVIMUN, es un placer invitarle formalmente a formar parte de nuestra Mesa Directiva en esta segunda edición como ${data.cargo} del comité OEA.`,
    'Le agradecemos el tiempo que nos ha dedicado y su disposición para acompañar a nuestra comunidad académica. Quedamos atentos a su respuesta.',
  ];

  return (
    <section
      id="invitacion"
      aria-labelledby="t-invitacion"
      className="oea-paper relative scroll-mt-[4.5rem] overflow-hidden bg-[#f2ecdf] px-4 py-12 sm:px-8 sm:py-20 lg:py-24"
    >
      <div className="relative mx-auto w-full max-w-[48rem]">
        <article className="relative border-2 border-[#101322] bg-[#fbf8f0] p-5 shadow-[6px_6px_0_#101322] sm:p-10 sm:shadow-[9px_9px_0_#101322]">
          <div className="flex flex-col items-center border-b-2 border-[#101322] pb-4 text-center">
            <div className="flex items-center justify-center gap-3">
              <img
                src="/brand/pavimun-mark-blue-512.webp"
                alt="PAVIMUN"
                className="h-11 w-auto shrink-0"
              />
              <span aria-hidden className="h-9 w-px bg-[#101322]/25" />
              <img
                src={LOGO_OEA}
                alt="Organización de los Estados Americanos"
                width={512}
                height={512}
                loading="lazy"
                decoding="async"
                className="h-12 w-12 shrink-0 object-contain"
              />
            </div>
            <p className="mt-2 font-mono text-[9px] font-black uppercase tracking-[0.22em] text-[#101322]">
              PAVIMUN · Mesa Directiva
            </p>
            <p className="mt-1 font-serif text-[14px] italic text-[#57534e]">
              II Edición · Comité OEA
            </p>
          </div>

          <span
            aria-hidden
            className="absolute right-4 top-24 hidden rotate-[5deg] rounded-full border-[3px] border-[#c1121f]/70 px-3 py-2 text-center font-mono text-[8px] font-black uppercase leading-tight tracking-[0.1em] text-[#c1121f]/80 sm:block"
          >
            Misión
            <br />
            oficial
          </span>

          <p className="mt-6 font-mono text-[10px] font-black uppercase tracking-[0.2em] text-[#c1121f]">
            03 · La invitación
          </p>
          <h2
            id="t-invitacion"
            className="mt-2 font-serif text-[clamp(2rem,8vw,3rem)] font-black leading-[1.02] tracking-[-0.025em] text-[#101322]"
          >
            La invitación.
          </h2>

          <dl className="mt-6 border-t-2 border-[#101322]">
            {[
              { etiqueta: 'Fecha', valor: data.fecha },
              { etiqueta: 'Sede', valor: `${data.ciudad} · Colegio Pablo VI` },
              { etiqueta: 'Evento', valor: data.evento },
              {
                etiqueta: 'Comité',
                valor: 'OEA · Manipulación y vulneración de procesos electorales',
              },
            ].map(({ etiqueta, valor }) => (
              <div
                key={etiqueta}
                className="grid grid-cols-[5.4rem_1fr] gap-3 border-b border-[#101322]/20 py-3 sm:grid-cols-[7rem_1fr]"
              >
                <dt className="pt-0.5 font-mono text-[9px] font-black uppercase tracking-[0.16em] text-[#57534e]">
                  {etiqueta}
                </dt>
                <dd className="text-[13.5px] font-bold leading-snug text-[#101322] sm:text-[14px]">
                  {valor}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 space-y-4 text-[14.5px] leading-[1.85] text-[#2f2c28] sm:text-[16px]">
            <p className="sm:hidden">
              Es un placer invitarle a formar parte de la Mesa Directiva de PAVIMUN II Edición como{' '}
              {data.cargo} del comité OEA. Quedamos atentos a su respuesta.
            </p>
            <div className="hidden space-y-4 sm:block">
              {parrafos.map((t, i) => (
                <p key={i}>{t}</p>
              ))}
            </div>
          </div>

          <p className="mt-8 font-serif text-[24px] font-bold italic leading-snug text-[#101322] sm:text-[28px]">
            Lo esperamos en la mesa.
          </p>

          <div className="mt-9 grid grid-cols-2 gap-5 border-t-2 border-[#101322] pt-6 sm:gap-12 sm:pt-7">
            {FIRMAS.map((f) => (
              <div key={f.nombre}>
                <div className="flex h-12 items-end sm:h-16">
                  <img
                    src={f.img}
                    alt=""
                    loading="lazy"
                    style={{ filter: 'sepia(0.25)' }}
                    className="h-10 w-auto object-contain object-left sm:h-14"
                  />
                </div>
                <div className="mt-2.5 border-t border-[#101322]/30 pt-2.5 sm:mt-3 sm:pt-3">
                  <p className="text-[13px] font-bold leading-tight text-[#101322] sm:text-[15px]">
                    {f.nombre}
                  </p>
                  <p className="mt-1 font-mono text-[8px] font-bold uppercase leading-relaxed tracking-[0.08em] text-[#57534e] sm:text-[9.5px] sm:tracking-[0.14em]">
                    {f.cargo} · PAVIMUN
                  </p>
                </div>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}

function Decision({ data }: { data: Invitacion }) {
  const [abierto, setAbierto] = useState<'aceptar' | 'info' | null>(null);

  const opciones = [
    {
      id: 'aceptar' as const,
      codigo: 'Opción 01 — Confirmar',
      titulo: 'Cuenten conmigo',
      detalle: 'Confirmo y el equipo me escribe con los siguientes pasos.',
      detalleCorto: 'Confirmo y el equipo me escribe.',
      url: `https://wa.me/${data.rsvp[0]}?text=${encodeURIComponent(data.mensajeAceptar)}`,
      canal: '+58 412-150 4444',
    },
    {
      id: 'info' as const,
      codigo: 'Opción 02 — Consultar',
      titulo: 'Quiero hablarlo antes',
      detalle: 'Tengo un par de preguntas antes de decidir.',
      detalleCorto: 'Tengo preguntas antes de decidir.',
      url: `https://wa.me/${data.rsvp[1]}?text=${encodeURIComponent(data.mensajeInfo)}`,
      canal: '+58 412-293 7583',
    },
  ];

  const activo = opciones.find((o) => o.id === abierto);

  return (
    <section
      id="respuesta"
      aria-labelledby="t-respuesta"
      className="relative scroll-mt-[4.5rem] overflow-hidden bg-[#101322] px-5 py-12 text-[#f2ecdf] sm:px-8 sm:py-20 lg:py-24"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 88% 12%, rgba(193,18,31,.48) 0%, rgba(16,19,34,0) 55%), radial-gradient(ellipse at 5% 100%, rgba(245,213,15,.08) 0%, rgba(16,19,34,0) 45%)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage: 'radial-gradient(#f2ecdf 1.3px, transparent 1.4px)',
          backgroundSize: '9px 9px',
        }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-16 right-[-1rem] select-none text-[30vw] font-black leading-none tracking-[-0.08em] text-transparent opacity-[0.10] lg:text-[20rem]"
        style={{ WebkitTextStroke: '2px #f2ecdf' }}
      >
        VOTA
      </span>

      <div className="relative mx-auto w-full max-w-[48rem]">
        <div className="flex items-end justify-between gap-4 border-b-2 border-[#f2ecdf]/80 pb-2.5">
          <span className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-[#f5d50f]">
            04 · La respuesta
          </span>
          <span className="hidden font-serif text-[15px] italic text-[#f2ecdf]/70 sm:inline">
            Tu voz cuenta
          </span>
        </div>

        <h2
          id="t-respuesta"
          className="mt-5 text-[clamp(2.4rem,10vw,4.4rem)] font-black uppercase leading-[0.92] tracking-[-0.035em] text-[#f2ecdf]"
        >
          ¿Se suma a la <span className="text-[#ff6b5e]">misión?</span>
        </h2>
        <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-[#d6cfbf] sm:text-[16px]">
          Se abre WhatsApp con el mensaje ya escrito. Solo falta enviarlo.
        </p>

        <div className="mt-8 space-y-4">
          {opciones.map((o) => {
            const marcada = abierto === o.id;
            return (
              <a
                key={o.id}
                href={o.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-describedby={`ayuda-${o.id}`}
                onClick={() => setAbierto(o.id)}
                className="group flex min-h-[88px] items-stretch border-2 border-[#101322] bg-[#f2ecdf] text-[#101322] shadow-[6px_6px_0_#c1121f] transition-all duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[9px_9px_0_#c1121f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d50f] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101322]"
              >
                <span
                  aria-hidden
                  className={`flex w-12 shrink-0 items-center justify-center border-r-2 border-[#101322] transition-colors sm:w-16 ${
                    marcada
                      ? 'bg-[#c1121f] text-[#fbf8f0]'
                      : 'bg-[#fbf8f0] text-transparent group-hover:text-[#c1121f]'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center border-2 sm:h-7 sm:w-7 ${
                      marcada ? 'border-[#fbf8f0]' : 'border-[#101322]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden />
                  </span>
                </span>
                <span className="min-w-0 flex-1 px-3.5 py-3.5 sm:px-5 sm:py-4">
                  <span className="block font-mono text-[9px] font-black uppercase tracking-[0.16em] text-[#c1121f]">
                    {o.codigo}
                  </span>
                  <span className="mt-1 block text-[16px] font-black uppercase leading-tight tracking-tight sm:text-[19px]">
                    {o.titulo}
                  </span>
                  <span className="mt-1.5 block text-[12.5px] leading-relaxed text-[#4a453e] sm:hidden">
                    {o.detalleCorto}
                  </span>
                  <span className="mt-1.5 hidden text-[13px] leading-relaxed text-[#4a453e] sm:block">
                    {o.detalle}
                  </span>
                  <span className="sr-only">— se abre WhatsApp en una pestaña nueva</span>
                </span>
                <span className="flex shrink-0 items-center pr-3 text-[#101322]/50 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#c1121f] sm:pr-4">
                  <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden />
                </span>
              </a>
            );
          })}
        </div>

        <p id="ayuda-aceptar" className="sr-only">
          Abre WhatsApp con el mensaje ya redactado. Si no se abre, escriba al +58 412-150 4444.
        </p>
        <p id="ayuda-info" className="sr-only">
          Abre WhatsApp con el mensaje ya redactado. Si no se abre, escriba al +58 412-293 7583.
        </p>

        <p role="status" className="mt-4 min-h-[2.5rem] text-[12px] leading-relaxed text-[#d6cfbf]">
          {activo ? (
            <>
              Se abrió WhatsApp con el mensaje escrito. Si no abrió, escriba al{' '}
              <a
                href={`tel:+${activo.id === 'aceptar' ? data.rsvp[0] : data.rsvp[1]}`}
                className="inline-flex min-h-11 items-center font-semibold underline decoration-[#f5d50f]/60 underline-offset-4"
              >
                {activo.canal}
              </a>
              .
            </>
          ) : null}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#f2ecdf]/20 pt-5">
          <div className="flex items-center gap-3">
            <img
              src={LOGO_OEA}
              alt=""
              aria-hidden
              width={512}
              height={512}
              loading="lazy"
              decoding="async"
              className="h-10 w-10 shrink-0 object-contain"
            />
            <p className="font-mono text-[9.5px] leading-relaxed tracking-[0.14em] text-[#b9b2a2]">
              {data.evento} · Colegio Pablo VI
              <br />
              {data.ciudad}
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-1 px-2 text-[11px] font-semibold tracking-[0.18em] text-[#f2ecdf]/85 transition-colors hover:text-[#f5d50f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d50f]"
          >
            PAVIMUN
            <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- pantalla

export default function CartaOEA({
  data,
  reducir,
}: {
  data: Invitacion;
  reducir: boolean;
}) {
  const [abierta, setAbierta] = useState(false);
  const [gateVisible, setGateVisible] = useState(true);
  const [umbralMounted, setUmbralMounted] = useState(false);
  const [umbralVisible, setUmbralVisible] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const audioStarted = useRef(false);

  // Continúa la canción del video desde el punto exacto del MP3.
  // Sin argumento arranca en el punto de corte (SONG_CONTINUE).
  const continuarMusica = useCallback((videoTime = VIDEO_DURATION) => {
    const audio = audioRef.current;
    if (!audio || audioStarted.current) return;
    const destino = Math.min(SONG_OFFSET + videoTime, SONG_OFFSET + VIDEO_DURATION + 0.2);
    audio.currentTime = destino;
    audio.volume = MUSIC_VOLUME;
    void audio
      .play()
      .then(() => {
        audioStarted.current = true;
        setMusicOn(true);
      })
      .catch(() => setMusicOn(false));
  }, []);

  const alternarMusica = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      if (!audioStarted.current) audio.currentTime = SONG_CONTINUE;
      audio.volume = MUSIC_VOLUME;
      void audio
        .play()
        .then(() => {
          audioStarted.current = true;
          setMusicOn(true);
        })
        .catch(() => setMusicOn(false));
    } else {
      audio.pause();
      setMusicOn(false);
    }
  }, []);

  // Privacidad, idioma y título.
  useEffect(() => {
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, noarchive';

    const ref = document.createElement('meta');
    ref.name = 'referrer';
    ref.content = 'no-referrer';

    document.head.append(robots, ref);

    const prevTitle = document.title;
    const prevLang = document.documentElement.lang;
    document.title = 'Invitación privada · PAVIMUN';
    document.documentElement.lang = 'es-VE';

    return () => {
      robots.remove();
      ref.remove();
      document.title = prevTitle;
      document.documentElement.lang = prevLang;
    };
  }, []);

  // Bloqueo del scroll mientras corre el escrutinio y el umbral.
  useEffect(() => {
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    if (abierta && !umbralMounted) {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    } else {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    };
  }, [abierta, umbralMounted]);

  const abrir = useCallback(() => {
    setAbierta(true);
    if (!reducir) {
      setUmbralMounted(true);
      setUmbralVisible(true);
    }
    continuarMusica(VIDEO_DURATION);
  }, [reducir, continuarMusica]);

  // Si el navegador bloqueó el audio, el primer gesto dentro de la carta lo enciende.
  useEffect(() => {
    if (!abierta) return;
    const gesto = () => {
      if (!audioStarted.current) continuarMusica(VIDEO_DURATION);
    };
    const opts = { passive: true } as const;
    window.addEventListener('pointerdown', gesto, opts);
    window.addEventListener('keydown', gesto, opts);
    window.addEventListener('touchstart', gesto, opts);
    return () => {
      window.removeEventListener('pointerdown', gesto);
      window.removeEventListener('keydown', gesto);
      window.removeEventListener('touchstart', gesto);
    };
  }, [abierta, continuarMusica]);

  useEffect(
    () => () => {
      audioRef.current?.pause();
    },
    [],
  );

  useEffect(() => {
    if (!abierta) return;
    const id = window.setTimeout(() => setGateVisible(false), reducir ? 0 : 450);
    return () => window.clearTimeout(id);
  }, [abierta, reducir]);

  useEffect(() => {
    if (!umbralMounted) return;
    const t1 = window.setTimeout(() => setUmbralVisible(false), 3000);
    const t2 = window.setTimeout(() => setUmbralMounted(false), 4100);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [umbralMounted]);

  useEffect(() => {
    if (abierta && !umbralMounted) tituloRef.current?.focus({ preventScroll: true });
  }, [abierta, umbralMounted]);

  const irA = useCallback(
    (id: string) => {
      document
        .getElementById(id)
        ?.scrollIntoView({ behavior: reducir ? 'auto' : 'smooth', block: 'start' });
    },
    [reducir],
  );

  const [primerNombre, ...restoNombre] = data.nombre.split(' ');
  const apellido = restoNombre.join(' ');

  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden bg-[#fafaf7] text-[#141c2e]">
      <audio ref={audioRef} src={MUSICA} preload="auto" loop />

      {gateVisible && (
        <div
          className={`fixed inset-0 z-50 bg-black transition-opacity duration-500 ease-out ${
            abierta ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
        >
          <GateOEA onOpen={abrir} onHandoff={continuarMusica} reducir={reducir} />
        </div>
      )}

      {umbralMounted && (
        <div
          aria-hidden={!umbralVisible}
          className={`fixed inset-0 z-[45] flex flex-col items-center justify-center bg-[#070d24] px-8 text-center transition-opacity duration-1000 ease-out ${
            umbralVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                'linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)',
              backgroundSize: '52px 52px',
            }}
          />
          <div className="umbral-texto relative">
            <img
              src={LOGO_OEA}
              alt=""
              aria-hidden
              width={512}
              height={512}
              decoding="async"
              className="mx-auto mb-5 h-16 w-16 drop-shadow-[0_4px_20px_rgba(0,0,0,.55)] sm:h-20 sm:w-20"
            />
            <p className="font-mono text-[9px] font-bold tracking-[0.3em] text-[#f5d50f]">
              OEA · PAVIMUN II EDICIÓN
            </p>
            <p className="mx-auto mt-4 max-w-[22ch] text-[clamp(1.7rem,7.5vw,3rem)] font-black leading-[1.06] tracking-[-0.03em] text-white">
              No es un fallo técnico.
              <span className="mt-1 block text-[#f5d50f]">Es una amenaza a la democracia.</span>
            </p>
            <p className="mt-5 font-mono text-[9px] font-bold uppercase tracking-[0.3em] text-[#ff8a7a]">
              El voto se defiende
            </p>
          </div>
        </div>
      )}

      {abierta && (
        <div className="page-enter relative min-h-[100dvh]">
          <a
            href="#amenaza"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-[#f5d50f] focus:px-4 focus:py-3 focus:text-[13px] focus:font-bold focus:text-[#0b1033]"
          >
            Saltar a la invitación
          </a>

          <header className="fixed inset-x-0 top-0 z-40 border-b-2 border-[#101322] bg-[#f2ecdf]">
            <div className="mx-auto flex max-w-[72rem] items-center justify-between gap-2 px-4 py-1.5 sm:gap-3 sm:px-8 sm:py-2.5">
              <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                <img
                  src="/brand/pavimun-mark-blue-512.webp"
                  alt="PAVIMUN"
                  className="h-7 w-auto shrink-0"
                />
                <span aria-hidden className="h-5 w-[2px] shrink-0 bg-[#101322]/25" />
                <img
                  src={LOGO_OEA}
                  alt="OEA"
                  width={512}
                  height={512}
                  decoding="async"
                  className="h-9 w-9 shrink-0 object-contain sm:h-8 sm:w-8"
                />
                <div className="min-w-0 leading-none">
                  <span className="block truncate text-[10px] font-black uppercase tracking-[0.16em] text-[#101322] sm:text-[10.5px] sm:tracking-[0.2em]">
                    Comité OEA
                  </span>
                  <span className="mt-1 block font-serif text-[13px] font-bold italic leading-none text-[#c1121f] sm:text-[15px]">
                    II Edición
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={alternarMusica}
                aria-pressed={musicOn}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center border-2 border-[#101322] bg-[#fbf8f0] text-[#101322] shadow-[2px_2px_0_#c1121f] transition-all hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_#c1121f] active:translate-x-0 active:translate-y-0 active:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c1121f] sm:shadow-[3px_3px_0_#c1121f]"
              >
                {musicOn ? (
                  <Volume2 className="h-4 w-4" aria-hidden />
                ) : (
                  <VolumeX className="h-4 w-4" aria-hidden />
                )}
                <span className="sr-only">Música de la invitación</span>
              </button>
            </div>
          </header>

          <section
            aria-labelledby="t-portada"
            className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden bg-[#0a0f24] px-5 pb-[calc(1.75rem+env(safe-area-inset-bottom))] pt-[5.25rem] text-[#f2ecdf] sm:px-8 sm:pb-[calc(2.25rem+env(safe-area-inset-bottom))] sm:pt-24 lg:px-12"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at 78% 18%, rgba(31,112,88,.22) 0%, rgba(10,15,36,0) 55%), linear-gradient(180deg, #0a0f24 0%, #101322 100%)',
              }}
            />
            {/* sol rojo con trama de imprenta */}
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 bottom-16 h-52 w-52 rounded-full opacity-80 sm:bottom-24 sm:h-80 sm:w-80 sm:opacity-90 lg:right-[7%] lg:top-[15%] lg:bottom-auto lg:h-[30rem] lg:w-[30rem]"
              style={{
                background:
                  'radial-gradient(circle at 46% 42%, #d6202c 0%, #b9151f 58%, #7c0d15 100%)',
              }}
            >
              <div
                className="absolute inset-0 rounded-full opacity-30"
                style={{
                  backgroundImage: 'radial-gradient(#0a0f24 1.6px, transparent 1.7px)',
                  backgroundSize: '8px 8px',
                }}
              />
            </div>
            {/* OEA gigante en contorno */}
            <span
              aria-hidden
              className="pointer-events-none absolute -bottom-6 -left-2 select-none text-[34vw] font-black leading-none tracking-[-0.08em] text-transparent opacity-[0.13] lg:text-[23rem]"
              style={{ WebkitTextStroke: '2px #f2ecdf' }}
            >
              OEA
            </span>
            <div aria-hidden className="grano-cinta pointer-events-none absolute inset-0 opacity-[0.10]" />

            <div className="relative mx-auto grid w-full max-w-[72rem] gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <p className="carta-reveal inline-flex -rotate-1 items-center gap-2 border-2 border-[#c1121f] bg-[#c1121f] px-3 py-1.5 font-mono text-[9.5px] font-black uppercase tracking-[0.18em] text-[#fbf8f0] shadow-[3px_3px_0_rgba(0,0,0,.45)]">
                  <Lock className="h-3 w-3" aria-hidden />
                  Invitación privada · Mesa Directiva
                </p>
                <p
                  className="carta-reveal mt-6 hidden font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#f5d50f] sm:block"
                  style={{ animationDelay: '0.04s' }}
                >
                  Misión de observación · Comité OEA
                </p>

                <h1
                  id="t-portada"
                  ref={tituloRef}
                  tabIndex={-1}
                  style={{ animationDelay: '0.08s' }}
                  className="carta-reveal mt-4 break-words text-[clamp(3.1rem,15vw,7rem)] font-black leading-[0.88] tracking-[-0.045em] focus:outline-none"
                >
                  <span className="sr-only">Invitación privada para {data.nombre}</span>
                  <span className="block text-[#f2ecdf]" aria-hidden>
                    {primerNombre}
                  </span>
                  <span className="relative inline-block" aria-hidden>
                    <span className="absolute left-[0.05em] top-[0.05em] text-[#c1121f]" aria-hidden>
                      {apellido}
                    </span>
                    <span className="relative text-[#f5d50f]">{apellido}</span>
                  </span>
                </h1>

                <div
                  className="carta-reveal mt-6 max-w-xl border-l-[3px] border-[#f5d50f] pl-4 sm:mt-8"
                  style={{ animationDelay: '0.16s' }}
                >
                  <p className="text-[15px] font-black uppercase leading-snug tracking-wide text-white sm:text-[17px]">
                    {data.cargo} · Comité OEA
                  </p>
                  <p className="mt-1.5 font-serif text-[17px] italic leading-snug text-[#e8e0cc] sm:text-[19px]">
                    Manipulación y vulneración de procesos electorales
                  </p>
                  <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10.5px] tracking-[0.08em] text-[#b9c4da]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#f5d50f]" aria-hidden />
                      {data.ciudad}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 text-[#f5d50f]" aria-hidden />
                      {data.fecha}
                    </span>
                  </p>
                </div>

                <blockquote
                  className="carta-reveal mt-6 max-w-lg border-t border-[#f2ecdf]/20 pt-4 font-serif text-[19px] italic leading-snug text-[#f2ecdf]/90 [text-wrap:balance] sm:mt-8 sm:text-[22px]"
                  style={{ animationDelay: '0.22s' }}
                >
                  “Observar no basta: hay que defender el voto.”
                </blockquote>

                {/* credencial OEA en móvil y tablet */}
                <div
                  className="carta-reveal relative z-10 mt-6 flex items-center gap-3 border-2 border-[#f2ecdf]/20 bg-[#0a0f24] p-3 pr-4 shadow-[0_10px_30px_rgba(0,0,0,.35)] lg:hidden"
                  style={{ animationDelay: '0.28s' }}
                >
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[#101322] bg-[#fbf8f0] p-0.5 shadow-[3px_3px_0_#c1121f] sm:h-16 sm:w-16">
                    <img
                      src={LOGO_OEA}
                      alt=""
                      aria-hidden
                      width={512}
                      height={512}
                      decoding="async"
                      className="h-full w-full object-contain"
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-mono text-[8.5px] font-black uppercase leading-[1.5] tracking-[0.15em] text-[#f5d50f]">
                      Organización de los Estados Americanos
                    </span>
                    <span className="mt-1 block font-serif text-[16px] font-bold italic leading-tight text-[#f2ecdf] sm:text-[18px]">
                      Comité OEA · Misión de observación
                    </span>
                  </span>
                </div>
              </div>

              {/* collage editorial de escritorio */}
              <div aria-hidden className="relative hidden h-[27rem] lg:col-span-5 lg:block">
                <div className="absolute right-6 top-4 w-[18rem] rotate-[6deg] border-2 border-[#101322] bg-[#fbf8f0] p-2 shadow-[10px_10px_0_#c1121f]">
                  <Boleta className="w-full" />
                </div>
                <span className="absolute left-0 top-10 -rotate-[8deg] border-[3px] border-[#c1121f] bg-[#0a0f24]/70 px-4 py-2.5 font-mono text-[13px] font-black uppercase tracking-[0.18em] text-[#f5d50f]">
                  Misión OEA
                </span>
                <span className="absolute bottom-16 right-0 rotate-[3deg] bg-[#f5d50f] px-3 py-2 font-mono text-[10px] font-black uppercase tracking-[0.14em] text-[#101322] shadow-[4px_4px_0_#101322]">
                  2 · 3 · 4 abril 2027
                </span>
                <div className="absolute bottom-0 left-0 flex h-36 w-36 -rotate-[7deg] items-center justify-center rounded-full border-[3px] border-[#f2ecdf] bg-[#fbf8f0] p-2 shadow-[8px_8px_0_#f5d50f]">
                  <img
                    src={LOGO_OEA}
                    alt=""
                    width={512}
                    height={512}
                    decoding="async"
                    className="h-full w-full object-contain"
                  />
                </div>
                <span className="absolute bottom-0 left-[9.5rem] max-w-[9.5rem] -rotate-2 bg-[#fbf8f0] px-2.5 py-2 font-mono text-[8px] font-black uppercase leading-[1.5] tracking-[0.12em] text-[#101322] shadow-[4px_4px_0_#101322]">
                  Organización de los Estados Americanos
                </span>
              </div>
            </div>

            <div
              className="carta-reveal relative mx-auto mt-6 w-full max-w-[72rem] sm:mt-8"
              style={{ animationDelay: '0.32s' }}
            >
              <button
                type="button"
                onClick={() => irA('amenaza')}
                className="group inline-flex min-h-[56px] w-full items-center justify-between gap-3 border-2 border-[#101322] bg-[#f5d50f] px-5 py-3.5 font-mono text-[11.5px] font-black tracking-[0.22em] text-[#101322] shadow-[5px_5px_0_#c1121f] transition-all duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_#c1121f] active:translate-x-0 active:translate-y-0 active:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:w-auto sm:justify-center sm:gap-3 sm:px-7"
              >
                VER LA INVITACIÓN
                <ArrowDown
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5"
                  aria-hidden
                />
              </button>
            </div>
          </section>

          <Amenaza />
          <Comision />
          <Invitacion data={data} />
          <Decision data={data} />
        </div>
      )}
    </div>
  );
}
