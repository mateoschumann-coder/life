// Eigene kleine Spracheingabe für Eingabefelder (z.B. KI-Planer bei Reisen und Events).
// Hört weiter zu, auch wenn das iPhone nach Pausen stoppt – bis man selbst auf Stopp tippt (max. 5 Min).
import { useEffect, useRef, useState } from 'react';

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
export const canDictate = !!SR;
// v1.62 (Mateo): Sobald eine KI-Suche/-Anfrage startet, hören alle Mikrofone auf (sonst lief es weiter, obwohl schon gesucht wird)
export const MIC_STOP = 'life-mic-stop';
// Hintergrund-Anfragen (Links übersetzen, Coach, Öffnungszeiten …) dürfen das Mikro nicht stoppen
const QUIET = /zuschneiden|Coach|Öffnungszeiten|Ort finden|Kurs|Wetter/i;
export function stopAllMics(label = '') {
  if (label && QUIET.test(label)) return;
  try { window.dispatchEvent(new Event(MIC_STOP)); } catch {} }
// Erkennung wirklich beenden: erst stop (gibt das Mikro frei), dann abort (keine späten Ergebnisse mehr)
export function killRec(rec) {
  if (!rec) return;
  rec.onresult = null; rec.onend = null; rec.onerror = null; rec.onstart = null;
  try { rec.stop(); } catch {}
  try { rec.abort(); } catch {}
}

export function useDictation(text, setText, lang = 'de-DE') {
  const [on, setOn] = useState(false);
  const [error, setError] = useState(null);
  const ref = useRef({ rec: null, want: false, until: 0, base: '' });
  const textRef = useRef(text);
  textRef.current = text;

  const begin = () => {
    const st = ref.current;
    try {
      st.rec?.abort?.();
    } catch {}
    const rec = new SR();
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = true;
    st.base = textRef.current.trim() ? textRef.current.trim() + ' ' : '';
    rec.onresult = (e) => {
      let said = '';
      for (let i = 0; i < e.results.length; i++) said += e.results[i][0].transcript;
      if (st.rec !== rec) return;
      st.retries = 0;
      setText(st.base + said);
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        // v1.48: abgelehnter automatischer Neustart (nach einer Pause) → noch zweimal kurz versuchen statt auszugehen
        if (st.want && st.auto && (st.retries = (st.retries || 0) + 1) <= 2) return;
        st.want = false;
        setError('Mikrofon nicht erlaubt – nutze das Mikrofon der Tastatur');
      }
    };
    rec.onend = () => {
      if (st.rec !== rec) return;
      if (st.want && Date.now() < st.until) {
        st.auto = true;
        setTimeout(() => st.want && st.rec === rec && begin(), st.retries ? 450 : 150);
        return;
      }
      st.want = false;
      setOn(false);
    };
    st.rec = rec;
    try {
      rec.start();
      setOn(true);
    } catch {
      setOn(false);
    }
  };

  const start = () => {
    setError(null);
    if (!SR) {
      setError('Hier nicht verfügbar – nutze das Mikrofon der Tastatur');
      return;
    }
    ref.current.want = true;
    ref.current.auto = false;
    ref.current.retries = 0;
    ref.current.until = Date.now() + 10 * 60 * 1000;
    begin();
  };
  // Stopp: Erkennung sofort abhängen, damit verspätete Ergebnisse den (inzwischen gesendeten/geleerten) Text nicht wieder füllen
  const stop = (external = false) => {
    const st = ref.current;
    st.want = false;
    st.ext = external === true;
    const rec = st.rec;
    st.rec = null;
    killRec(rec);
    setOn(false);
  };
  useEffect(() => {
    const onStop = () => { if (ref.current.rec || ref.current.want) stop(true); };
    window.addEventListener(MIC_STOP, onStop);
    return () => {
      window.removeEventListener(MIC_STOP, onStop);
      ref.current.want = false;
      killRec(ref.current.rec);
      ref.current.rec = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // stoppedByApp(): true, wenn das Mikro wegen einer gestarteten KI-Anfrage beendet wurde (nicht per Tipp)
  return { on, start, stop: () => stop(false), toggle: () => (on ? stop(false) : start()), error, stoppedByApp: () => !!ref.current.ext };
}
