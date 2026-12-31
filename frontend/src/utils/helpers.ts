/**
 * Pronuncia un texto en inglés usando Web Speech API del navegador.
 */
export function speakEnglish(text: string, rate = 0.92): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const clean = text.replace(/\(up\)/gi, 'up').replace(/\s*\/\s*/g, ', ').trim();
  if (!clean) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.lang = 'en-US';
  utterance.rate = rate;
  window.speechSynthesis.speak(utterance);
}

/**
 * Comprime y redimensiona una imagen subida para guardarla de forma ligera.
 */
export function compressImageFile(file: File, maxWidth = 720, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Archivo de imagen no válido'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Normaliza respuestas de usuario para comparar verbos en presente, pasado y presente perfecto.
 * Soporta variantes como "was / were", "wake (up)", "have written" / "written", etc.
 */
export function isVerbAnswerMatch(userInput: string, expected: string): boolean {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[()]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  const stripAux = (s: string) => s.replace(/^(?:have|has)\s+/i, '').trim();

  const answer = norm(userInput);
  if (!answer) return false;
  const answerCore = stripAux(answer);

  const fullExpected = norm(expected);
  if (answer === fullExpected) return true;
  if (answerCore && answerCore === stripAux(fullExpected)) return true;

  // Aceptar si el esperado tiene opciones separadas por "/" (ej. "Was / Were" o "Have gotten / got")
  const alternatives = expected.split('/').map((part) => norm(part));
  if (alternatives.includes(answer)) return true;
  if (answerCore && alternatives.some((alt) => stripAux(alt) === answerCore)) return true;

  // Aceptar sin la partícula opcional entre paréntesis (ej. "wake" para "Wake (up)")
  const withoutParens = norm(expected.replace(/\([^)]*\)/g, ''));
  if (withoutParens && (answer === withoutParens || answerCore === stripAux(withoutParens))) {
    return true;
  }

  return false;
}

/**
 * Divide un texto en fragmentos para resaltar las apariciones del verbo (presente, pasado o presente perfecto).
 */
export function splitHighlightedText(
  text: string,
  presentForm: string,
  pastForm: string,
  presentPerfectForm = ''
): Array<{ text: string; highlight: boolean }> {
  if (!text.trim()) return [];

  const perfectTokens = presentPerfectForm
    ? [
        ...presentPerfectForm.split('/'),
        ...presentPerfectForm.replace(/^(?:have|has)\s+/i, '').split('/'),
        presentPerfectForm.replace(/\([^)]*\)/g, ''),
        presentPerfectForm.replace(/^(?:have|has)\s+/i, '').replace(/\([^)]*\)/g, ''),
      ]
    : [];

  const rawTokens = [
    ...presentForm.split('/'),
    ...pastForm.split('/'),
    presentForm.replace(/\([^)]*\)/g, ''),
    pastForm.replace(/\([^)]*\)/g, ''),
    ...perfectTokens,
  ]
    .map((t) => t.replace(/[()]/g, '').trim())
    .filter((t) => t.length >= 2);

  const uniqueTokens = Array.from(new Set(rawTokens)).sort((a, b) => b.length - a.length);
  if (uniqueTokens.length === 0) return [{ text, highlight: false }];

  const escaped = uniqueTokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`\\b(${escaped.join('|')})\\b`, 'gi');

  const parts: Array<{ text: string; highlight: boolean }> = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ text: text.slice(lastIndex, match.index), highlight: false });
    }
    parts.push({ text: match[0], highlight: true });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex), highlight: false });
  }

  return parts.length > 0 ? parts : [{ text, highlight: false }];
}

/**
 * Reemplaza las apariciones del verbo (presente, pasado o presente perfecto) por un espacio en blanco
 * para mostrar la oración como pista contextual debajo de la imagen sin revelar la respuesta.
 */
export function maskVerbInText(
  text: string,
  presentForm: string,
  pastForm: string,
  presentPerfectForm = ''
): Array<{ text: string; blank: boolean }> {
  const parts = splitHighlightedText(text, presentForm, pastForm, presentPerfectForm);
  return parts.map((p) => (p.highlight ? { text: '_____', blank: true } : { text: p.text, blank: false }));
}
