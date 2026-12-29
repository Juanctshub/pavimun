import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  Building2,
  CalendarDays,
  Check,
  ChevronRight,
  Eye,
  Landmark,
  Lock,
  MapPin,
  Megaphone,
  MessageCircle,
  Vote,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Invitacion } from '../data/invitaciones';

const BASE = '/invitaciones/oea';
const VIDEO = `${BASE}/oea-protesta.mp4`;
const POSTER = `${BASE}/oea-protesta-poster.jpg`;
const MUSICA = `${BASE}/they-dont-care-about-us.mp3`;
/** Duración exacta del clip de protesta. */
const VIDEO_DURATION = 43.333333;
/** En el MP3, la canción del video empieza en 18,0735 s (medido por correlación). */
const SONG_OFFSET = 18.0735;
/** Punto del MP3 donde continúa la canción al cortarse el video. */
const SONG_CONTINUE = SONG_OFFSET + VIDEO_DURATION;
const MUSIC_VOLUME = 0.85;

const LINEAS_VIDEO = [
  { desde: 0, texto: 'El pueblo toma la calle.' },
  { desde: 8, texto: 'La desinformación también moviliza.' },
  { desde: 17, texto: 'Observar no basta: hay que defender el voto.' },
  { desde: 27, texto: 'Cuando la institución falla, la ciudadanía responde.' },
  { desde: 36, texto: 'Acta en verificación…' },
] as const;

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

/**
 * Pantalla de carga: video de protesta con su audio original.
 * 0,6 s antes de que termine el clip, la canción toma el relevo desde el
 * mismo punto del MP3 (handoff) para que no se corte.
 * Si el navegador bloquea el autoplay con sonido, el primer toque en
 * cualquier parte lo activa (sin mostrar botón).
 */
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
  const [tiempo, setTiempo] = useState(0);
  const abiertoRef = useRef(false);
  const handoffRef = useRef(false);

  const abrirExpediente = useCallback(() => {
    if (abiertoRef.current) return;
    abiertoRef.current = true;
    videoRef.current?.pause();
    onOpen();
  }, [onOpen]);

  useEffect(() => {
    if (reducir) {
      abrirExpediente();
      return;
    }
    const v = videoRef.current;
    if (!v) return;

    // Intentar arrancar con sonido; si el navegador lo bloquea, corre mudo
    // y el primer toque en cualquier parte lo activa.
    v.muted = false;
    v.volume = 1;
    v.currentTime = 0;
    void v.play().catch(() => {
      v.muted = true;
      void v.play().catch(() => undefined);
    });

    return () => {
      v.pause();
    };
  }, [reducir, abrirExpediente]);

  // Red de seguridad: si la cinta no carga o no arranca, se abre igual.
  useEffect(() => {
    if (reducir) return;
    const id = window.setTimeout(abrirExpediente, 48000);
    return () => window.clearTimeout(id);
  }, [reducir, abrirExpediente]);

  // Primer toque en cualquier parte: activa el sonido del video (sin botón).
  useEffect(() => {
    if (reducir) return;
    const activar = () => {
      const v = videoRef.current;
      if (!v) return;
      if (handoffRef.current) {
        // Si el relevo al MP3 quedó bloqueado por el navegador, este gesto lo enciende.
        onHandoff(VIDEO_DURATION);
        return;
      }
      if (v.muted) {
        v.muted = false;
        v.volume = 1;
        void v.play().catch(() => undefined);
      }
    };
    const opts = { passive: true } as const;
    window.addEventListener('pointerdown', activar, opts);
    window.addEventListener('keydown', activar, opts);
    window.addEventListener('touchstart', activar, opts);
    return () => {
      window.removeEventListener('pointerdown', activar);
      window.removeEventListener('keydown', activar);
      window.removeEventListener('touchstart', activar);
    };
  }, [reducir, onHandoff]);

  const alTiempo = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    setTiempo(v.currentTime);
    // Handoff: 0,6 s antes del final, el MP3 sigue la canción desde el punto exacto
    // y silenciamos el video para que no se solapen.
    if (!handoffRef.current && Number.isFinite(v.duration) && v.duration - v.currentTime <= 0.6) {
      handoffRef.current = true;
      onHandoff(v.currentTime);
      v.muted = true;
    }
  }, [onHandoff]);

  const handleEnd = useCallback(() => {
    if (!handoffRef.current) {
      handoffRef.current = true;
      onHandoff(VIDEO_DURATION);
    }
    abrirExpediente();
  }, [onHandoff, abrirExpediente]);

  const lineaIdx = LINEAS_VIDEO.reduce((acc, l, i) => (tiempo >= l.desde ? i : acc), 0);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black text-[#f1ead9]" aria-busy="true">
      <p role="status" className="sr-only">
        Cargando la invitación.
      </p>

      <img
        src={POSTER}
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-30 blur-2xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 42%, rgba(179,38,30,.30) 0%, rgba(0,0,0,.92) 72%)',
        }}
      />
      <div aria-hidden className="film-lineas pointer-events-none absolute inset-0 opacity-40" />

      <div className="relative flex h-full flex-col">
        <div className="mx-auto flex w-full max-w-[56rem] items-center justify-between gap-3 px-5 pt-6">
          <div className="flex items-center gap-2.5">
            <img src="/brand/pavimun-mark-yellow-512.webp" alt="PAVIMUN" className="h-5 w-auto" />
            <span className="whitespace-nowrap font-mono text-[9px] font-bold tracking-[0.22em] text-white/55">
              PAVIMUN II EDICIÓN
              <span className="hidden sm:inline"> · OEA</span>
            </span>
          </div>
          <p className="flex shrink-0 items-center gap-2 whitespace-nowrap font-mono text-[9px] font-bold tracking-[0.2em] text-[#ff8a7a]">
            <span className="rec-punto h-1.5 w-1.5 rounded-full bg-[#ff5240]" aria-hidden />
            EN VIVO · OEA
          </p>
        </div>

        <div className="relative flex flex-1 items-center justify-center overflow-hidden">
          <div className="relative aspect-video w-[138%] max-w-[76rem] shrink-0 overflow-hidden sm:w-[min(100%,calc((100svh_-_7rem)*16/9))] sm:max-w-[68rem]">
            <video
              ref={videoRef}
              src={VIDEO}
              poster={POSTER}
              playsInline
              preload="auto"
              controls={false}
              disablePictureInPicture
              onTimeUpdate={alTiempo}
              onEnded={handleEnd}
              onError={handleEnd}
              aria-label="Video de archivo: protestas ciudadanas en las calles"
              className="cinta-inestable block aspect-video w-full bg-black object-cover"
            />
            <div
              aria-hidden
              className="film-lineas pointer-events-none absolute inset-0 opacity-45"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(0,0,0,0) 38%, rgba(0,0,0,.72) 100%), linear-gradient(180deg, rgba(0,0,0,.28) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 70%, rgba(0,0,0,.55) 100%)',
              }}
            />
            <span aria-hidden className="absolute left-[calc(13.77%_+_0.75rem)] top-3 h-4 w-4 border-l border-t border-[#f5d50f]/70 sm:left-3" />
            <span aria-hidden className="absolute right-[calc(13.77%_+_0.75rem)] top-3 h-4 w-4 border-r border-t border-[#f5d50f]/70 sm:right-3" />
            <span aria-hidden className="absolute bottom-3 left-[calc(13.77%_+_0.75rem)] h-4 w-4 border-b border-l border-[#f5d50f]/70 sm:left-3" />
            <span aria-hidden className="absolute bottom-3 right-[calc(13.77%_+_0.75rem)] h-4 w-4 border-b border-r border-[#f5d50f]/70 sm:right-3" />

            <p className="absolute left-[calc(13.77%_+_1.25rem)] top-4 flex items-center gap-1.5 font-mono text-[9px] font-bold tracking-[0.2em] text-white/80 sm:left-5 sm:hidden">
              <span className="rec-punto h-1.5 w-1.5 rounded-full bg-[#ff5240]" aria-hidden />
              EN DIRECTO
            </p>
            <p className="absolute right-[calc(13.77%_+_1.25rem)] top-4 font-mono text-[9px] font-bold tracking-[0.18em] text-white/70 sm:right-5">
              ARCHIVO · LA CALLE
            </p>
          </div>
        </div>

        {/* Frases que acompañan la protesta */}
        <div className="relative z-10 mx-auto w-full max-w-[42rem] px-6 pb-[calc(1.6rem+env(safe-area-inset-bottom))] text-center">
          <p
            key={lineaIdx}
            className="linea-cinta mx-auto max-w-[24ch] text-[clamp(1.15rem,5vw,1.7rem)] font-black uppercase leading-[1.08] tracking-[-0.01em] text-white [text-wrap:balance]"
          >
            <span className="text-[#f5d50f]">›</span> {LINEAS_VIDEO[lineaIdx].texto}
          </p>
          <p className="mt-3 font-mono text-[9px] font-bold uppercase tracking-[0.24em] text-[#ff8a7a]/80">
            El voto se defiende
          </p>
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
      className="relative scroll-mt-16 bg-[#fafaf7] px-5 py-14 sm:px-8 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[46rem]">
        <div className="flex items-start justify-between gap-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-pavi-navy/70">
            01 · La amenaza
          </p>
          <span className="inline-block -rotate-2 bg-[#b3261e] px-2 py-1 font-mono text-[8.5px] font-black uppercase tracking-[0.14em] text-[#f8f5ec] shadow-[2px_2px_0_#1a2164] sm:text-[9px] sm:tracking-[0.16em]">
            La calle responde
          </span>
        </div>

        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
          style={{ background: 'repeating-linear-gradient(90deg, #b3261e 0 24px, #f5d50f 24px 48px)' }}
        />

        <h2
          id="t-amenaza"
          className="mt-4 text-[clamp(1.85rem,8vw,3rem)] font-black uppercase leading-[1.02] tracking-[-0.025em] text-pavi-navy [text-wrap:balance]"
        >
          El voto no se manipula <span className="text-[#b3261e]">solo.</span>
        </h2>

        <p className="mt-5 text-[15px] leading-[1.8] text-[#3f4652] sm:text-[17px]">
          <span className="sm:hidden">
            Desinformación y presión institucional pueden torcer una elección antes del último conteo.
            Su tarea: detectarlo y responder.
          </span>
          <span className="hidden sm:inline">
            Desinformación, campañas coordinadas, presión institucional y fallas de observación pueden
            torcer una elección antes de que se cuente el último voto. La amenaza no siempre entra por
            la puerta de las urnas: entra por los datos, las narrativas y las instituciones.
          </span>
        </p>

        <ul className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {EJES.map(({ Icono, titulo, texto }) => (
            <li
              key={titulo}
              className="rounded-xl border-2 border-pavi-navy bg-white p-4 shadow-[5px_5px_0_#1a2164]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#b3261e] text-white">
                <Icono className="h-5 w-5" aria-hidden />
              </span>
              <p className="mt-3 text-[13.5px] font-black uppercase leading-tight tracking-tight text-pavi-navy">
                {titulo}
              </p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-pavi-muted">{texto}</p>
            </li>
          ))}
        </ul>

        <figure className="relative mt-8 overflow-hidden rounded-2xl border border-pavi-navy/15 bg-[#f4f0e6] p-5 shadow-[0_18px_44px_rgba(11,16,51,.08)] sm:p-6">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.05]"
            style={{
              backgroundImage:
                'linear-gradient(#1a2164 1px, transparent 1px), linear-gradient(90deg, #1a2164 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-pavi-navy/70">
                Acta de verificación
              </p>
              <p className="mt-1 text-[17px] font-black tracking-tight text-pavi-navy sm:text-[19px]">
                Lo que sostiene una elección.
              </p>
            </div>
            <span
              aria-hidden
              className="shrink-0 -rotate-[5deg] rounded-full border-2 border-[#b3261e]/70 px-2.5 py-1 font-mono text-[8px] font-black uppercase leading-tight tracking-[0.12em] text-[#b3261e]"
            >
              Bajo
              <br />
              alerta
            </span>
          </div>
          <ul className="relative mt-5 space-y-2">
            {filas.map((fila) => (
              <li
                key={fila.texto}
                className="flex items-center justify-between gap-3 border-b border-pavi-navy/10 pb-2 last:border-b-0 last:pb-0"
              >
                <span className="flex items-center gap-2 text-[12.5px] font-semibold text-pavi-ink sm:text-[13px]">
                  <span
                    className={`h-2 w-2 rounded-full ${fila.mal ? 'bg-[#b3261e]' : 'bg-pavi-green'}`}
                    aria-hidden
                  />
                  {fila.texto}
                </span>
                <span
                  className={`shrink-0 font-mono text-[8.5px] font-bold uppercase tracking-[0.1em] ${
                    fila.mal ? 'text-[#b3261e]' : 'text-pavi-green'
                  }`}
                >
                  {fila.estado}
                </span>
              </li>
            ))}
          </ul>
          <figcaption className="relative mt-4 font-mono text-[9px] uppercase tracking-[0.15em] text-pavi-muted">
            La integridad electoral se defiende en cada eslabón.
          </figcaption>
        </figure>

        <p className="mt-7 text-[15px] font-bold leading-[1.6] text-pavi-green sm:text-[17px]">
          Por eso pensamos en usted.
        </p>
      </div>
    </section>
  );
}

function Comision() {
  return (
    <section
      aria-labelledby="t-comision"
      className="relative overflow-hidden bg-[#0b1236] px-5 py-14 text-[#f1ead9] sm:px-8 sm:py-24"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-1.5"
        style={{ background: 'repeating-linear-gradient(90deg, #b3261e 0 24px, #f5d50f 24px 48px)' }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 88% 0%, rgba(31,112,88,.36) 0%, rgba(11,18,54,0) 55%), radial-gradient(ellipse at 0% 100%, rgba(179,38,30,.50) 0%, rgba(11,18,54,0) 55%)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)',
          backgroundSize: '52px 52px',
        }}
      />
      <Boleta className="pointer-events-none absolute -right-16 bottom-4 hidden w-[19rem] rotate-[8deg] opacity-[0.12] lg:block" />

      <div className="relative mx-auto w-full max-w-[46rem]">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[#f5d50f]">
          02 · El comité
        </p>
        <h2
          id="t-comision"
          className="mt-4 text-[clamp(1.85rem,8vw,2.9rem)] font-black uppercase leading-[1.02] tracking-[-0.025em]"
        >
          Comité <span className="text-[#ff8a7a]">OEA.</span>
        </h2>
        <p className="mt-5 text-[15px] leading-[1.8] text-[#cfd6e6] sm:text-[17px]">
          <span className="sm:hidden">
            Tres días para analizar cómo se manipulan los procesos electorales y cómo defenderlos.
          </span>
          <span className="hidden sm:inline">
            Durante tres días, la mesa analiza cómo se manipulan y vulneran los procesos electorales en
            el continente: desinformación, observación, actores externos y respuestas institucionales.
            La Carta Democrática Interamericana es el marco de referencia.
          </span>
        </p>

        <ol className="mt-8 space-y-3">
          {[
            {
              n: '01',
              t: 'Desinformación y campañas coordinadas',
              d: 'Detectar operaciones que alteran la percepción pública antes y después del voto.',
            },
            {
              n: '02',
              t: 'Observación y garantías electorales',
              d: 'Evaluar misiones de observación, actas y condiciones reales de competencia.',
            },
            {
              n: '03',
              t: 'Institucionalidad democrática',
              d: 'Qué hacer cuando las reglas, los árbitros o los resultados son cuestionados.',
            },
          ].map((item) => (
            <li
              key={item.n}
              className="flex items-start gap-4 border-l-4 border-[#b3261e] bg-white/[0.05] p-4 sm:p-5"
            >
              <span className="font-mono text-[11px] font-black tracking-[0.16em] text-[#f5d50f]">
                {item.n}
              </span>
              <div>
                <p className="text-[14px] font-black uppercase leading-tight tracking-tight text-white sm:text-[15.5px]">
                  {item.t}
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[#b9c4da] sm:text-[13.5px]">
                  {item.d}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="relative mt-8 overflow-hidden border border-[#f5d50f]/40 bg-white/[0.04] p-5 sm:p-6">
          <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-[#b3261e]" />
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-[#f5d50f]">
            La pregunta de la mesa
          </p>
          <p className="mt-3 text-[19px] font-extrabold leading-snug tracking-tight text-white sm:text-[22px]">
            ¿Cómo debe responder la comunidad interamericana cuando un proceso electoral es manipulado
            o vulnerado?
          </p>
          <p className="mt-4 hidden font-mono text-[9.5px] tracking-[0.12em] text-[#9fb0d0] sm:block">
            DESINFORMACIÓN · OBSERVACIÓN · INSTITUCIONES · SOBERANÍA
          </p>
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
      className="relative scroll-mt-16 bg-[#fafaf7] px-5 py-14 sm:px-8 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[46rem]">
        <article className="relative overflow-hidden rounded-2xl border border-pavi-navy/15 bg-white p-5 shadow-[0_28px_70px_rgba(11,16,51,.10)] sm:p-10">
          <span
            aria-hidden
            className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-pavi-navy via-[#b3261e] to-pavi-yellow"
          />
          <span
            aria-hidden
            className="absolute right-5 top-24 hidden rotate-[4deg] border-2 border-[#b3261e]/70 px-2 py-1 font-mono text-[8.5px] font-black uppercase tracking-[0.14em] text-[#b3261e]/80 sm:inline-block"
          >
            Misión oficial
          </span>

          <div className="flex items-center justify-between gap-3 border-b-2 border-double border-pavi-navy/15 pb-2 font-mono text-[9px] uppercase tracking-[0.2em] text-pavi-muted">
            <span>PAVIMUN · Mesa Directiva</span>
            <span>OEA · II Edición</span>
          </div>

          <p className="mt-5 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-pavi-navy/70">
            03 · La invitación
          </p>
          <h2
            id="t-invitacion"
            className="mt-3 text-[clamp(1.85rem,8vw,2.8rem)] font-black leading-[1.06] tracking-[-0.03em] text-pavi-navy"
          >
            La invitación.
          </h2>

          <dl className="mt-6 overflow-hidden rounded-xl border border-pavi-navy/15 bg-white">
            {[
              { Icono: CalendarDays, etiqueta: 'Fecha', valor: data.fecha },
              { Icono: MapPin, etiqueta: 'Sede', valor: `${data.ciudad} · Colegio Pablo VI` },
              { Icono: Building2, etiqueta: 'Evento', valor: data.evento },
              {
                Icono: Vote,
                etiqueta: 'Comité',
                valor: 'OEA · Manipulación y vulneración de procesos electorales',
              },
            ].map(({ Icono, etiqueta, valor }) => (
              <div
                key={etiqueta}
                className="flex items-start gap-2.5 border-b border-pavi-navy/10 px-3.5 py-3 last:border-b-0 sm:gap-3 sm:px-4"
              >
                <Icono className="mt-0.5 h-4 w-4 shrink-0 text-pavi-green" aria-hidden />
                <dt className="mt-0.5 w-[54px] shrink-0 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-pavi-muted sm:w-[62px] sm:tracking-[0.16em]">
                  {etiqueta}
                </dt>
                <dd className="min-w-0 flex-1 text-[12.5px] font-bold leading-snug text-pavi-navy sm:text-[13px]">
                  {valor}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 space-y-5 text-[14px] leading-[1.85] text-[#2b3342] sm:text-[16px]">
            {/* Móvil: versión corta */}
            <p className="sm:hidden">
              Es un placer invitarle a formar parte de la Mesa Directiva de PAVIMUN II Edición como{' '}
              {data.cargo} del comité OEA. Quedamos atentos a su respuesta.
            </p>
            {/* Escritorio: carta completa */}
            <div className="hidden space-y-5 sm:block">
              {parrafos.map((t, i) => (
                <p key={i}>{t}</p>
              ))}
            </div>
          </div>

          <p className="mt-8 font-serif text-[22px] italic leading-snug text-pavi-navy sm:text-[26px]">
            Lo esperamos en la mesa.
          </p>

          <div className="mt-9 grid grid-cols-2 gap-5 border-t border-pavi-navy/15 pt-7 sm:mt-10 sm:gap-12 sm:pt-8">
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
                <div className="mt-2.5 border-t border-pavi-navy/20 pt-2.5 sm:mt-3 sm:pt-3">
                  <p className="text-[13px] font-bold leading-tight text-pavi-navy sm:text-[15px]">
                    {f.nombre}
                  </p>
                  <p className="mt-1 font-mono text-[8px] font-bold uppercase leading-relaxed tracking-[0.08em] text-pavi-muted sm:text-[9.5px] sm:tracking-[0.14em]">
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
      titulo: 'Cuenten conmigo',
      detalle: 'Confirmo y el equipo me escribe con los siguientes pasos.',
      detalleCorto: 'Confirmo y el equipo me escribe.',
      url: `https://wa.me/${data.rsvp[0]}?text=${encodeURIComponent(data.mensajeAceptar)}`,
      icono: <Check className="h-5 w-5" aria-hidden />,
      canal: '+58 412-150 4444',
    },
    {
      id: 'info' as const,
      titulo: 'Quiero hablarlo antes',
      detalle: 'Tengo un par de preguntas antes de decidir.',
      detalleCorto: 'Tengo preguntas antes de decidir.',
      url: `https://wa.me/${data.rsvp[1]}?text=${encodeURIComponent(data.mensajeInfo)}`,
      icono: <MessageCircle className="h-5 w-5" aria-hidden />,
      canal: '+58 412-293 7583',
    },
  ];

  const activo = opciones.find((o) => o.id === abierto);

  return (
    <section
      id="respuesta"
      aria-labelledby="t-respuesta"
      className="relative scroll-mt-16 overflow-hidden bg-[#070d24] px-5 py-14 text-[#f1ead9] sm:px-8 sm:py-24"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-1.5"
        style={{ background: 'repeating-linear-gradient(90deg, #b3261e 0 24px, #f5d50f 24px 48px)' }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 82% 8%, rgba(179,38,30,.42) 0%, rgba(7,13,36,0) 55%), radial-gradient(ellipse at 0% 100%, rgba(31,112,88,.20) 0%, rgba(7,13,36,0) 50%), linear-gradient(180deg, rgba(7,13,36,.2) 0%, rgba(7,13,36,.92) 100%)',
        }}
      />
      <Boleta className="pointer-events-none absolute -right-20 bottom-[-4rem] hidden w-[24rem] rotate-[10deg] opacity-[0.10] sm:block" />

      <div className="relative mx-auto w-full max-w-[42rem]">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[#f5d50f]">
          04 · La respuesta
        </p>
        <h2
          id="t-respuesta"
          className="mt-4 text-[clamp(1.95rem,8vw,3rem)] font-black uppercase leading-[1.02] tracking-[-0.025em] text-white"
        >
          ¿Se suma a la <span className="text-[#ff8a7a]">misión?</span>
        </h2>
        <p className="mt-4 max-w-md text-[14px] leading-relaxed text-[#cfd6e6] sm:text-[15px]">
          Se abre WhatsApp con el mensaje ya escrito. Solo falta enviarlo.
        </p>
        <p className="mt-4 inline-block -rotate-1 border-2 border-[#f5d50f]/70 px-2.5 py-1 font-mono text-[8.5px] font-black uppercase tracking-[0.16em] text-[#f5d50f]">
          La democracia no se defiende sola
        </p>

        <div className="mt-8 space-y-3">
          {opciones.map((o) => (
            <a
              key={o.id}
              href={o.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-describedby={`ayuda-${o.id}`}
              onClick={() => setAbierto(o.id)}
              className="group flex min-h-[76px] items-center gap-4 border border-white/20 border-l-4 border-l-[#b3261e] bg-white/[0.05] px-4 py-4 backdrop-blur-sm transition-colors duration-200 hover:border-[#f5d50f] hover:border-l-[#b3261e] hover:bg-white/[0.09] active:bg-white/[0.1] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d50f] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070d24] sm:px-5"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#f5d50f]/60 bg-[#b3261e]/20 text-[#f5d50f]">
                {o.icono}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold tracking-tight text-white">
                  {o.titulo}
                </span>
                <span className="mt-0.5 block text-[12px] leading-relaxed text-[#cfd6e6] sm:hidden">
                  {o.detalleCorto}
                </span>
                <span className="mt-0.5 hidden text-[12px] leading-relaxed text-[#cfd6e6] sm:block">
                  {o.detalle}
                </span>
                <span className="sr-only">— se abre WhatsApp en una pestaña nueva</span>
              </span>
              <ChevronRight
                className="h-4 w-4 shrink-0 text-white/50 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#f5d50f]"
                aria-hidden
              />
            </a>
          ))}
        </div>

        <p id="ayuda-aceptar" className="sr-only">
          Abre WhatsApp con el mensaje ya redactado. Si no se abre, escriba al +58 412-150 4444.
        </p>
        <p id="ayuda-info" className="sr-only">
          Abre WhatsApp con el mensaje ya redactado. Si no se abre, escriba al +58 412-293 7583.
        </p>

        <p role="status" className="mt-4 min-h-[2.5rem] text-[12px] leading-relaxed text-[#cfd6e6]">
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

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
          <p className="font-mono text-[9.5px] leading-relaxed tracking-[0.14em] text-[#9fb0d0]">
            {data.evento} · Colegio Pablo VI
            <br />
            {data.ciudad}
          </p>
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-1 px-2 text-[11px] font-semibold tracking-[0.18em] text-white/80 transition-colors hover:text-[#f5d50f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d50f]"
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

          <header className="fixed inset-x-0 top-0 z-40 border-b border-pavi-navy/10 bg-[#fafaf7]/90 backdrop-blur">
            <div className="mx-auto flex max-w-[42rem] items-center justify-between gap-3 px-5 py-2.5">
              <div className="flex items-center gap-2.5">
                <img src="/brand/pavimun-mark-blue-512.webp" alt="PAVIMUN" className="h-6 w-auto" />
                <span className="text-[9px] font-bold tracking-[0.24em] text-pavi-navy/70">
                  II EDICIÓN
                </span>
                <span aria-hidden className="hidden h-3 w-px bg-pavi-navy/20 sm:block" />
                <span className="hidden font-mono text-[9px] font-bold tracking-[0.18em] text-pavi-green sm:inline">
                  OEA · MISIÓN
                </span>
              </div>
              <button
                type="button"
                onClick={alternarMusica}
                aria-pressed={musicOn}
                className="inline-flex h-11 w-11 items-center justify-center border border-pavi-navy/15 bg-white text-pavi-navy transition-colors hover:border-[#b3261e] hover:text-[#b3261e] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b3261e]"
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
            className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden bg-[#0b1236] px-5 pb-[calc(2.5rem+env(safe-area-inset-bottom))] pt-24 text-white sm:px-8"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-1.5"
              style={{ background: 'repeating-linear-gradient(90deg, #b3261e 0 24px, #f5d50f 24px 48px)' }}
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at 88% 8%, rgba(31,112,88,.36) 0%, rgba(11,18,54,0) 55%), radial-gradient(ellipse at 0% 100%, rgba(179,38,30,.55) 0%, rgba(11,18,54,0) 55%)',
              }}
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage:
                  'linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)',
                backgroundSize: '48px 48px',
              }}
            />
            <Boleta className="pointer-events-none absolute right-[-4.5rem] top-28 w-[15rem] rotate-[10deg] opacity-[0.10] sm:hidden" />
            <Boleta className="pointer-events-none absolute -right-10 top-24 hidden w-[22rem] rotate-[8deg] opacity-[0.14] sm:block lg:right-8 lg:w-[26rem]" />

            <div className="relative mx-auto w-full max-w-[42rem]">
              <p className="carta-reveal inline-flex items-center gap-2 border border-[#f5d50f]/70 bg-[#0b1236]/30 px-2.5 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-[#f5d50f]">
                <Lock className="h-3 w-3" aria-hidden />
                Invitación privada · Mesa Directiva
              </p>
              <p
                className="carta-reveal mt-5 font-mono text-[9.5px] font-bold uppercase tracking-[0.22em] text-[#9fb0d0]"
                style={{ animationDelay: '0.04s' }}
              >
                Misión de observación · OEA
              </p>

              <h1
                id="t-portada"
                ref={tituloRef}
                tabIndex={-1}
                style={{ animationDelay: '0.08s' }}
                className="carta-reveal mt-4 break-words text-[clamp(3rem,14vw,6rem)] font-black leading-[0.92] tracking-[-0.04em] [text-wrap:balance] focus:outline-none"
              >
                <span className="sr-only">Invitación privada para {data.nombre}</span>
                <span className="block" aria-hidden>
                  {primerNombre}
                </span>
                <span className="block text-[#f5d50f]" aria-hidden>
                  {apellido}
                </span>
              </h1>

              <div
                className="carta-reveal mt-7 max-w-md border-l-2 border-[#f5d50f] pl-4"
                style={{ animationDelay: '0.16s' }}
              >
                <p className="text-[15px] font-bold leading-snug text-white sm:text-[16px]">
                  {data.cargo} · Comité OEA
                </p>
                <p className="mt-1 text-[13px] leading-snug text-[#cfd6e6]">
                  Manipulación y vulneración de procesos electorales
                </p>
                <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10.5px] tracking-[0.1em] text-[#b9c4da]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#f5d50f]" aria-hidden />
                    {data.ciudad}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 text-[#f5d50f]" aria-hidden />
                    {data.fecha}
                  </span>
                </p>
                <p className="mt-4 inline-block -rotate-1 border-2 border-[#b3261e] bg-[#b3261e]/20 px-2.5 py-1 font-mono text-[8.5px] font-black uppercase tracking-[0.16em] text-[#ffb4a8]">
                  La calle también fiscaliza
                </p>
              </div>

              <dl
                aria-hidden
                style={{ animationDelay: '0.24s' }}
                className="carta-reveal mt-9 grid max-w-md grid-cols-3 divide-x divide-white/15 border-y border-white/15 py-4"
              >
                {[
                  ['03', 'Ejes de trabajo'],
                  ['35', 'Estados miembros'],
                  ['01', 'Mesa directiva'],
                ].map(([dato, etiqueta], i) => (
                  <div key={etiqueta} className={i === 0 ? 'pr-3' : i === 1 ? 'px-3' : 'pl-3'}>
                    <dt className="font-mono text-[8px] font-bold uppercase tracking-[0.1em] text-[#9fb0d0]">
                      {etiqueta}
                    </dt>
                    <dd className="mt-1.5 font-mono text-[22px] font-black leading-none text-white sm:text-[26px]">
                      {dato}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div
              className="carta-reveal relative mx-auto mt-10 w-full max-w-[42rem] sm:mt-0"
              style={{ animationDelay: '0.32s' }}
            >
              <button
                type="button"
                onClick={() => irA('amenaza')}
                className="group inline-flex min-h-[52px] w-full items-center justify-between gap-3 border border-[#f5d50f]/70 bg-[#070d24]/40 px-5 py-3.5 font-mono text-[11px] font-bold tracking-[0.24em] text-white backdrop-blur-sm transition-colors duration-200 hover:bg-[#f5d50f] hover:text-[#0b1236] active:bg-[#f5d50f]/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d50f] sm:w-auto sm:justify-center sm:gap-3 sm:px-6"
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
