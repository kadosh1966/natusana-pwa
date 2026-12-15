import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Heart, Flame, Coins, Award, RefreshCw, Sparkles,
  Trophy, Download, Eye, EyeOff, LogOut,
  UserPlus, ArrowLeft, Lock, Gamepad2,
  ExternalLink, KeyRound, Mail, UserCog, Star, RotateCcw
} from 'lucide-react';

// ============================================================================
// 1. CONFIGURACIÓN DE SUPABASE, EMAILJS, LOGO, MASCOTA, ICONOS, XP Y BANNER
// ============================================================================
const SUPABASE_URL = 'https://yxpcctelsoqtsvtcczbc.supabase.co';
const SUPABASE_KEY = 'sb_publishable_edcInk7TUTAxp9VjxvU0rg_e4_pCemG';
const STORAGE_KEY = 'natusana_active_session_v3';
const SPLASH_SESSION_KEY = 'natusana_splash_seen_v1';

// Duración de la animación de entrada tras cargar la imagen (1.80s del WebP + 0.35s de salida suave)
const SPLASH_DURATION_MS = 2150;
const SPLASH_MAX_WAIT_MS = 5000;

// Rutas fijas en la carpeta public/ de GitHub (actualizables sin tocar código)
const LOGO_PATHS = ['/logo-natusana.webp', '/NatuSana-logo.webp', '/logo-natusana.png', '/mascota/01-leyendo-original.webp'];

const MASCOT_PATHS = {
  leyendo: '/mascota/01-leyendo-original.webp',
  saludando: '/mascota/02-saludando.webp',
  pensativo: '/mascota/03-pensativo.webp',
  idea: '/mascota/04-idea.webp',
  correcta: '/mascota/05-respuesta-correcta.webp',
  confundido: '/mascota/06-confundido.webp',
  celebrando: '/mascota/08-celebrando.webp',
  trofeo: '/mascota/09-trofeo.webp',
  lupa: '/mascota/13-lupa.webp',
  animEntrada: '/mascota/natusana-entrada-semilla.webp',
  animCategoria: '/mascota/natusana-categoria-completada.webp'
};

// LLAVES OFICIALES DE EMAILJS CONECTADAS A natusana.app@gmail.com
const EMAILJS_CONFIG = {
  serviceId: 'service_cbvpnvl',
  templateId: 'template_axne6nn',
  publicKey: 'Uf5pOKuMNaDm3xEsy'
};

// CONFIGURACIÓN DEL BANNER PUBLICITARIO INFERIOR FIJO (solo visible dentro de la app, oculto en Bienvenida)
// Para activar un auspiciador real luego, pega la URL de su imagen en imageUrl y cambia badgeText/titleText/ctaText/linkUrl.
const BANNER_CONFIG = {
  imageUrl: '',
  linkUrl:
    'https://wa.me/51954020424?text=Hola%2C%20vi%20el%20espacio%20publicitario%20en%20la%20app%20NatuSana%20y%20quiero%20informaci%C3%B3n%20para%20auspiciar%20mi%20marca%20o%20tienda.',
  badgeText: '',
  titleText: 'ESPACIO RESERVADO PARA AUSPICIADORES',
  ctaText: 'Anuncia aquí'
};

// Reglas pedagógicas y economía de XP v2.2:
// - 10 lecciones x 10 preguntas, 9 aciertos (3 estrellas) y 2 corazones por lección
// - Aprobar lección nueva: +10 XP por acierto + 30 XP bono aprobar (120 XP con 9/10)
// - Ronda perfecta (10/10 sin errores): +20 XP extra (150 XP totales)
// - Reprobar (0 corazones): 0 XP (protege el Ranking contra farmeo)
// - Repaso de una lección ya aprobada anteriormente: +20 XP fijos al aprobar
const LESSONS_PER_SPECIALTY = 10;
const QUESTIONS_PER_LESSON = 10;
const MIN_CORRECT_FOR_3_STARS = 9;
const MAX_LIVES_PER_LESSON = 2;

const XP_PER_CORRECT = 10;
const XP_BONUS_APPROVE = 30;
const XP_BONUS_PERFECT = 20;
const XP_REVIEW_BONUS = 20;

const supabaseRequest = async (endpoint, options = {}) => {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}`, {
    ...options,
    headers: {
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || res.statusText);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
};

// Lectura segura de atajos de prueba en URL: ?test=splash | ?test=celebracion
const getUrlTestParam = () => {
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get('test') || '').trim().toLowerCase();
  } catch {
    return '';
  }
};

// ============================================================================
// COMPONENTES VISUALES: LOGO, MASCOTA POR ESTADOS, ICONOS WEBP Y ANIMACIONES
// ============================================================================
function NatuSanaLogo({ size = 'sm' }) {
  const [idx, setIdx] = useState(0);
  const dimensions =
    size === 'xl'
      ? 'w-36 h-36'
      : size === 'lg'
      ? 'w-28 h-28'
      : size === 'md'
      ? 'w-14 h-14'
      : size === 'header'
      ? 'w-11 h-11'
      : 'w-8 h-8';

  if (idx < LOGO_PATHS.length) {
    return (
      <img
        src={LOGO_PATHS[idx]}
        alt="NatuSana"
        onError={() => setIdx(i => i + 1)}
        className={`${dimensions} object-contain select-none`}
      />
    );
  }

  return (
    <div
      className={`${
        size === 'xl'
          ? 'w-32 h-32 rounded-3xl'
          : size === 'lg'
          ? 'w-24 h-24 rounded-[26px]'
          : size === 'md'
          ? 'w-12 h-12 rounded-2xl'
          : size === 'header'
          ? 'w-11 h-11 rounded-2xl'
          : 'w-8 h-8 rounded-xl'
      } bg-gradient-to-b from-[#34C73B] to-[#066A2E] flex items-center justify-center shadow-sm p-1.5 select-none`}
    >
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <path d="M60 14 C82 14, 96 42, 92 70 C88 92, 32 92, 28 70 C24 42, 38 22, 60 14 Z" fill="#A3E635" />
        <ellipse cx="46" cy="54" rx="5.5" ry="7" fill="#064E3B" />
        <ellipse cx="74" cy="54" rx="5.5" ry="7" fill="#064E3B" />
        <path d="M53 60 Q60 69 67 60 Z" fill="#064E3B" />
      </svg>
    </div>
  );
}

// Muestra cualquier estado de la mascota desde public/mascota/ sin mostrar íconos rotos si falta un archivo
function MascotState({ state = 'leyendo', className = 'w-14 h-14', alt = 'Mascota NatuSana' }) {
  const [failed, setFailed] = useState(false);
  const src = MASCOT_PATHS[state] || MASCOT_PATHS.leyendo;

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed) return null;

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`${className} object-contain shrink-0 select-none`}
    />
  );
}

// Ícono WebP (pestañas y categorías) con respaldo automático al ícono/emoji
function WebpIconWithFallback({ src, alt, className = 'w-7 h-7', fallback }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) return fallback;

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`${className} object-contain select-none`}
    />
  );
}

// Pantalla de entrada (Splash) con sincronización onLoad para que la animación WebP (1.80s) siempre se vea completa
function SplashIntro({ onFinish }) {
  const [fading, setFading] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const imgRef = useRef(null);
  const playSeed = useMemo(() => Date.now(), []);

  // Si el navegador ya tenía el recurso listo en memoria
  useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setImgLoaded(true);
    }
  }, []);

  // Temporizador de seguridad por si la conexión tarda demasiado en cargar el WebP
  useEffect(() => {
    if (imgLoaded || imgFailed) return;
    const safetyTimer = setTimeout(() => {
      setImgLoaded(true);
    }, SPLASH_MAX_WAIT_MS);
    return () => clearTimeout(safetyTimer);
  }, [imgLoaded, imgFailed]);

  // El reloj de 2.15s recién arranca cuando la imagen WebP terminó de cargar (onLoad) o falló
  useEffect(() => {
    if (!imgLoaded && !imgFailed) return;
    const fadeTimer = setTimeout(() => setFading(true), Math.max(1200, SPLASH_DURATION_MS - 300));
    const doneTimer = setTimeout(() => onFinish(), SPLASH_DURATION_MS);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [imgLoaded, imgFailed, onFinish]);

  return (
    <div
      onClick={onFinish}
      className={`fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center cursor-pointer transition-opacity duration-300 ${
        fading ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {!imgFailed ? (
        <img
          ref={imgRef}
          src={`${MASCOT_PATHS.animEntrada}?v=${playSeed}`}
          alt="NatuSana"
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgFailed(true)}
          className={`w-64 h-64 object-contain transition-opacity duration-150 ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : (
        <NatuSanaLogo size="xl" />
      )}
      <div className="-mt-6 text-4xl font-black tracking-tight">
        <span className="text-[#066A2E]">Natu</span>
        <span className="text-[#49B618]">Sana</span>
      </div>
    </div>
  );
}

// Animación de celebración al completar las 100 preguntas de una categoría (2.50s)
function CategoryCelebration({ specialtyId }) {
  const playKey = useMemo(() => Date.now(), [specialtyId]);
  const [imgStep, setImgStep] = useState(0);

  useEffect(() => {
    setImgStep(0);
  }, [specialtyId]);

  const sources = [
    `/celebracion-${specialtyId}.webp?v=${playKey}`,
    `${MASCOT_PATHS.animCategoria}?v=${playKey}`,
    MASCOT_PATHS.trofeo
  ];

  if (imgStep < sources.length) {
    return (
      <div className="flex flex-col items-center justify-center my-2">
        <img
          src={sources[imgStep]}
          alt="¡Categoría completada!"
          onError={() => setImgStep(s => s + 1)}
          className="w-52 h-52 object-contain"
        />
        <span className="mt-2 text-[11px] font-extrabold uppercase tracking-wider px-3.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
          ¡Especialidad 100 % Completada!
        </span>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center justify-center my-3 py-3 px-4 rounded-2xl bg-gradient-to-b from-amber-50 to-emerald-50 border border-amber-200">
      <div className="flex items-center gap-3 text-3xl animate-bounce">
        <span>✨</span>
        <span className="text-5xl">🏆</span>
        <span>🎉</span>
      </div>
      <span className="mt-2 text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
        ¡Especialidad 100 % Completada!
      </span>
    </div>
  );
}

// ============================================================================
// 2. POOLS DE DISTRACTORES DE RESPALDO (SUB-POOLS v2.1 DE LAS 5 ESPECIALIDADES)
// ============================================================================
const DISTRACTOR_POOLS = {
  // Especialidad 1: Citratos y Minerales
  minerales_magnesio: [
    'Citrato de magnesio', 'Bisglicinato de magnesio', 'Treonato de magnesio',
    'Taurato de magnesio', 'Cloruro de magnesio', 'Malato de magnesio',
    'Óxido de magnesio'
  ],
  minerales_potasio: [
    'Citrato de potasio', 'Gluconato de potasio', 'Citrato de magnesio',
    'Cloruro de magnesio', 'Citrato de calcio'
  ],
  minerales_zinc: [
    'Citrato de zinc', 'Zinc bisglicinato (quelado)', 'Picolinato de zinc',
    'Sulfato de zinc', 'Citrato de magnesio', 'Hierro bisglicinato (quelado)'
  ],
  minerales_calcio: [
    'Citrato de calcio', 'Carbonato de calcio', 'Citrato de magnesio',
    'Citrato de potasio', 'Citrato de zinc'
  ],
  minerales_hierro: [
    'Hierro bisglicinato (quelado)', 'Sulfato ferroso', 'Zinc bisglicinato (quelado)',
    'Citrato de calcio', 'Citrato de magnesio'
  ],
  minerales_estrella: [
    'Citrato de magnesio', 'Bisglicinato de magnesio', 'Treonato de magnesio',
    'Taurato de magnesio', 'Cloruro de magnesio', 'Malato de magnesio',
    'Citrato de potasio', 'Gluconato de potasio', 'Citrato de zinc',
    'Zinc bisglicinato (quelado)', 'Picolinato de zinc', 'Citrato de calcio',
    'Hierro bisglicinato (quelado)'
  ],
  minerales: [
    'Citrato de magnesio', 'Bisglicinato de magnesio', 'Treonato de magnesio',
    'Taurato de magnesio', 'Cloruro de magnesio', 'Malato de magnesio',
    'Óxido de magnesio', 'Citrato de potasio', 'Gluconato de potasio',
    'Citrato de zinc', 'Zinc bisglicinato (quelado)', 'Picolinato de zinc',
    'Sulfato de zinc', 'Citrato de calcio', 'Carbonato de calcio',
    'Hierro bisglicinato (quelado)', 'Sulfato ferroso'
  ],

  // Especialidad 2: Adaptógenos y Hongos
  adaptogenos_hongos: [
    'Melena de León (Hericium erinaceus)', 'Reishi (Ganoderma lucidum)',
    'Cordyceps (Cordyceps militaris / sinensis)', 'Chaga (Inonotus obliquus)',
    'Cola de Pavo (Trametes versicolor)', 'Maitake (Grifola frondosa)',
    'Shiitake (Lentinula edodes)'
  ],
  adaptogenos_calma: [
    'Ashwagandha (Withania somnifera)', 'Reishi (Ganoderma lucidum)',
    'Tulsi (Albahaca sagrada)', 'Shatavari (Asparagus racemosus)',
    'Schisandra chinensis'
  ],
  adaptogenos_energia: [
    'Cordyceps (Cordyceps militaris / sinensis)', 'Rhodiola rosea',
    'Ginseng Panax (coreano)', 'Ginseng siberiano (Eleuterococo)',
    'Maca negra', 'Schisandra chinensis'
  ],
  adaptogenos_cognitivos: [
    'Melena de León (Hericium erinaceus)', 'Bacopa monnieri',
    'Gotu Kola (Centella asiática)', 'Rhodiola rosea', 'Ginkgo biloba'
  ],
  adaptogenos_macas: [
    'Maca amarilla', 'Maca roja', 'Maca negra', 'Maca gelatinizada', 'Maca cruda en polvo'
  ],
  adaptogenos: [
    'Ashwagandha (Withania somnifera)', 'Maca negra', 'Maca roja',
    'Maca amarilla', 'Melena de León (Hericium erinaceus)', 'Reishi (Ganoderma lucidum)',
    'Cordyceps (Cordyceps militaris / sinensis)', 'Chaga (Inonotus obliquus)', 'Ginseng Panax (coreano)',
    'Ginseng siberiano (Eleuterococo)', 'Rhodiola rosea', 'Schisandra chinensis',
    'Tulsi (Albahaca sagrada)', 'Astrágalo (Astragalus membranaceus)', 'Cola de Pavo (Trametes versicolor)',
    'Maitake (Grifola frondosa)', 'Shiitake (Lentinula edodes)', 'Bacopa monnieri',
    'Gotu Kola (Centella asiática)', 'Shatavari (Asparagus racemosus)', 'Maca gelatinizada',
    'Ginkgo biloba'
  ],

  // Especialidad 3: Superalimentos Nativos
  super_antioxidantes: [
    'Camu Camu en polvo', 'Aguaymanto deshidratado', 'Maíz morado (extracto rico en antocianinas)',
    'Cacao criollo puro', 'Harina de lúcuma', 'Harina de algarrobo'
  ],
  super_grasas_semillas: [
    'Aceite de Sacha Inchi', 'Chía negra', 'Semillas de cáñamo', 'Cacao criollo puro', 'Polen apícola multifloral'
  ],
  super_verdes_algas: [
    'Espirulina', 'Chlorella en polvo', 'Moringa oleifera en polvo', 'Hierba de trigo (Wheatgrass)', 'Matcha en polvo'
  ],
  super_andinos_granos: [
    'Quinua gelatinizada', 'Cañihua en polvo', 'Kiwicha (amaranto)', 'Harina de lúcuma', 'Harina de algarrobo', 'Polvo de yacón (rico en FOS)'
  ],
  super_tradicionales: [
    'Tocosh deshidratado / liofilizado', 'Muña pulverizada', 'Uña de gato (Uncaria tomentosa)',
    'Sangre de Grado (Croton lechleri)', 'Graviola / Guanábana', 'Chuchuhuasi', 'Polen apícola multifloral'
  ],
  superalimentos: [
    'Camu Camu en polvo', 'Tocosh deshidratado / liofilizado', 'Cacao criollo puro',
    'Harina de algarrobo', 'Aceite de Sacha Inchi', 'Espirulina',
    'Chlorella en polvo', 'Harina de lúcuma', 'Aguaymanto deshidratado',
    'Moringa oleifera en polvo', 'Graviola / Guanábana', 'Uña de gato (Uncaria tomentosa)',
    'Chía negra', 'Quinua gelatinizada', 'Cañihua en polvo',
    'Maíz morado (extracto rico en antocianinas)', 'Polvo de yacón (rico en FOS)', 'Polen apícola multifloral',
    'Chuchuhuasi', 'Sangre de Grado (Croton lechleri)', 'Kiwicha (amaranto)', 'Muña pulverizada'
  ],

  // Especialidad 4: Salud Digestiva y Microbiota
  dig_probioticos: [
    'Probióticos multicepa (Lactobacillus y Bifidobacterium)', 'Saccharomyces boulardii',
    'Lactobacillus rhamnosus GG', 'Lactobacillus acidophilus',
    'Bifidobacterium lactis', 'Bacillus coagulans (esporulado)'
  ],
  dig_prebioticos_fibras: [
    'Inulina (prebiótico soluble)', 'Fructooligosacáridos (FOS)',
    'Cáscara de psyllium (Psyllium husk)', 'Fibra soluble de manzana',
    'Semillas de lino molidas', 'Goma guar parcialmente hidrolizada'
  ],
  dig_mucosa_estomago: [
    'Aloe vera en gel o extracto', 'L-Glutamina pura',
    'Extracto de regaliz desglicirrizinado (DGL)', 'Butirato de sodio microencapsulado',
    'Zinc carnosina', 'Extracto de manzanilla'
  ],
  dig_enzimas_alivio: [
    'Enzimas digestivas (complejo enzimático)', 'Carbón vegetal activado',
    'Extracto de jengibre', 'Aceite esencial de menta piperita',
    'Semillas de hinojo', 'Vinagre de sidra de manzana'
  ],
  digestivo: [
    'Probióticos multicepa (Lactobacillus y Bifidobacterium)', 'Saccharomyces boulardii',
    'Lactobacillus rhamnosus GG', 'Bacillus coagulans (esporulado)',
    'Inulina (prebiótico soluble)', 'Fructooligosacáridos (FOS)',
    'Cáscara de psyllium (Psyllium husk)', 'Fibra soluble de manzana',
    'Semillas de lino molidas', 'Goma guar parcialmente hidrolizada',
    'Aloe vera en gel o extracto', 'L-Glutamina pura',
    'Extracto de regaliz desglicirrizinado (DGL)', 'Butirato de sodio microencapsulado',
    'Zinc carnosina', 'Extracto de manzanilla',
    'Enzimas digestivas (complejo enzimático)', 'Carbón vegetal activado',
    'Extracto de jengibre', 'Aceite esencial de menta piperita',
    'Semillas de hinojo', 'Vinagre de sidra de manzana'
  ],

  // Especialidad 5: Movilidad y Salud Articular
  art_colagenos: [
    'Colágeno hidrolizado (péptidos bioactivos)', 'Colágeno no desnaturalizado Tipo II (UC-II)',
    'Colágeno marino hidrolizado', 'Membrana de cáscara de huevo (NEM)',
    'Caldo de huesos deshidratado', 'Ácido hialurónico oral'
  ],
  art_estructurales: [
    'Sulfato de glucosamina', 'Sulfato de condroitina',
    'Metilsulfonilmetano (MSM)', 'Ácido hialurónico oral',
    'Membrana de cáscara de huevo (NEM)', 'Silicio orgánico'
  ],
  art_botanicos: [
    'Cúrcuma estandarizada (curcuminoides)', 'Extracto de pimienta negra (Piperina)',
    'Extracto de Boswellia serrata', 'Harpagofito (Garra del diablo)',
    'Uña de gato (Uncaria tomentosa)', 'Extracto de jengibre estandarizado'
  ],
  art_cofactores: [
    'Vitamina C', 'Vitamina D3', 'Vitamina K2 (MK-7)',
    'Citrato de magnesio', 'Omega 3 (EPA y DHA)', 'Silicio orgánico'
  ],
  articular: [
    'Colágeno hidrolizado (péptidos bioactivos)', 'Colágeno no desnaturalizado Tipo II (UC-II)',
    'Colágeno marino hidrolizado', 'Sulfato de glucosamina', 'Sulfato de condroitina',
    'Metilsulfonilmetano (MSM)', 'Cúrcuma estandarizada (curcuminoides)',
    'Extracto de pimienta negra (Piperina)', 'Ácido hialurónico oral',
    'Extracto de Boswellia serrata', 'Uña de gato (Uncaria tomentosa)',
    'Harpagofito (Garra del diablo)', 'Silicio orgánico', 'Vitamina C',
    'Vitamina D3', 'Vitamina K2 (MK-7)', 'Citrato de magnesio',
    'Omega 3 (EPA y DHA)', 'Extracto de jengibre estandarizado',
    'Membrana de cáscara de huevo (NEM)', 'Caldo de huesos deshidratado',
    'Aceite de krill (rico en Omega 3 y astaxantina)'
  ]
};

// ============================================================================
// 3. LAS 5 ESPECIALIDADES ABIERTAS + CATÁLOGO DE RETOS EXTRA
// (Conectadas a los 9 íconos .webp en public/iconos/)
// ============================================================================
const SPECIALTIES = [
  {
    id: 'citratos',
    title: 'Especialista en Citratos y Minerales Quelados',
    certificateTitle: 'Asesor Certificado en Terapia de Minerales y Citratos',
    icon: '⚡',
    iconWebp: '/iconos/cat-citratos.webp',
    subtitle: 'Magnesios, potasio, zinc, calcio, hierro y lectura de etiquetas'
  },
  {
    id: 'adaptogenos',
    title: 'Especialista en Adaptógenos y Hongos Funcionales',
    certificateTitle: 'Especialista en Adaptógenos y Rendimiento Cognitivo',
    icon: '🍄',
    iconWebp: '/iconos/cat-adaptogenos.webp',
    subtitle: 'Melena de León, Ashwagandha, Cordyceps, Reishi y Macas'
  },
  {
    id: 'superalimentos',
    title: 'Especialista en Superalimentos Nativos y Ancestrales',
    certificateTitle: 'Embajador de Superalimentos y Nutrición Ancestral',
    icon: '🌿',
    iconWebp: '/iconos/cat-superalimentos.webp',
    subtitle: 'Camu Camu, Tocosh, Sacha Inchi Omega 3, Espirulina y Cacao'
  },
  {
    id: 'digestivo',
    title: 'Especialista en Salud Digestiva y Microbiota',
    certificateTitle: 'Experto en Cuidado Digestivo e Inmunológico',
    icon: '🌱',
    iconWebp: '/iconos/cat-digestivo.webp',
    subtitle: 'Probióticos, prebióticos, fibra psyllium, aloe vera y enzimas'
  },
  {
    id: 'articular',
    title: 'Especialista en Movilidad y Salud Articular',
    certificateTitle: 'Especialista en Salud Osteoarticular',
    icon: '🦴',
    iconWebp: '/iconos/cat-articular.webp',
    subtitle: 'Colágeno hidrolizado vs. Tipo II (UC-II), cúrcuma, boswellia y cofactores'
  }
];

const BONUS_ACTIVITIES = [
  {
    id: 'empareja',
    title: 'Empareja: Síntoma con Solución',
    icon: '🔗',
    xpBonus: '+40 XP',
    description: 'Conecta en dos columnas 5 consultas frecuentes con su suplemento natural específico contra el reloj.',
    badge: 'Próximamente'
  },
  {
    id: 'crucigrama',
    title: 'Crucigrama Botánico',
    icon: '🧩',
    xpBonus: '+60 XP',
    description: 'Completa las casillas cruzadas de principios activos, plantas adaptógenas, vitaminas y minerales quelados.',
    badge: 'Próximamente'
  },
  {
    id: 'palabra_oculta',
    title: 'Palabra Oculta (Estilo Wordle)',
    icon: '🔤',
    xpBonus: '+35 XP',
    description: 'Adivina el superalimento o principio activo del día letra por letra a partir de una pista práctica.',
    badge: 'Próximamente'
  },
  {
    id: 'rafaga_60s',
    title: 'Ráfaga Relámpago 60s (Mito o Verdad)',
    icon: '⚡',
    xpBonus: '+50 XP',
    description: '1 minuto en cuenta regresiva para derribar la mayor cantidad de mitos de suplementación sin perder vidas.',
    badge: 'Próximamente'
  },
  {
    id: 'alquimista',
    title: 'Arma la Sinergia (El Alquimista)',
    icon: '🧪',
    xpBonus: '+45 XP',
    description: 'Selecciona el cofactor exacto que multiplica la absorción (ej. Cúrcuma + Piperina, Hierro + Camu Camu).',
    badge: 'Próximamente'
  },
  {
    id: 'reloj_biologico',
    title: 'Ordena el Reloj Biológico (Timing)',
    icon: '⏰',
    xpBonus: '+40 XP',
    description: 'Ubica cada suplemento en su horario ideal de absorción: Mañana en ayunas, Almuerzo o Noche antes de dormir.',
    badge: 'Próximamente'
  }
];

const FALLBACK_QUESTIONS = [
  {
    id: 'CIT-001',
    specialty_id: 'citratos',
    module_num: 1,
    dynamic_type: 'D3',
    statement: 'Si buscas un magnesio que sirva como apoyo ocasional y por pocos días cuando sientes la digestión un poco lenta, ¿cuál es la presentación más conocida para ese uso?',
    correct_answer: 'Citrato de magnesio',
    distractor_pool_category: 'minerales_magnesio',
    custom_distractors: '',
    feedback_correct: '¡Exacto! El citrato de magnesio atrae un poco de agua hacia el intestino y ayuda a ablandar las heces, por eso suele usarse como apoyo ocasional para ir al baño.',
    feedback_error: 'Para un apoyo ocasional del tránsito intestinal, la opción habitual es el Citrato de magnesio. Otras formas, como el bisglicinato, suelen ser más suaves y no buscan ese efecto.',
    commercial_tip: 'Respeta siempre la porción que indica la etiqueta del frasco y tómalo con un buen vaso de agua. Si el estreñimiento es frecuente, lo correcto es consultar al médico.'
  },
  {
    id: 'ADP-001',
    specialty_id: 'adaptogenos',
    module_num: 1,
    dynamic_type: 'D3',
    statement: 'Una persona busca un apoyo natural porque siente cansancio mental y dificultad para concentrarse durante su jornada. ¿Qué hongo funcional es el más conocido con foco cognitivo?',
    correct_answer: 'Melena de León (Hericium erinaceus)',
    distractor_pool_category: 'adaptogenos_hongos',
    custom_distractors: '',
    feedback_correct: '¡Exacto! La Melena de León es el hongo funcional más reconocido dentro de rutinas de concentración y memoria.',
    feedback_error: 'Para foco mental el hongo específico más conocido es la Melena de León. Reishi suele elegirse para descanso y Cordyceps para energía física.',
    commercial_tip: 'Muchas personas prefieren tomarlo por la mañana junto con el desayuno o el café.'
  },
  {
    id: 'SUP-001',
    specialty_id: 'superalimentos',
    module_num: 1,
    dynamic_type: 'D6',
    statement: 'Si consumes espirulina o una fuente de hierro vegetal y quieres ayudar a que tu cuerpo lo absorba mejor, ¿con qué superalimento amazónico rico en vitamina C suele acompañarse?',
    correct_answer: 'Camu Camu en polvo',
    distractor_pool_category: 'super_antioxidantes',
    custom_distractors: '',
    feedback_correct: '¡Brillante! El altísimo aporte natural de vitamina C del Camu Camu ayuda a que el intestino aproveche mucho mejor el hierro vegetal.',
    feedback_error: 'El hierro vegetal se absorbe mejor cuando se acompaña de vitamina C natural, como la del Camu Camu.',
    commercial_tip: 'Acompaña las fuentes de hierro vegetal con vitamina C natural y evita mezclarlas con café, té o leche.'
  },
  {
    id: 'DIG-001',
    specialty_id: 'digestivo',
    module_num: 1,
    dynamic_type: 'D3',
    statement: 'Una persona busca una fibra suave que forme un gel al mezclarse con agua para apoyar la regularidad intestinal sin irritar el colon. ¿Qué opción se ajusta mejor?',
    correct_answer: 'Cáscara de psyllium (Psyllium husk)',
    distractor_pool_category: 'dig_prebioticos_fibras',
    custom_distractors: '',
    feedback_correct: '¡Muy bien! La cáscara de psyllium es rica en mucílagos solubles que absorben agua y forman un gel suave que facilita el tránsito intestinal.',
    feedback_error: 'Para lograr un efecto de gel hidratante y suave sobre el tránsito, la cáscara de psyllium es la fibra de referencia.',
    commercial_tip: 'Siempre consume el psyllium acompañado de abundante agua y mantén buena hidratación durante el resto del día.'
  },
  {
    id: 'ART-001',
    specialty_id: 'articular',
    module_num: 1,
    dynamic_type: 'D3',
    statement: 'Una persona busca un suplemento en polvo de uso diario para aportar péptidos estructurales orientados a articulaciones, tendones y elasticidad de tejidos. ¿Cuál es el más representativo?',
    correct_answer: 'Colágeno hidrolizado (péptidos bioactivos)',
    distractor_pool_category: 'art_colagenos',
    custom_distractors: '',
    feedback_correct: '¡Correcto! El colágeno hidrolizado aporta péptidos de bajo peso molecular fáciles de digerir que sirven como bloques estructurales para tejidos conectivos.',
    feedback_error: 'Para un aporte diario de aminoácidos y péptidos estructurales en polvo, el colágeno hidrolizado es el suplemento de referencia.',
    commercial_tip: 'Busca un colágeno hidrolizado sin azúcares añadidos y acompáñalo siempre con una fuente de Vitamina C.'
  }
];

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function App() {
  const initialTestMode = useMemo(() => getUrlTestParam(), []);

  // Splash de entrada (se muestra 1 vez por sesión, o siempre si se usa ?test=splash; omitido en ?test=celebracion)
  const [showSplash, setShowSplash] = useState(() => {
    if (initialTestMode === 'splash') return true;
    if (initialTestMode === 'celebracion') return false;
    try {
      return !sessionStorage.getItem(SPLASH_SESSION_KEY);
    } catch {
      return true;
    }
  });

  const handleFinishSplash = () => {
    try {
      sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {}
    setShowSplash(false);
  };

  // 'P1' = Onboarding, 'P2' = Home (4 Pestañas), 'P3' = Pregunta, 'P5' = Fin de Lección, 'PROFILE' = Editar perfil
  const [screen, setScreen] = useState(initialTestMode === 'celebracion' ? 'P5' : 'P1');
  // Subvistas de P1: 'welcome' | 'register' | 'login' | 'forgot'
  const [authView, setAuthView] = useState('welcome');
  // 4 Pestañas sin números: 'ruta' | 'diplomas' | 'retos' | 'ranking'
  const [activeTab, setActiveTab] = useState('ruta');

  // Estado de sesión del usuario
  const [userId, setUserId] = useState(null);
  const [isGuest, setIsGuest] = useState(true);
  const [userName, setUserName] = useState('Visitante');
  const [userEmail, setUserEmail] = useState('');
  const [userRole, setUserRole] = useState('consumidor');
  const [storeName, setStoreName] = useState('');
  const [xp, setXp] = useState(initialTestMode === 'celebracion' ? 1500 : 0);
  const [streak, setStreak] = useState(1);
  // Corazones por lección (2 corazones por lección, visibles únicamente durante la partida)
  const [lives, setLives] = useState(MAX_LIVES_PER_LESSON);

  // Progreso de las 10 lecciones por especialidad (0 a 10)
  const [lessonProgress, setLessonProgress] = useState({
    citratos: initialTestMode === 'celebracion' ? LESSONS_PER_SPECIALTY : 0,
    adaptogenos: 0,
    superalimentos: 0,
    digestivo: 0,
    articular: 0
  });

  // Campos de Registro / Login
  const [formAlias, setFormAlias] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState('consumidor');
  const [formStoreName, setFormStoreName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Estado de Recuperación de Contraseña (Código de 6 dígitos vía EmailJS)
  const [resetStep, setResetStep] = useState(1);
  const [resetEmail, setResetEmail] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [inputCode, setInputCode] = useState('');
  const [newResetPass, setNewResetPass] = useState('');

  // Estado de Editar Perfil
  const [editAlias, setEditAlias] = useState('');
  const [editRole, setEditRole] = useState('consumidor');
  const [editStoreName, setEditStoreName] = useState('');
  const [editNewPassword, setEditNewPassword] = useState('');

  // Datos en la nube (Supabase)
  const [dbStatus, setDbStatus] = useState('connecting');
  const [dbQuestions, setDbQuestions] = useState(FALLBACK_QUESTIONS);
  const [dbPools, setDbPools] = useState(DISTRACTOR_POOLS);
  const [leaderboard, setLeaderboard] = useState([]);
  const [syncMessage, setSyncMessage] = useState('');

  // Estado de partida activa (10 preguntas por lección, 2 corazones, 3 estrellas)
  const [currentSpecId, setCurrentSpecId] = useState('citratos');
  const [currentLessonNum, setCurrentLessonNum] = useState(
    initialTestMode === 'celebracion' ? LESSONS_PER_SPECIALTY : 1
  );
  const [lessonQuestions, setLessonQuestions] = useState(
    initialTestMode === 'celebracion' ? Array(QUESTIONS_PER_LESSON).fill(FALLBACK_QUESTIONS[0]) : []
  );
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [optionsOnScreen, setOptionsOnScreen] = useState([]);
  const [feedbackState, setFeedbackState] = useState(null);
  const [correctCountInLesson, setCorrectCountInLesson] = useState(
    initialTestMode === 'celebracion' ? QUESTIONS_PER_LESSON : 0
  );
  const [lessonResultType, setLessonResultType] = useState('approved');
  const [lastEarnedXp, setLastEarnedXp] = useState(
    initialTestMode === 'celebracion' ? 150 : 0
  );
  const [lastWasPerfect, setLastWasPerfect] = useState(initialTestMode === 'celebracion');
  const [lastWasReview, setLastWasReview] = useState(false);

  // Estrellas ganadas en tiempo real en la lección actual (1 estrella cada 3 aciertos)
  const currentStarsEarned = Math.min(3, Math.floor(correctCountInLesson / 3));

  // Cantidad de especialidades completadas al 100% (10/10 lecciones) para el Diploma Máster
  const completedSpecialtiesCount = useMemo(() => {
    return SPECIALTIES.filter(s => (lessonProgress[s.id] || 0) >= LESSONS_PER_SPECIALTY).length;
  }, [lessonProgress]);

  const isMasterUnlocked = completedSpecialtiesCount >= 5;

  // 1. Cargar sesión persistente al abrir la app (respetando ?test=celebracion si está activo)
  useEffect(() => {
    if (initialTestMode !== 'celebracion') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.active) {
            setUserId(parsed.id || null);
            setIsGuest(Boolean(parsed.isGuest));
            setUserName(parsed.alias || 'Visitante');
            setUserEmail(parsed.email || '');
            setUserRole(parsed.role || 'consumidor');
            setStoreName(parsed.store_code || '');
            setXp(typeof parsed.xp_total === 'number' ? parsed.xp_total : 0);
            setStreak(parsed.streak_days || 1);
            setLives(MAX_LIVES_PER_LESSON);
            if (parsed.lessonProgress) {
              setLessonProgress(prev => ({ ...prev, ...parsed.lessonProgress }));
            }
            setScreen('P2');
            if (parsed.id) {
              fetchUserProgressFromCloud(parsed.id);
            }
          }
        }
      } catch (e) {
        console.error('Error leyendo sesión local:', e);
      }
    }
    fetchCloudData();
  }, [initialTestMode]);

  const saveLocalSession = (sessionData) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ active: true, ...sessionData }));
    } catch (e) {
      console.error('No se pudo guardar sesión local', e);
    }
  };

  const fetchUserProgressFromCloud = async (uid) => {
    try {
      const prog = await supabaseRequest(`user_progress?user_id=eq.${uid}&select=*`);
      if (prog && prog.length > 0) {
        const updated = {
          citratos: 0,
          adaptogenos: 0,
          superalimentos: 0,
          digestivo: 0,
          articular: 0
        };
        prog.forEach(p => {
          const mods = Number(p.completed_modules) || 0;
          updated[p.specialty_id] = Math.min(LESSONS_PER_SPECIALTY, mods);
        });
        setLessonProgress(updated);
      }
    } catch (e) {
      console.error('Error cargando progreso:', e);
    }
  };

  const fetchCloudData = async () => {
    try {
      setDbStatus('connecting');
      const [qData, pData, uData] = await Promise.all([
        supabaseRequest('questions?select=*&order=id.asc&limit=1000'),
        supabaseRequest('distractor_pools?select=*&limit=1000'),
        supabaseRequest('users?select=*&order=xp_total.desc&limit=25')
      ]);

      if (qData && qData.length > 0) setDbQuestions(qData);
      if (pData && pData.length > 0) {
        const grouped = {};
        pData.forEach(item => {
          if (!grouped[item.category_id]) grouped[item.category_id] = [];
          grouped[item.category_id].push(item.item_name);
        });
        setDbPools(prev => ({ ...prev, ...grouped }));
      }
      if (uData) setLeaderboard(uData);
      setDbStatus('online');
    } catch (err) {
      setDbStatus('offline');
    }
  };

  // Modo Visitante
  const handleExploreAsGuest = () => {
    setIsGuest(true);
    setUserId(null);
    setUserName('Visitante');
    setUserRole('consumidor');
    setStoreName('');
    setLives(MAX_LIVES_PER_LESSON);
    setScreen('P2');
    setActiveTab('ruta');
  };

  // Registro de Cuenta
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    const cleanAlias = formAlias.trim();
    const cleanEmail = formEmail.trim().toLowerCase();
    const cleanPass = formPassword.trim();
    const cleanStore = formRole === 'tendero' ? (formStoreName.trim() || 'Tienda Natural') : '';

    if (!cleanAlias || !cleanEmail || !cleanPass) {
      setAuthError('Por favor completa tu alias, correo y contraseña.');
      return;
    }
    if (formRole === 'tendero' && !formStoreName.trim()) {
      setAuthError('Por favor escribe el nombre de tu tienda.');
      return;
    }
    if (cleanPass.length < 4) {
      setAuthError('La contraseña debe tener al menos 4 caracteres.');
      return;
    }

    setAuthLoading(true);
    try {
      const existingEmail = await supabaseRequest(`users?email=eq.${encodeURIComponent(cleanEmail)}&select=*`);
      if (existingEmail && existingEmail.length > 0) {
        setAuthError('Este correo ya está registrado. Usa "¿Ya tienes cuenta? Inicia sesión".');
        setAuthLoading(false);
        return;
      }

      const initialXp = xp > 0 ? xp : 50;

      const inserted = await supabaseRequest('users', {
        method: 'POST',
        headers: { 'Prefer': 'return=representation' },
        body: JSON.stringify({
          alias: cleanAlias,
          email: cleanEmail,
          password: cleanPass,
          role: formRole,
          store_code: cleanStore || 'CONSUMIDOR',
          xp_total: initialXp,
          streak_days: 1,
          lives: MAX_LIVES_PER_LESSON
        })
      });

      const createdUser = inserted && inserted[0] ? inserted[0] : {
        id: null,
        alias: cleanAlias,
        email: cleanEmail,
        role: formRole,
        store_code: cleanStore || 'CONSUMIDOR',
        xp_total: initialXp,
        streak_days: 1,
        lives: MAX_LIVES_PER_LESSON
      };

      setUserId(createdUser.id);
      setIsGuest(false);
      setUserName(createdUser.alias);
      setUserEmail(createdUser.email);
      setUserRole(createdUser.role);
      setStoreName(createdUser.store_code === 'CONSUMIDOR' ? '' : createdUser.store_code);
      setXp(createdUser.xp_total);
      setStreak(createdUser.streak_days || 1);
      setLives(MAX_LIVES_PER_LESSON);

      saveLocalSession({
        id: createdUser.id,
        isGuest: false,
        alias: createdUser.alias,
        email: createdUser.email,
        role: createdUser.role,
        store_code: createdUser.store_code === 'CONSUMIDOR' ? '' : createdUser.store_code,
        xp_total: createdUser.xp_total,
        streak_days: createdUser.streak_days || 1,
        lives: MAX_LIVES_PER_LESSON,
        lessonProgress
      });

      await fetchCloudData();
      setScreen('P2');
      setActiveTab('ruta');
    } catch (err) {
      setAuthError(`No se pudo crear la cuenta: ${err.message}`);
    } finally {
      setAuthLoading(false);
    }
  };

  // Inicio de Sesión
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    const cleanEmail = formEmail.trim().toLowerCase();
    const cleanPass = formPassword.trim();

    if (!cleanEmail || !cleanPass) {
      setAuthError('Ingresa tu correo electrónico y tu contraseña.');
      return;
    }

    setAuthLoading(true);
    try {
      const found = await supabaseRequest(
        `users?email=eq.${encodeURIComponent(cleanEmail)}&select=*`
      );

      if (!found || found.length === 0) {
        setAuthError('No encontramos una cuenta con ese correo electrónico.');
        setAuthLoading(false);
        return;
      }

      const userRecord = found[0];
      if (userRecord.password && userRecord.password !== cleanPass) {
        setAuthError('Contraseña incorrecta. Verifica o toca "¿Olvidaste tu contraseña?".');
        setAuthLoading(false);
        return;
      }

      const cleanStore = (userRecord.store_code === 'FREE' || userRecord.store_code === 'CONSUMIDOR')
        ? ''
        : (userRecord.store_code || '');

      setUserId(userRecord.id);
      setIsGuest(false);
      setUserName(userRecord.alias);
      setUserEmail(userRecord.email);
      setUserRole(userRecord.role || 'consumidor');
      setStoreName(cleanStore);
      setXp(userRecord.xp_total || 0);
      setStreak(userRecord.streak_days || 1);
      setLives(MAX_LIVES_PER_LESSON);

      const updatedProgress = {
        citratos: 0,
        adaptogenos: 0,
        superalimentos: 0,
        digestivo: 0,
        articular: 0
      };

      if (userRecord.id) {
        const prog = await supabaseRequest(`user_progress?user_id=eq.${userRecord.id}&select=*`);
        if (prog && prog.length > 0) {
          prog.forEach(p => {
            updatedProgress[p.specialty_id] = Math.min(LESSONS_PER_SPECIALTY, Number(p.completed_modules) || 0);
          });
          setLessonProgress(updatedProgress);
        }
      }

      saveLocalSession({
        id: userRecord.id,
        isGuest: false,
        alias: userRecord.alias,
        email: userRecord.email,
        role: userRecord.role || 'consumidor',
        store_code: cleanStore,
        xp_total: userRecord.xp_total || 0,
        streak_days: userRecord.streak_days || 1,
        lives: MAX_LIVES_PER_LESSON,
        lessonProgress: updatedProgress
      });

      setScreen('P2');
      setActiveTab('ruta');
    } catch (err) {
      setAuthError(`Error al iniciar sesión: ${err.message}`);
    } finally {
      setAuthLoading(false);
    }
  };

  // ==========================================================================
  // RECUPERACIÓN DE CONTRASEÑA CON CÓDIGO DE 6 DÍGITOS AL CORREO (EMAILJS VIVO)
  // ==========================================================================
  const handleSendRecoveryCode = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    const cleanEmail = resetEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setAuthError('Ingresa el correo electrónico de tu cuenta.');
      return;
    }

    setAuthLoading(true);
    try {
      const found = await supabaseRequest(`users?email=eq.${encodeURIComponent(cleanEmail)}&select=*`);
      if (!found || found.length === 0) {
        setAuthError('No existe ninguna cuenta registrada con ese correo electrónico.');
        setAuthLoading(false);
        return;
      }

      const targetUser = found[0];
      const code6 = String(Math.floor(100000 + Math.random() * 900000));
      setGeneratedCode(code6);

      const emailRes = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: EMAILJS_CONFIG.serviceId,
          template_id: EMAILJS_CONFIG.templateId,
          user_id: EMAILJS_CONFIG.publicKey,
          template_params: {
            email: cleanEmail,
            to_email: cleanEmail,
            to_name: targetUser.alias || 'Estudiante NatuSana',
            passcode: code6,
            recovery_code: code6,
            time: '15 minutos'
          }
        })
      });

      if (!emailRes.ok) {
        const errTxt = await emailRes.text();
        throw new Error(errTxt || 'No se pudo enviar el correo desde EmailJS.');
      }

      setAuthSuccess(`✅ Enviamos un código de 6 dígitos a ${cleanEmail}. Revisa tu bandeja principal o Spam.`);
      setResetStep(2);
    } catch (err) {
      setAuthError(`Error al enviar el correo: ${err.message}`);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleConfirmRecoveryPassword = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    if (inputCode.trim() !== generatedCode) {
      setAuthError('El código de 6 dígitos es incorrecto. Verifica el correo enviado por NatuSana.');
      return;
    }
    if (newResetPass.trim().length < 4) {
      setAuthError('La nueva contraseña debe tener al menos 4 caracteres.');
      return;
    }

    setAuthLoading(true);
    try {
      const cleanEmail = resetEmail.trim().toLowerCase();
      await supabaseRequest(`users?email=eq.${encodeURIComponent(cleanEmail)}`, {
        method: 'PATCH',
        body: JSON.stringify({ password: newResetPass.trim() })
      });

      setFormEmail(cleanEmail);
      setFormPassword(newResetPass.trim());
      setResetStep(1);
      setInputCode('');
      setNewResetPass('');
      setAuthView('login');
      setAuthSuccess('✅ ¡Contraseña actualizada con éxito! Ya puedes entrar a tu cuenta.');
    } catch (err) {
      setAuthError(`No se pudo actualizar la contraseña: ${err.message}`);
    } finally {
      setAuthLoading(false);
    }
  };

  // Editar Perfil
  const openProfileEditor = () => {
    setEditAlias(userName);
    setEditRole(userRole || 'consumidor');
    setEditStoreName(storeName || '');
    setEditNewPassword('');
    setAuthError('');
    setAuthSuccess('');
    setScreen('PROFILE');
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setAuthError('');
    const cleanAlias = editAlias.trim();
    const cleanStore = editRole === 'tendero' ? (editStoreName.trim() || 'Tienda Natural') : '';

    if (!cleanAlias) {
      setAuthError('El alias o nombre no puede quedar vacío.');
      return;
    }
    if (editRole === 'tendero' && !editStoreName.trim()) {
      setAuthError('Por favor ingresa el nombre de tu tienda.');
      return;
    }

    setAuthLoading(true);
    try {
      const patchPayload = {
        alias: cleanAlias,
        role: editRole,
        store_code: editRole === 'tendero' ? cleanStore : 'CONSUMIDOR'
      };
      if (editNewPassword.trim().length >= 4) {
        patchPayload.password = editNewPassword.trim();
      }

      if (userId) {
        await supabaseRequest(`users?id=eq.${userId}`, {
          method: 'PATCH',
          body: JSON.stringify(patchPayload)
        });
      }

      setUserName(cleanAlias);
      setUserRole(editRole);
      setStoreName(cleanStore);

      saveLocalSession({
        id: userId,
        isGuest,
        alias: cleanAlias,
        email: userEmail,
        role: editRole,
        store_code: cleanStore,
        xp_total: xp,
        streak_days: streak,
        lives: MAX_LIVES_PER_LESSON,
        lessonProgress
      });

      await fetchCloudData();
      setScreen('P2');
      setSyncMessage('✅ Perfil actualizado correctamente.');
      setTimeout(() => setSyncMessage(''), 3000);
    } catch (err) {
      setAuthError(`Error al guardar cambios: ${err.message}`);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
    setUserId(null);
    setIsGuest(true);
    setUserName('Visitante');
    setUserEmail('');
    setStoreName('');
    setFormEmail('');
    setFormPassword('');
    setAuthError('');
    setAuthSuccess('');
    setAuthView('welcome');
    setScreen('P1');
  };

  // Sincronización automática en segundo plano con Supabase
  const syncUserToSupabase = async (newXp = xp, specIdUpdated = null, newLessonCount = null) => {
    const updatedMap = specIdUpdated
      ? { ...lessonProgress, [specIdUpdated]: newLessonCount }
      : lessonProgress;

    if (isGuest) {
      saveLocalSession({
        id: null,
        isGuest: true,
        alias: 'Visitante',
        email: '',
        role: 'consumidor',
        store_code: '',
        xp_total: newXp,
        streak_days: streak,
        lives: MAX_LIVES_PER_LESSON,
        lessonProgress: updatedMap
      });
      return;
    }

    try {
      if (userId) {
        await supabaseRequest(`users?id=eq.${userId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            xp_total: newXp,
            streak_days: streak,
            lives: MAX_LIVES_PER_LESSON
          })
        });

        if (specIdUpdated && typeof newLessonCount === 'number') {
          const isCert = newLessonCount >= LESSONS_PER_SPECIALTY;
          const existingProg = await supabaseRequest(
            `user_progress?user_id=eq.${userId}&specialty_id=eq.${specIdUpdated}&select=*`
          );

          if (!existingProg || existingProg.length === 0) {
            await supabaseRequest('user_progress', {
              method: 'POST',
              body: JSON.stringify({
                user_id: userId,
                specialty_id: specIdUpdated,
                completed_modules: newLessonCount,
                certified: isCert,
                certification_date: isCert ? new Date().toISOString() : null
              })
            });
          } else {
            const progId = existingProg[0].id;
            await supabaseRequest(`user_progress?id=eq.${progId}`, {
              method: 'PATCH',
              body: JSON.stringify({
                completed_modules: newLessonCount,
                certified: isCert,
                certification_date: isCert ? new Date().toISOString() : existingProg[0].certification_date
              })
            });
          }
        }
      }

      saveLocalSession({
        id: userId,
        isGuest: false,
        alias: userName,
        email: userEmail,
        role: userRole,
        store_code: storeName,
        xp_total: newXp,
        streak_days: streak,
        lives: MAX_LIVES_PER_LESSON,
        lessonProgress: updatedMap
      });

      const updatedUsers = await supabaseRequest('users?select=*&order=xp_total.desc&limit=25');
      if (updatedUsers) setLeaderboard(updatedUsers);
    } catch (e) {
      setSyncMessage('⚠️ Sin conexión temporal: tu avance quedó guardado en este dispositivo.');
      setTimeout(() => setSyncMessage(''), 4000);
    }
  };

  // ==========================================================================
  // MOTOR DE PARTIDA: 10 PREGUNTAS + 2 CORAZONES + 3 ESTRELLAS (9/10 ACIERTOS)
  // ==========================================================================
  const startSpecialtyLesson = (specId) => {
    const doneLessons = lessonProgress[specId] || 0;
    const nextLesson = doneLessons < LESSONS_PER_SPECIALTY ? doneLessons + 1 : LESSONS_PER_SPECIALTY;

    const poolForSpec = dbQuestions.filter(q => q.specialty_id === specId);
    const baseList = poolForSpec.length > 0 ? poolForSpec : FALLBACK_QUESTIONS.filter(q => q.specialty_id === specId);

    const moduleSpecific = baseList
      .filter(q => Number(q.module_num) === nextLesson)
      .sort((a, b) => String(a.id || '').localeCompare(String(b.id || '')));

    const tenQuestionsBlock = [];

    if (moduleSpecific.length >= QUESTIONS_PER_LESSON) {
      moduleSpecific.slice(0, QUESTIONS_PER_LESSON).forEach((item, idx) => {
        tenQuestionsBlock.push({ ...item, instanceKey: `${item.id}-${idx}-${Math.random()}` });
      });
    } else {
      moduleSpecific.forEach((item, idx) => {
        tenQuestionsBlock.push({ ...item, instanceKey: `${item.id}-${idx}-${Math.random()}` });
      });
      const usedIds = new Set(moduleSpecific.map(q => q.id));
      const remainingPool = baseList.filter(q => !usedIds.has(q.id));
      const fillerSource = remainingPool.length > 0 ? remainingPool : baseList;

      let safetyCounter = 0;
      while (tenQuestionsBlock.length < QUESTIONS_PER_LESSON && safetyCounter < 50) {
        const shuffledBatch = shuffleArray(fillerSource);
        for (const item of shuffledBatch) {
          if (tenQuestionsBlock.length < QUESTIONS_PER_LESSON) {
            tenQuestionsBlock.push({ ...item, instanceKey: `${item.id}-${tenQuestionsBlock.length}-${Math.random()}` });
          }
        }
        safetyCounter++;
      }
    }

    setCurrentSpecId(specId);
    setCurrentLessonNum(nextLesson);
    setLessonQuestions(tenQuestionsBlock);
    setQIndex(0);
    setCorrectCountInLesson(0);
    setLives(MAX_LIVES_PER_LESSON);
    setFeedbackState(null);
    setLastEarnedXp(0);
    setLastWasPerfect(false);
    setLastWasReview(false);
    setLessonResultType('approved');
    setScreen('P3');
  };

  const currentQ = lessonQuestions[qIndex] || FALLBACK_QUESTIONS[0];

  // MOTOR HÍBRIDO DE OPCIONES: D4 Binario | custom_distractors | Sub-pool temático
  useEffect(() => {
    if (!currentQ) return;
    setSelectedOption(null);
    setFeedbackState(null);

    if (currentQ.dynamic_type === 'D4') {
      setOptionsOnScreen(['Verdad', 'Mito']);
      return;
    }

    const correctClean = (currentQ.correct_answer || '').trim();
    const correctLower = correctClean.toLowerCase();

    if (currentQ.custom_distractors && currentQ.custom_distractors.trim().length > 0) {
      const customList = currentQ.custom_distractors
        .split('|')
        .map(item => item.trim())
        .filter(item => item.length > 0 && item.toLowerCase() !== correctLower);

      const chosenCustom = shuffleArray(customList).slice(0, 2);
      setOptionsOnScreen(shuffleArray([correctClean, ...chosenCustom]));
      return;
    }

    const poolCategory = currentQ.distractor_pool_category || 'minerales';
    const rawPool =
      dbPools[poolCategory] ||
      DISTRACTOR_POOLS[poolCategory] ||
      dbPools.minerales ||
      DISTRACTOR_POOLS.minerales ||
      [];

    const filteredPool = rawPool.filter(
      item => item.toLowerCase().trim() !== correctLower
    );
    const chosenDistractors = shuffleArray(filteredPool).slice(0, 2);
    setOptionsOnScreen(shuffleArray([correctClean, ...chosenDistractors]));
  }, [currentQ, dbPools]);

  // Al comprobar respuesta NO se suman XP al marcador global todavía (se acreditan solo al aprobar la lección)
  const handleVerifyAnswer = () => {
    if (!selectedOption) return;
    const isRight = selectedOption.trim() === (currentQ.correct_answer || '').trim();
    if (isRight) {
      setFeedbackState('correct');
      setCorrectCountInLesson(c => c + 1);
    } else {
      setFeedbackState('wrong');
      setLives(l => Math.max(0, l - 1));
    }
  };

  const handleNextQuestion = () => {
    // 1. Si perdió los 2 corazones: 0 XP y a repetir la lección
    if (lives <= 0) {
      setLastEarnedXp(0);
      setLastWasPerfect(false);
      setLastWasReview(false);
      setLessonResultType('no_lives');
      setScreen('P5');
      return;
    }

    // 2. Siguiente pregunta dentro de la lección
    if (qIndex + 1 < lessonQuestions.length) {
      setQIndex(i => i + 1);
      return;
    }

    // 3. Cierre de las 10 preguntas: acreditar XP solo si alcanza 3 estrellas (9 o 10 aciertos)
    if (correctCountInLesson >= MIN_CORRECT_FOR_3_STARS) {
      const prevDone = lessonProgress[currentSpecId] || 0;
      const isReview = currentLessonNum <= prevDone;
      const isPerfect = correctCountInLesson >= QUESTIONS_PER_LESSON;

      const earnedXp = isReview
        ? XP_REVIEW_BONUS
        : (correctCountInLesson * XP_PER_CORRECT) + XP_BONUS_APPROVE + (isPerfect ? XP_BONUS_PERFECT : 0);

      const newTotalXp = xp + earnedXp;
      setXp(newTotalXp);
      setLastEarnedXp(earnedXp);
      setLastWasPerfect(isPerfect);
      setLastWasReview(isReview);

      const updatedLessonNum = Math.min(LESSONS_PER_SPECIALTY, Math.max(prevDone, currentLessonNum));

      setLessonProgress(prev => ({
        ...prev,
        [currentSpecId]: updatedLessonNum
      }));

      setLessonResultType('approved');
      syncUserToSupabase(newTotalXp, currentSpecId, updatedLessonNum);
      setScreen('P5');
    } else {
      setLastEarnedXp(0);
      setLastWasPerfect(false);
      setLastWasReview(false);
      setLessonResultType('insufficient_stars');
      setScreen('P5');
    }
  };

  // ==========================================================================
  // GENERADOR DE DIPLOMAS EN PNG (100% NATUSANA)
  // ==========================================================================
  const downloadCertificatePNG = (specObj, isMaster = false) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 820;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = isMaster ? '#FFFBEB' : '#ECFDF5';
    ctx.fillRect(0, 0, 1200, 820);

    ctx.strokeStyle = isMaster ? '#D97706' : '#066A2E';
    ctx.lineWidth = 18;
    ctx.strokeRect(40, 40, 1120, 740);

    ctx.fillStyle = '#066A2E';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌿 NatuSana', 600, 115);

    ctx.fillStyle = isMaster ? '#92400E' : '#065F46';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(
      isMaster
        ? 'CERTIFICACIÓN MÁSTER DE HONOR • EDUCACIÓN EN SALUD NATURAL'
        : 'CERTIFICACIÓN OFICIAL DE ESPECIALIDAD • EDUCACIÓN EN SALUD NATURAL',
      600,
      165
    );

    ctx.fillStyle = '#6B7280';
    ctx.font = '24px sans-serif';
    ctx.fillText('Otorgado a:', 600, 245);

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText(userName || 'Estudiante NatuSana', 600, 320);

    const storeLabel = storeName ? `Tienda: ${storeName}` : 'Perfil: Consumidor Natural';
    ctx.fillStyle = isMaster ? '#B45309' : '#066A2E';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`${storeLabel}  |  Experiencia: ${xp} XP`, 600, 385);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(120, 435, 960, 165);
    ctx.strokeStyle = isMaster ? '#FCD34D' : '#A7F3D0';
    ctx.lineWidth = 4;
    ctx.strokeRect(120, 435, 960, 165);

    ctx.fillStyle = isMaster ? '#B45309' : '#047857';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText(
      isMaster
        ? 'MÁXIMA DISTINCIÓN ACREDITADA (5 ESPECIALIDADES CON 3 ESTRELLAS):'
        : 'ESPECIALIDAD ACREDITADA (10 LECCIONES APROBADAS CON 3 ESTRELLAS):',
      600,
      485
    );

    ctx.fillStyle = '#1F2937';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText(
      isMaster
        ? 'Máster Experto en Suplementación y Bienestar Natural NatuSana'
        : specObj.certificateTitle,
      600,
      545
    );

    ctx.fillStyle = '#6B7280';
    ctx.font = '20px sans-serif';
    ctx.fillText(
      `Verificación Oficial NatuSana • ID: NS-${isMaster ? 'MASTER' : specObj.id.toUpperCase()} • Fecha: ${new Date().toLocaleDateString()}`,
      600,
      695
    );

    const link = document.createElement('a');
    link.download = isMaster
      ? 'Diploma_Master_NatuSana.png'
      : `Diploma_NatuSana_${specObj.id}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  // En P1 (Bienvenida/Registro/Login) usamos fondo blanco limpio y sin banner inferior
  const isOnboarding = screen === 'P1';

  return (
    <div
      className={`min-h-screen flex flex-col items-center justify-start font-sans select-none ${
        isOnboarding
          ? 'bg-white sm:bg-slate-100 sm:py-6 px-0 sm:px-2'
          : 'bg-[#F4F6F4] sm:bg-slate-900 pt-2 sm:pt-3 pb-24 px-2'
      }`}
    >
      {/* Animación de entrada (Semilla -> Personaje, 1.80s sincronizado con onLoad) */}
      {showSplash && <SplashIntro onFinish={handleFinishSplash} />}

      {/* Barra superior con logo y marca protagonistas (oculta en Bienvenida/Onboarding) */}
      {!isOnboarding && (
        <div className="w-full max-w-md mb-2 px-3.5 py-2.5 rounded-2xl bg-slate-900 sm:bg-slate-800/95 border border-slate-800 sm:border-slate-700 flex items-center justify-between gap-2 text-xs text-slate-200 shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <NatuSanaLogo size="header" />
            <div className="flex flex-col min-w-0">
              <span className="font-black text-white tracking-tight text-xl leading-none">
                Natu<span className="text-[#65C435]">Sana</span>
              </span>
              <div className="flex items-center gap-1.5 mt-1 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${dbStatus === 'online' ? 'bg-emerald-400' : 'bg-amber-400'}`}
                  title={dbStatus === 'online' ? 'Conectado' : 'Modo local'}
                />
                {isGuest ? (
                  <span className="text-[11px] text-emerald-300 font-semibold truncate">
                    Visitante
                  </span>
                ) : (
                  <button
                    onClick={openProfileEditor}
                    className="text-[11px] text-emerald-300 hover:text-white font-semibold truncate flex items-center gap-1 underline-offset-2 hover:underline"
                    title="Editar mi perfil"
                  >
                    <span className="truncate">{userName}</span>
                    <UserCog className="w-3.5 h-3.5 inline shrink-0" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {isGuest ? (
            <button
              onClick={() => { setAuthView('register'); setScreen('P1'); }}
              className="px-3 py-2 rounded-xl bg-[#066A2E] hover:bg-[#055524] text-xs font-bold text-white transition flex items-center gap-1.5 shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" /> Crear cuenta
            </button>
          ) : (
            <button
              onClick={handleLogout}
              className="px-3 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-xs font-bold text-slate-200 transition flex items-center gap-1.5 shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" /> Salir
            </button>
          )}
        </div>
      )}

      {/* Contenedor Principal Móvil */}
      <div
        className={`w-full max-w-md overflow-hidden flex flex-col ${
          isOnboarding
            ? 'bg-white min-h-screen sm:min-h-[660px] sm:rounded-[32px] sm:shadow-xl sm:border sm:border-slate-200'
            : 'bg-[#F9FAFB] rounded-[28px] shadow-xl border border-slate-200 sm:border-4 sm:border-slate-800 mb-4'
        }`}
      >

        {/* ===================================================================== */}
        {/* PANTALLA P1: ONBOARDING MINIMALISTA (FONDO BLANCO + VERDE BOSQUE)     */}
        {/* ===================================================================== */}
        {screen === 'P1' && (
          <div className="px-7 py-8 flex-1 flex flex-col justify-between bg-white">
            {authView === 'welcome' && (
              <>
                <div className="flex-1 flex flex-col items-center justify-center text-center">
                  <div className="mb-6">
                    <NatuSanaLogo size="xl" />
                  </div>

                  <h1 className="text-[32px] font-extrabold text-[#1C1E21] leading-[1.15] tracking-tight mb-3.5">
                    ¡Bienvenido a<br />NatuSana!
                  </h1>
                  <p className="text-[16px] text-[#606770] max-w-[280px] leading-relaxed mb-9">
                    Aprende sobre salud natural con lecciones cortas y trivias.
                  </p>

                  <button
                    onClick={() => { setAuthError(''); setAuthSuccess(''); setAuthView('register'); }}
                    className="w-full py-4 px-6 rounded-2xl bg-[#066A2E] hover:bg-[#055524] active:translate-y-0.5 text-white font-bold text-[16px] shadow-sm transition mb-3.5"
                  >
                    Crear mi cuenta
                  </button>

                  <button
                    onClick={handleExploreAsGuest}
                    className="w-full py-4 px-6 rounded-2xl bg-white hover:bg-slate-50 text-[#1C1E21] font-semibold text-[16px] border-[1.5px] border-slate-500 transition mb-6"
                  >
                    Explorar sin registrarme
                  </button>

                  <p className="text-[15px] text-[#606770]">
                    ¿Ya tienes cuenta?{' '}
                    <button
                      onClick={() => { setAuthError(''); setAuthSuccess(''); setAuthView('login'); }}
                      className="font-extrabold text-[#1C1E21] hover:text-[#066A2E] underline-offset-2 hover:underline"
                    >
                      Inicia sesión
                    </button>
                  </p>
                </div>

                <div className="pt-6 text-center space-y-1">
                  <p className="text-xs font-semibold text-slate-500">
                    © NatuSana • Todos los derechos reservados
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Contenido educativo. No reemplaza el diagnóstico ni la prescripción médica.
                  </p>
                </div>
              </>
            )}

            {/* VISTA REGISTRO */}
            {authView === 'register' && (
              <div className="my-auto">
                <button
                  onClick={() => setAuthView('welcome')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 mb-4"
                >
                  <ArrowLeft className="w-4 h-4" /> Volver a bienvenida
                </button>

                <div className="flex items-center gap-3 mb-2">
                  <NatuSanaLogo size="md" />
                  <div>
                    <h2 className="text-2xl font-extrabold text-slate-900 leading-tight">Crear mi cuenta</h2>
                    <p className="text-xs text-slate-500">
                      Guarda tu avance y obtén tus diplomas.
                    </p>
                  </div>
                </div>

                {authError && (
                  <div className="my-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
                    {authError}
                  </div>
                )}

                <form onSubmit={handleRegisterSubmit} className="space-y-3.5 mt-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Alias o Nombre (para tu Diploma y Ranking)
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. María Gómez o Carlos_Bio"
                      value={formAlias}
                      onChange={e => setFormAlias(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#066A2E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Correo electrónico
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="tucorreo@ejemplo.com"
                      value={formEmail}
                      onChange={e => setFormEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#066A2E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Contraseña
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="Mínimo 4 caracteres"
                        value={formPassword}
                        onChange={e => setFormPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 pr-10 focus:outline-none focus:border-[#066A2E]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      ¿Cómo usarás NatuSana?
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setFormRole('consumidor')}
                        className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition ${
                          formRole === 'consumidor'
                            ? 'bg-emerald-50 border-[#066A2E] text-[#066A2E]'
                            : 'bg-white border-slate-300 text-slate-600'
                        }`}
                      >
                        🌱 Consumidor
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormRole('tendero')}
                        className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition ${
                          formRole === 'tendero'
                            ? 'bg-emerald-50 border-[#066A2E] text-[#066A2E]'
                            : 'bg-white border-slate-300 text-slate-600'
                        }`}
                      >
                        🏪 Asesor / Tienda
                      </button>
                    </div>
                  </div>

                  {formRole === 'tendero' && (
                    <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                      <label className="block text-xs font-extrabold text-emerald-900 mb-1">
                        Nombre de la tienda
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ej. Vida Natural Centro"
                        value={formStoreName}
                        onChange={e => setFormStoreName(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-emerald-300 bg-white text-xs font-semibold text-slate-800"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3.5 px-6 rounded-2xl bg-[#066A2E] hover:bg-[#055524] text-white font-bold text-sm shadow-sm transition mt-2"
                  >
                    {authLoading ? 'Creando cuenta...' : 'Registrarme y entrar a NatuSana'}
                  </button>
                </form>

                <p className="text-xs text-center text-slate-600 mt-5">
                  ¿Ya tienes cuenta?{' '}
                  <button
                    onClick={() => { setAuthError(''); setAuthSuccess(''); setAuthView('login'); }}
                    className="font-bold text-slate-900 hover:text-[#066A2E] underline"
                  >
                    Inicia sesión
                  </button>
                </p>
              </div>
            )}

            {/* VISTA INICIAR SESIÓN */}
            {authView === 'login' && (
              <div className="my-auto">
                <button
                  onClick={() => setAuthView('welcome')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 mb-4"
                >
                  <ArrowLeft className="w-4 h-4" /> Volver a bienvenida
                </button>

                <div className="flex items-center gap-3 mb-2">
                  <NatuSanaLogo size="md" />
                  <div>
                    <h2 className="text-2xl font-extrabold text-slate-900 leading-tight">Inicia sesión</h2>
                    <p className="text-xs text-slate-500">
                      Recupera tu racha, XP y diplomas.
                    </p>
                  </div>
                </div>

                {authError && (
                  <div className="my-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
                    {authError}
                  </div>
                )}

                {authSuccess && (
                  <div className="my-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
                    {authSuccess}
                  </div>
                )}

                <form onSubmit={handleLoginSubmit} className="space-y-4 mt-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Correo electrónico
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="tucorreo@ejemplo.com"
                      value={formEmail}
                      onChange={e => setFormEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#066A2E]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Contraseña
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthError('');
                          setAuthSuccess('');
                          setResetEmail(formEmail);
                          setResetStep(1);
                          setAuthView('forgot');
                        }}
                        className="text-xs font-bold text-[#066A2E] hover:underline"
                      >
                        ¿Olvidaste tu contraseña?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="Tu contraseña"
                        value={formPassword}
                        onChange={e => setFormPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 pr-10 focus:outline-none focus:border-[#066A2E]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-3.5 px-6 rounded-2xl bg-[#066A2E] hover:bg-[#055524] text-white font-bold text-sm shadow-sm transition"
                  >
                    {authLoading ? 'Verificando...' : 'Entrar a mi cuenta'}
                  </button>
                </form>

                <p className="text-xs text-center text-slate-600 mt-5">
                  ¿Aún no tienes cuenta?{' '}
                  <button
                    onClick={() => { setAuthError(''); setAuthSuccess(''); setAuthView('register'); }}
                    className="font-bold text-slate-900 hover:text-[#066A2E] underline"
                  >
                    Crear mi cuenta
                  </button>
                </p>
              </div>
            )}

            {/* VISTA RECUPERAR CONTRASEÑA (CON MASCOTA PENSATIVA 03) */}
            {authView === 'forgot' && (
              <div className="my-auto">
                <button
                  onClick={() => { setAuthError(''); setAuthSuccess(''); setAuthView('login'); }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 mb-4"
                >
                  <ArrowLeft className="w-4 h-4" /> Volver a iniciar sesión
                </button>

                <div className="flex items-center gap-3 mb-3">
                  <MascotState state="pensativo" className="w-16 h-16" alt="Recuperar contraseña" />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <KeyRound className="w-5 h-5 text-[#066A2E]" />
                      <h2 className="text-xl font-extrabold text-slate-900">Recuperar clave</h2>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {resetStep === 1
                        ? 'Te enviaremos un código de 6 dígitos a tu correo.'
                        : 'Ingresa el código recibido y elige tu nueva clave.'}
                    </p>
                  </div>
                </div>

                {authError && (
                  <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
                    {authError}
                  </div>
                )}

                {authSuccess && (
                  <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
                    {authSuccess}
                  </div>
                )}

                {resetStep === 1 ? (
                  <form onSubmit={handleSendRecoveryCode} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Tu correo electrónico registrado
                      </label>
                      <div className="relative">
                        <input
                          type="email"
                          required
                          placeholder="tucorreo@ejemplo.com"
                          value={resetEmail}
                          onChange={e => setResetEmail(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#066A2E]"
                        />
                        <Mail className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full py-3.5 px-6 rounded-2xl bg-[#066A2E] hover:bg-[#055524] text-white font-bold text-sm shadow-sm transition"
                    >
                      {authLoading ? 'Enviando código a tu correo...' : 'Enviar código de 6 dígitos'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleConfirmRecoveryPassword} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Código de 6 dígitos recibido en tu correo
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        placeholder="Ej. 482910"
                        value={inputCode}
                        onChange={e => setInputCode(e.target.value.replace(/\D/g, ''))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-center tracking-widest text-lg font-black text-[#066A2E] focus:outline-none focus:border-[#066A2E]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Nueva contraseña
                      </label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="Mínimo 4 caracteres"
                        value={newResetPass}
                        onChange={e => setNewResetPass(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#066A2E]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full py-3.5 px-6 rounded-2xl bg-[#066A2E] hover:bg-[#055524] text-white font-bold text-sm shadow-sm transition"
                    >
                      {authLoading ? 'Actualizando...' : 'Guardar nueva contraseña'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setResetStep(1)}
                      className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-800"
                    >
                      Reenviar código o cambiar correo
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        )}

        {/* ===================================================================== */}
        {/* PANTALLA EDITAR PERFIL                                                */}
        {/* ===================================================================== */}
        {screen === 'PROFILE' && (
          <div className="p-6 bg-white">
            <button
              onClick={() => setScreen('P2')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 mb-3"
            >
              <ArrowLeft className="w-4 h-4" /> Volver a Ruta
            </button>

            <h2 className="text-xl font-extrabold text-slate-900 mb-1">Editar mi perfil</h2>
            <p className="text-xs text-slate-500 mb-4">
              Actualiza cómo aparece tu nombre en los diplomas y el nombre de tu tienda.
            </p>

            {authError && (
              <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
                {authError}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Alias o Nombre (para tu Diploma y Ranking)
                </label>
                <input
                  type="text"
                  required
                  value={editAlias}
                  onChange={e => setEditAlias(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#066A2E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  disabled
                  value={userEmail}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-100 text-xs font-semibold text-slate-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Perfil en NatuSana
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditRole('consumidor')}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition ${
                      editRole === 'consumidor'
                        ? 'bg-emerald-50 border-[#066A2E] text-[#066A2E]'
                        : 'bg-white border-slate-300 text-slate-600'
                    }`}
                  >
                    🌱 Consumidor
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditRole('tendero')}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition ${
                      editRole === 'tendero'
                        ? 'bg-emerald-50 border-[#066A2E] text-[#066A2E]'
                        : 'bg-white border-slate-300 text-slate-600'
                    }`}
                  >
                    🏪 Asesor / Tienda
                  </button>
                </div>
              </div>

              {editRole === 'tendero' && (
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <label className="block text-xs font-extrabold text-emerald-900 mb-1">
                    Nombre de la tienda
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Vida Natural Centro"
                    value={editStoreName}
                    onChange={e => setEditStoreName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-emerald-300 bg-white text-xs font-semibold text-slate-800"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nueva contraseña (opcional)
                </label>
                <input
                  type="password"
                  placeholder="Déjalo en blanco para mantener la actual"
                  value={editNewPassword}
                  onChange={e => setEditNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                />
              </div>

              <div className="pt-2 space-y-2">
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3.5 px-6 rounded-2xl bg-[#066A2E] hover:bg-[#055524] text-white font-bold text-sm shadow-sm transition"
                >
                  {authLoading ? 'Guardando...' : 'Guardar cambios'}
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('P2')}
                  className="w-full py-2.5 px-6 rounded-2xl bg-white border border-slate-300 text-slate-700 font-bold text-xs"
                >
                  Cancelar
                </button>
              </div>
            </form>

            <p className="text-[10px] text-slate-400 text-center mt-5">
              © NatuSana • Contenido educativo. No reemplaza el diagnóstico ni la prescripción médica.
            </p>
          </div>
        )}

        {/* ===================================================================== */}
        {/* BARRA DE ESTADÍSTICAS Y 4 PESTAÑAS LIMPIAS (ÍCONOS WEBP APROBADOS)    */}
        {/* ===================================================================== */}
        {screen !== 'P1' && screen !== 'P3' && screen !== 'PROFILE' && (
          <div className="bg-white border-b border-slate-200 sticky top-0 z-30">
            {/* Solo Racha y XP (los 2 corazones viven únicamente dentro de cada lección) */}
            <div className="px-4 py-2.5 flex items-center justify-between border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 bg-amber-50 px-3 py-1 rounded-full border border-amber-200/80">
                  <Flame className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <span className="font-extrabold text-amber-700 text-xs">{streak}d racha</span>
                </div>
                <div className="flex items-center gap-1.5 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200/80">
                  <Coins className="w-4 h-4 text-amber-500" />
                  <span className="font-extrabold text-[#066A2E] text-xs">{xp} XP</span>
                </div>
              </div>

              {isGuest && (
                <button
                  onClick={() => { setAuthView('register'); setScreen('P1'); }}
                  className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-[#066A2E] text-white hover:bg-[#055524] shadow-sm"
                >
                  Guardar cuenta
                </button>
              )}
            </div>

            {/* 4 Pestañas solo con íconos .webp grandes (44x44 px, sin texto visible) */}
            <div className="grid grid-cols-4 gap-1.5 px-2.5 py-2 bg-white">
              <button
                onClick={() => { setScreen('P2'); setActiveTab('ruta'); }}
                aria-label="Ruta"
                title="Ruta"
                className={`py-2 px-1 rounded-2xl flex items-center justify-center transition border ${
                  screen === 'P2' && activeTab === 'ruta'
                    ? 'bg-emerald-50 text-[#066A2E] border-emerald-200 shadow-xs'
                    : 'bg-transparent border-transparent text-slate-500 hover:bg-slate-50'
                }`}
              >
                <WebpIconWithFallback
                  src="/iconos/tab-ruta.webp"
                  alt="Ruta"
                  className="w-11 h-11"
                  fallback={<Sparkles className="w-7 h-7" />}
                />
              </button>

              <button
                onClick={() => { setScreen('P2'); setActiveTab('diplomas'); }}
                aria-label="Diplomas"
                title="Diplomas"
                className={`py-2 px-1 rounded-2xl flex items-center justify-center transition border ${
                  screen === 'P2' && activeTab === 'diplomas'
                    ? 'bg-emerald-50 text-[#066A2E] border-emerald-200 shadow-xs'
                    : 'bg-transparent border-transparent text-slate-500 hover:bg-slate-50'
                }`}
              >
                <WebpIconWithFallback
                  src="/iconos/tab-diplomas.webp"
                  alt="Diplomas"
                  className="w-11 h-11"
                  fallback={<Award className="w-7 h-7" />}
                />
              </button>

              <button
                onClick={() => { setScreen('P2'); setActiveTab('retos'); }}
                aria-label="Retos"
                title="Retos"
                className={`py-2 px-1 rounded-2xl flex items-center justify-center transition border ${
                  screen === 'P2' && activeTab === 'retos'
                    ? 'bg-emerald-50 text-[#066A2E] border-emerald-200 shadow-xs'
                    : 'bg-transparent border-transparent text-slate-500 hover:bg-slate-50'
                }`}
              >
                <WebpIconWithFallback
                  src="/iconos/tab-retos.webp"
                  alt="Retos"
                  className="w-11 h-11"
                  fallback={<Gamepad2 className="w-7 h-7" />}
                />
              </button>

              <button
                onClick={() => { setScreen('P2'); setActiveTab('ranking'); }}
                aria-label="Ranking"
                title="Ranking"
                className={`py-2 px-1 rounded-2xl flex items-center justify-center transition border ${
                  screen === 'P2' && activeTab === 'ranking'
                    ? 'bg-amber-50 text-amber-700 border-amber-200 shadow-xs'
                    : 'bg-transparent border-transparent text-slate-500 hover:bg-slate-50'
                }`}
              >
                <WebpIconWithFallback
                  src="/iconos/tab-ranking.webp"
                  alt="Ranking"
                  className="w-11 h-11"
                  fallback={<Trophy className="w-7 h-7" />}
                />
              </button>
            </div>

            {syncMessage && (
              <div className="bg-[#066A2E] text-emerald-50 text-[11px] font-bold px-3 py-1.5 text-center">
                {syncMessage}
              </div>
            )}
          </div>
        )}

        {/* ===================================================================== */}
        {/* PANTALLA P2: CONTENIDO DE LAS 4 PESTAÑAS                              */}
        {/* ===================================================================== */}
        {screen === 'P2' && (
          <div className="p-4">
            {/* Aviso de Modo Visitante con Mascota con Lupa (13-lupa) */}
            {isGuest && (
              <div className="mb-3 p-3 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <MascotState state="lupa" className="w-11 h-11" alt="Explorando" />
                  <p className="text-xs text-amber-900 font-semibold leading-snug">
                    Estás explorando sin registro. Crea tu cuenta gratis para guardar tus lecciones.
                  </p>
                </div>
                <button
                  onClick={() => { setAuthView('register'); setScreen('P1'); }}
                  className="px-3 py-1.5 rounded-xl bg-[#066A2E] text-white font-extrabold text-xs shrink-0"
                >
                  Crear cuenta
                </button>
              </div>
            )}

            {/* PESTAÑA: RUTA */}
            {activeTab === 'ruta' && (
              <div>
                <div className="bg-gradient-to-r from-emerald-50 via-[#E6F7EC] to-emerald-100/80 border border-emerald-200/90 rounded-2xl p-4 mb-4 shadow-sm flex items-center gap-3.5">
                  <MascotState state="saludando" className="w-[88px] h-[88px] drop-shadow-sm" alt="¡Hola!" />
                  <div className="min-w-0 flex-1">
                    <span className="inline-block text-[10px] uppercase tracking-wider font-extrabold bg-[#066A2E]/10 text-[#066A2E] border border-[#066A2E]/20 px-2 py-0.5 rounded-md">
                      {isGuest
                        ? 'MODO EXPLORACIÓN'
                        : storeName
                        ? `TIENDA: ${storeName}`
                        : 'PERFIL: CONSUMIDOR'}
                    </span>
                    <h2 className="text-lg font-black text-slate-900 mt-1 truncate">¡Hola, {userName}!</h2>
                    <p className="text-xs text-slate-600 font-medium leading-snug mt-0.5">
                      10 preguntas y 2 corazones por lección. Consigue 3 estrellas (9/10) y gana hasta 150 XP.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {SPECIALTIES.map((spec, idx) => {
                    const completedCount = lessonProgress[spec.id] || 0;
                    const isCertified = completedCount >= LESSONS_PER_SPECIALTY;
                    const progressPct = Math.min(100, Math.round((completedCount / LESSONS_PER_SPECIALTY) * 100));
                    const nextLessonToPlay = isCertified ? LESSONS_PER_SPECIALTY : completedCount + 1;

                    return (
                      <div
                        key={spec.id}
                        onClick={() => startSpecialtyLesson(spec.id)}
                        className={`w-full p-4 rounded-2xl border-2 transition cursor-pointer bg-white shadow-sm hover:shadow-md ${
                          isCertified ? 'border-[#066A2E]' : 'border-slate-200 hover:border-emerald-400'
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          <WebpIconWithFallback
                            src={spec.iconWebp}
                            alt={spec.title}
                            className="w-20 h-20 shrink-0"
                            fallback={
                              <div
                                className={`w-20 h-20 rounded-2xl flex items-center justify-center text-3xl shrink-0 border ${
                                  isCertified
                                    ? 'bg-emerald-50 border-emerald-300 text-[#066A2E]'
                                    : 'bg-amber-50 border-amber-200 text-amber-600'
                                }`}
                              >
                                {spec.icon}
                              </div>
                            }
                          />

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                                Especialidad {idx + 1}
                              </span>
                              {isCertified ? (
                                <span className="text-[10px] font-extrabold text-[#066A2E] bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                                  ✅ Diploma Desbloqueado
                                </span>
                              ) : (
                                <span className="text-[11px] font-extrabold text-[#066A2E]">
                                  Lección {nextLessonToPlay} de {LESSONS_PER_SPECIALTY}
                                </span>
                              )}
                            </div>

                            <h3 className="font-extrabold text-slate-800 text-sm mt-1">
                              {spec.title}
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">{spec.subtitle}</p>

                            <div className="mt-3">
                              <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 mb-1">
                                <span>
                                  Aprobadas con ⭐⭐⭐: {completedCount}/{LESSONS_PER_SPECIALTY}
                                </span>
                                <span className="text-[#066A2E] font-extrabold">{progressPct}%</span>
                              </div>
                              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                                <div
                                  className="h-full bg-[#066A2E] transition-all duration-300 rounded-full"
                                  style={{ width: `${progressPct}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PESTAÑA: DIPLOMAS (CON MASCOTA TROFEO 09 EN MÁSTER) */}
            {activeTab === 'diplomas' && (
              <div className="space-y-4">
                <div
                  className={`rounded-3xl border-2 p-5 shadow-sm text-center ${
                    isMasterUnlocked
                      ? 'bg-gradient-to-b from-amber-50 to-white border-amber-400'
                      : 'bg-white border-amber-300'
                  }`}
                >
                  <div className="flex justify-center mb-2">
                    <MascotState state="trofeo" className="w-20 h-20" alt="Diploma Máster" />
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 font-black text-[11px] uppercase">
                    👑 Reconocimiento Mayor NatuSana
                  </div>
                  <h3 className="text-base font-black text-slate-900 mt-2">
                    Máster Experto en Suplementación y Bienestar Natural
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Se desbloquea automáticamente al completar las 5 especialidades con sus 10 lecciones aprobadas.
                  </p>

                  <div className="my-3">
                    <div className="flex items-center justify-between text-xs font-extrabold text-amber-900 mb-1">
                      <span>Especialidades completadas</span>
                      <span>{completedSpecialtiesCount} de 5</span>
                    </div>
                    <div className="w-full h-3 bg-amber-100 rounded-full overflow-hidden border border-amber-300">
                      <div
                        className="h-full bg-amber-500 transition-all duration-300"
                        style={{ width: `${(completedSpecialtiesCount / 5) * 100}%` }}
                      />
                    </div>
                  </div>

                  {isMasterUnlocked ? (
                    <button
                      onClick={() => downloadCertificatePNG(SPECIALTIES[0], true)}
                      className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs uppercase flex items-center justify-center gap-2 shadow"
                    >
                      <Download className="w-4 h-4" /> Descargar Diploma Máster Dorado (.PNG)
                    </button>
                  ) : (
                    <div className="py-2.5 px-3 rounded-xl bg-slate-100 text-slate-500 font-bold text-xs flex items-center justify-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" /> Completa las 5 especialidades para desbloquearlo
                    </div>
                  )}
                </div>

                <h4 className="text-xs font-extrabold uppercase text-slate-500 px-1">
                  Diplomas por Especialidad (10 lecciones de 3 estrellas c/u)
                </h4>

                <div className="space-y-3">
                  {SPECIALTIES.map(spec => {
                    const done = lessonProgress[spec.id] || 0;
                    const unlocked = done >= LESSONS_PER_SPECIALTY;
                    return (
                      <div
                        key={spec.id}
                        className={`bg-white rounded-2xl border-2 p-4 shadow-sm ${
                          unlocked ? 'border-[#066A2E]' : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1 gap-2">
                          <span className="text-xs font-black text-[#066A2E] flex items-center gap-2.5 min-w-0">
                            <WebpIconWithFallback
                              src={spec.iconWebp}
                              alt={spec.title}
                              className="w-11 h-11 shrink-0"
                              fallback={<span>{spec.icon}</span>}
                            />
                            <span className="truncate">{spec.title}</span>
                          </span>
                          <span className="text-[11px] font-extrabold text-slate-500 shrink-0">
                            {done}/{LESSONS_PER_SPECIALTY}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-700 mb-3">
                          Título: {spec.certificateTitle}
                        </p>

                        {unlocked ? (
                          <button
                            onClick={() => downloadCertificatePNG(spec, false)}
                            className="w-full py-2.5 px-4 rounded-xl bg-[#066A2E] hover:bg-[#055524] text-white font-extrabold text-xs uppercase flex items-center justify-center gap-2 shadow-sm"
                          >
                            <Download className="w-4 h-4" /> Descargar Diploma en PNG
                          </button>
                        ) : (
                          <button
                            onClick={() => startSpecialtyLesson(spec.id)}
                            className="w-full py-2.5 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#066A2E] border border-emerald-200 font-extrabold text-xs flex items-center justify-center gap-1.5"
                          >
                            🔒 Faltan {LESSONS_PER_SPECIALTY - done} lecciones • Ir a jugar &gt;
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PESTAÑA: RETOS (CON MASCOTA IDEA 04) */}
            {activeTab === 'retos' && (
              <div className="space-y-3.5">
                <div className="bg-gradient-to-r from-emerald-50 via-[#E6F7F2] to-teal-100/75 border border-teal-200/90 rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
                  <MascotState state="idea" className="w-[88px] h-[88px] drop-shadow-sm" alt="Retos" />
                  <div className="min-w-0 flex-1">
                    <span className="inline-block text-[10px] font-black uppercase tracking-wider bg-teal-700/10 text-teal-800 border border-teal-700/20 px-2.5 py-0.5 rounded-full">
                      Gimnasio Mental NatuSana
                    </span>
                    <h2 className="text-lg font-black text-slate-900 mt-1">Actividades por Puntos Extra</h2>
                    <p className="text-xs text-slate-600 font-medium mt-0.5 leading-snug">
                      Dinámicas interactivas que iremos desbloqueando para sumar XP en el Ranking.
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {BONUS_ACTIVITIES.map(act => (
                    <div
                      key={act.id}
                      className="bg-white rounded-2xl border-2 border-slate-200 p-3.5 flex items-start gap-3.5 opacity-95"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-2xl shrink-0">
                        {act.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-amber-100 text-amber-800">
                            {act.xpBonus}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                            <Lock className="w-3 h-3" /> {act.badge}
                          </span>
                        </div>
                        <h3 className="font-extrabold text-slate-800 text-sm mt-1">
                          {act.title}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                          {act.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PESTAÑA: RANKING (CON MASCOTA TROFEO 09) */}
            {activeTab === 'ranking' && (
              <div className="space-y-4">
                <div className="bg-gradient-to-r from-amber-50 via-[#FFF8E1] to-amber-100/80 border border-amber-200/90 rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
                  <MascotState state="trofeo" className="w-[88px] h-[88px] drop-shadow-sm" alt="Ranking" />
                  <div className="min-w-0 flex-1">
                    <span className="inline-block text-[10px] font-black uppercase tracking-wider bg-amber-600/15 text-amber-800 border border-amber-600/20 px-2.5 py-0.5 rounded-full">
                      Comunidad NatuSana
                    </span>
                    <h2 className="text-lg font-black text-slate-900 mt-1">Ranking Oficial en Vivo</h2>
                    <p className="text-xs text-amber-900/75 font-semibold mt-0.5">
                      {storeName ? `Tienda: ${storeName}` : 'Perfil: Consumidor'}
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border-2 border-slate-200 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-amber-500" />
                      <h3 className="text-xs font-extrabold uppercase text-slate-700">
                        Tabla de Posiciones
                      </h3>
                    </div>
                    <button
                      onClick={fetchCloudData}
                      className="text-xs text-[#066A2E] font-bold flex items-center gap-1 hover:underline"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Actualizar
                    </button>
                  </div>

                  <div className="space-y-2">
                    {leaderboard.map((u, idx) => {
                      const isConsumidor = !u.store_code || u.store_code === 'FREE' || u.store_code === 'CONSUMIDOR';
                      return (
                        <div
                          key={u.id || idx}
                          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-6 h-6 rounded-full font-black flex items-center justify-center text-[11px] shrink-0 ${
                                idx === 0
                                  ? 'bg-amber-400 text-amber-950'
                                  : idx === 1
                                  ? 'bg-slate-300 text-slate-800'
                                  : idx === 2
                                  ? 'bg-amber-700 text-white'
                                  : 'bg-[#066A2E] text-white'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <div className="truncate">
                              <p className="font-extrabold text-slate-800 truncate">{u.alias}</p>
                              <p className="text-[10px] text-slate-500 truncate">
                                {isConsumidor ? '🌱 Consumidor' : `🏪 Tienda: ${u.store_code}`}
                              </p>
                            </div>
                          </div>
                          <span className="font-black text-amber-600 text-sm shrink-0 ml-2">
                            {u.xp_total} XP
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ===================================================================== */}
        {/* PANTALLA P3: PREGUNTA ACTIVA (SIN COMILLAS + MASCOTA PENSATIVO/LUPA)  */}
        {/* ===================================================================== */}
        {screen === 'P3' && currentQ && (
          <div className="flex flex-col justify-between p-4 bg-[#F9FAFB] relative min-h-[540px]">
            <div>
              {/* Barra superior de partida: Salir + Progreso + 3 Estrellas + 2 Corazones */}
              <div className="flex items-center gap-2.5 mb-3">
                <button
                  onClick={() => setScreen('P2')}
                  className="w-8 h-8 rounded-xl bg-slate-200/80 flex items-center justify-center text-slate-600 font-bold text-sm shrink-0"
                >
                  ✕
                </button>
                <div className="flex-1 h-3 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#066A2E] rounded-full transition-all duration-300"
                    style={{ width: `${((qIndex + 1) / lessonQuestions.length) * 100}%` }}
                  />
                </div>

                {/* Indicador de 3 Estrellas */}
                <div className="flex items-center gap-0.5 bg-amber-50 px-2 py-1 rounded-xl border border-amber-200 shrink-0" title="3 aciertos = 1 estrella (9 aciertos = 3 estrellas)">
                  {[1, 2, 3].map(starNum => (
                    <Star
                      key={starNum}
                      className={`w-4 h-4 transition-all ${
                        currentStarsEarned >= starNum
                          ? 'text-amber-400 fill-amber-400 scale-110'
                          : 'text-slate-300'
                      }`}
                    />
                  ))}
                </div>

                {/* Indicador de 2 Corazones por lección (solo dentro de la partida) */}
                <div className="flex items-center gap-0.5 bg-red-50 px-2 py-1 rounded-xl border border-red-200 shrink-0" title="2 vidas por lección">
                  {[1, 2].map(heartNum => (
                    <Heart
                      key={heartNum}
                      className={`w-4 h-4 transition-all ${
                        lives >= heartNum
                          ? 'text-red-500 fill-red-500'
                          : 'text-slate-300'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] font-extrabold uppercase px-2.5 py-1 rounded-lg bg-emerald-100 text-[#066A2E]">
                  Lección {currentLessonNum}/{LESSONS_PER_SPECIALTY} • Pregunta {qIndex + 1} de {lessonQuestions.length}
                </span>
                <span className="text-[11px] font-bold text-slate-500">
                  Aciertos: {correctCountInLesson}/10
                </span>
              </div>

              {/* Tarjeta del enunciado (SIN comillas) acompañada de la mascota (13-lupa en D1 / 03-pensativo en las demás) */}
              <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm mb-4 flex items-start gap-3">
                <MascotState
                  state={currentQ.dynamic_type === 'D1' ? 'lupa' : 'pensativo'}
                  className="w-12 h-12 mt-0.5"
                  alt="Pregunta"
                />
                <p className="text-slate-800 font-bold text-sm leading-snug flex-1">
                  {currentQ.statement}
                </p>
              </div>

              <div className="space-y-2.5">
                {optionsOnScreen.map((opt, idx) => {
                  const letters = ['A', 'B', 'C', 'D'];
                  const isSelected = selectedOption === opt;
                  return (
                    <button
                      key={idx}
                      disabled={Boolean(feedbackState)}
                      onClick={() => setSelectedOption(opt)}
                      className={`w-full p-3.5 rounded-2xl border-2 text-left flex items-center gap-3.5 transition-all ${
                        isSelected
                          ? 'border-[#066A2E] bg-emerald-50/90 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-emerald-300'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-xl border flex items-center justify-center font-extrabold text-xs shrink-0 ${
                          isSelected
                            ? 'bg-[#066A2E] text-white border-[#055524]'
                            : 'bg-slate-50 text-slate-600 border-slate-300'
                        }`}
                      >
                        {letters[idx]}
                      </span>
                      <span className="font-bold text-sm text-slate-800">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4">
              <button
                disabled={!selectedOption || Boolean(feedbackState)}
                onClick={handleVerifyAnswer}
                className={`w-full py-3.5 px-6 rounded-2xl font-extrabold text-sm tracking-wide uppercase transition-all ${
                  selectedOption
                    ? 'bg-[#066A2E] border-b-4 border-[#04471E] text-white hover:bg-[#055524]'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                Comprobar Respuesta
              </button>
            </div>

            {/* LÁMINA INFERIOR DE FEEDBACK CON MASCOTA (05 CORRECTA / 06 CONFUNDIDO) */}
            {feedbackState && (
              <div
                className={`absolute inset-x-0 bottom-0 p-5 rounded-t-3xl border-t-4 shadow-2xl z-30 ${
                  feedbackState === 'correct'
                    ? 'bg-emerald-50 border-[#066A2E]'
                    : 'bg-red-50 border-red-500'
                }`}
              >
                <div className="flex items-center gap-3 mb-2">
                  <MascotState
                    state={feedbackState === 'correct' ? 'correcta' : 'confundido'}
                    className="w-14 h-14"
                    alt={feedbackState === 'correct' ? 'Respuesta correcta' : 'Respuesta incorrecta'}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-extrabold text-base text-slate-900">
                        {feedbackState === 'correct' ? '✅ ¡Excelente respuesta!' : '❌ Respuesta incorrecta'}
                      </h4>
                      {feedbackState === 'correct' && (
                        <span className="text-[11px] font-black text-[#066A2E] bg-emerald-100 px-2 py-0.5 rounded-full shrink-0">
                          +{XP_PER_CORRECT} XP
                        </span>
                      )}
                    </div>
                    {feedbackState === 'wrong' && (
                      <span className="inline-block mt-0.5 text-xs font-extrabold text-red-600 bg-red-100 px-2 py-0.5 rounded-md">
                        {lives > 0 ? '¡Cuidado! Te queda 1 ❤️' : '💔 Sin vidas (0/2)'}
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-700 mb-3 leading-relaxed">
                  {feedbackState === 'correct' ? currentQ.feedback_correct : currentQ.feedback_error}
                </p>

                <div className="p-2.5 rounded-xl bg-white/95 border border-slate-200/80 mb-3">
                  <p className="text-[10px] font-extrabold uppercase text-[#066A2E]">
                    💡 Tip NatuSana
                  </p>
                  <p className="text-xs font-medium text-slate-800">{currentQ.commercial_tip}</p>
                </div>

                <button
                  onClick={handleNextQuestion}
                  className={`w-full py-3.5 rounded-2xl font-extrabold text-white text-sm uppercase border-b-4 ${
                    lives <= 0
                      ? 'bg-red-600 border-red-800'
                      : 'bg-[#066A2E] border-[#04471E]'
                  }`}
                >
                  {lives <= 0 ? 'Ver resultado de la lección' : 'Continuar'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* ===================================================================== */}
        {/* PANTALLA P5: FIN DE LECCIÓN (08 CELEBRANDO / ANIMACIÓN 100 / 06 REINTENTO) */}
        {/* ===================================================================== */}
        {screen === 'P5' && (
          <div className="p-6 flex flex-col justify-between text-center min-h-[480px] bg-white">
            {lessonResultType === 'approved' ? (
              <div>
                {currentLessonNum >= LESSONS_PER_SPECIALTY ? (
                  <CategoryCelebration specialtyId={currentSpecId} />
                ) : (
                  <div className="flex flex-col items-center mb-2">
                    <MascotState state="celebrando" className="w-28 h-28 mb-1" alt="¡Lección aprobada!" />
                    <div className="flex items-center justify-center gap-1.5">
                      {[1, 2, 3].map(n => (
                        <Star key={n} className="w-8 h-8 text-amber-400 fill-amber-400 drop-shadow-xs" />
                      ))}
                    </div>
                  </div>
                )}

                <h2 className="text-2xl font-black text-slate-800 mt-2">
                  {currentLessonNum >= LESSONS_PER_SPECIALTY
                    ? '¡Categoría Completada y Diploma Desbloqueado!'
                    : `¡Lección ${currentLessonNum} Aprobada!`}
                </h2>
                <p className="text-xs text-[#066A2E] font-bold mt-1">
                  Acertaste {correctCountInLesson} de {lessonQuestions.length} preguntas y ganaste las 3 estrellas.
                </p>

                {/* Desglose transparente de XP ganados */}
                <div className="mt-3 inline-flex flex-wrap items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-xs font-extrabold text-amber-900">
                  <span>🪙 +{lastEarnedXp} XP ganados</span>
                  {lastWasReview ? (
                    <span className="text-[11px] font-bold text-amber-700">(Bono por repaso)</span>
                  ) : lastWasPerfect ? (
                    <span className="text-[11px] font-bold text-[#066A2E]">(¡Ronda perfecta +{XP_BONUS_PERFECT} XP!)</span>
                  ) : (
                    <span className="text-[11px] font-bold text-amber-700">(incluye +{XP_BONUS_APPROVE} XP bono)</span>
                  )}
                </div>

                <div className="my-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                  <p className="text-xs font-extrabold text-emerald-900 mb-1">
                    Avance hacia el Diploma de la Especialidad:
                  </p>
                  <div className="w-full h-3 bg-white rounded-full overflow-hidden border border-emerald-300 my-2">
                    <div
                      className="h-full bg-[#066A2E] transition-all duration-300"
                      style={{
                        width: `${Math.min(100, ((lessonProgress[currentSpecId] || 0) / LESSONS_PER_SPECIALTY) * 100)}%`
                      }}
                    />
                  </div>
                  <p className="text-xs font-black text-[#066A2E]">
                    {lessonProgress[currentSpecId] || 0} de {LESSONS_PER_SPECIALTY} lecciones aprobadas
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 my-4">
                  <div className="bg-slate-50 p-3 rounded-2xl border border-emerald-200">
                    <p className="text-xs font-bold text-slate-400 uppercase">XP Total</p>
                    <p className="text-2xl font-black text-[#066A2E]">{xp} XP</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-2xl border border-amber-200">
                    <p className="text-xs font-bold text-slate-400 uppercase">Jugador</p>
                    <p className="text-base font-black text-amber-600 truncate">{userName}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex flex-col items-center mb-2">
                  <MascotState state="confundido" className="w-24 h-24 mb-2" alt="Vuelve a intentarlo" />
                  <div className="flex items-center justify-center gap-1.5">
                    {[1, 2, 3].map(n => (
                      <Star
                        key={n}
                        className={`w-7 h-7 ${
                          currentStarsEarned >= n ? 'text-amber-400 fill-amber-400' : 'text-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 text-red-700 font-black text-xs mb-2">
                  💔 Perdiste tus 2 corazones en la Lección {currentLessonNum}
                </div>
                <h2 className="text-2xl font-black text-slate-800">
                  ¡A repetir la Lección {currentLessonNum}!
                </h2>
                <p className="text-xs text-slate-600 mt-1.5 max-w-xs mx-auto leading-relaxed">
                  Para aprobar la lección y sumar tus XP necesitas las <strong>3 estrellas amarillas (mínimo 9 de 10 aciertos)</strong> sin perder tus 2 corazones.
                </p>

                <div className="my-5 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-left text-xs text-amber-900 space-y-1">
                  <p className="font-extrabold">📌 Resumen de tu intento:</p>
                  <p>• Aciertos logrados: <strong>{correctCountInLesson} de 10</strong> ({currentStarsEarned} de 3 estrellas)</p>
                  <p>• Puntos acreditados en este intento: <strong>0 XP</strong> (se suman al aprobar la lección)</p>
                  <p>• Tus lecciones anteriores ya aprobadas ({lessonProgress[currentSpecId] || 0}/{LESSONS_PER_SPECIALTY}) siguen a salvo.</p>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {lessonResultType !== 'approved' ? (
                <>
                  <button
                    onClick={() => startSpecialtyLesson(currentSpecId)}
                    className="w-full py-3.5 px-6 rounded-2xl bg-[#066A2E] border-b-4 border-[#04471E] text-white font-extrabold text-sm uppercase flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" /> Volver a intentar Lección {currentLessonNum}
                  </button>
                  <button
                    onClick={() => { setScreen('P2'); setActiveTab('ruta'); }}
                    className="w-full py-3 px-6 rounded-2xl bg-white border border-slate-300 text-slate-700 font-bold text-xs uppercase"
                  >
                    Volver a la Ruta
                  </button>
                </>
              ) : isGuest ? (
                <>
                  <button
                    onClick={() => { setAuthView('register'); setScreen('P1'); }}
                    className="w-full py-3.5 px-6 rounded-2xl bg-[#066A2E] text-white font-extrabold text-sm uppercase"
                  >
                    Crear mi cuenta y guardar mis {xp} XP
                  </button>
                  <button
                    onClick={() => { setScreen('P2'); setActiveTab('ruta'); }}
                    className="w-full py-3 px-6 rounded-2xl bg-white border border-slate-300 text-slate-700 font-bold text-xs uppercase"
                  >
                    Volver a la Ruta
                  </button>
                </>
              ) : (
                <>
                  {(lessonProgress[currentSpecId] || 0) >= LESSONS_PER_SPECIALTY && (
                    <button
                      onClick={() => { setScreen('P2'); setActiveTab('diplomas'); }}
                      className="w-full py-3.5 px-6 rounded-2xl bg-amber-500 border-b-4 border-amber-700 text-white font-extrabold text-sm uppercase flex items-center justify-center gap-2"
                    >
                      <Award className="w-4 h-4" /> ¡Ir a descargar mi Diploma!
                    </button>
                  )}
                  <button
                    onClick={() => { setScreen('P2'); setActiveTab('ruta'); }}
                    className="w-full py-3.5 px-6 rounded-2xl bg-[#066A2E] border-b-4 border-[#04471E] text-white font-extrabold text-sm uppercase"
                  >
                    {currentLessonNum >= LESSONS_PER_SPECIALTY
                      ? 'Volver a la Ruta'
                      : 'Continuar con la siguiente lección'}
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ======================================================================= */}
      {/* BANNER PUBLICITARIO INFERIOR FIJO (Oculto en Bienvenida/Onboarding)     */}
      {/* ======================================================================= */}
      {!isOnboarding && (
        <div className="fixed bottom-0 inset-x-0 z-50 flex justify-center pointer-events-none px-2 pb-1.5">
          <a
            href={BANNER_CONFIG.linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="pointer-events-auto w-full max-w-md h-14 sm:h-16 rounded-2xl overflow-hidden shadow-2xl border-2 border-emerald-600/90 bg-gradient-to-r from-slate-950 via-[#072B1A] to-emerald-950 relative flex items-center justify-between px-3.5 group"
          >
            {BANNER_CONFIG.imageUrl && (
              <>
                <img
                  src={BANNER_CONFIG.imageUrl}
                  alt={BANNER_CONFIG.titleText}
                  className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/65 to-emerald-950/80" />
              </>
            )}

            <div className="relative z-10 flex flex-col justify-center min-w-0 pr-3">
              {BANNER_CONFIG.badgeText && (
                <span className="text-[9px] font-black uppercase tracking-wider text-emerald-300 leading-none mb-0.5">
                  {BANNER_CONFIG.badgeText}
                </span>
              )}
              <p className="text-[11px] sm:text-xs font-extrabold text-white tracking-wide leading-tight">
                {BANNER_CONFIG.titleText}
              </p>
            </div>

            <span className="relative z-10 shrink-0 px-3.5 py-2 rounded-xl bg-emerald-500 group-hover:bg-emerald-400 text-slate-950 font-black text-[11px] flex items-center gap-1 shadow-md transition">
              {BANNER_CONFIG.ctaText} <ExternalLink className="w-3 h-3" />
            </span>
          </a>
        </div>
      )}
    </div>
  );
}
