const wordBoundary = String.raw`[^\p{L}\p{N}_]`;
const activationPattern = new RegExp(String.raw`(?:^|${wordBoundary})darius(?=$|${wordBoundary})`, 'iu');
const stopPattern = /^\s*(?:darius[\s,.:;-]*)?(?:parar|encerrar|sair)\s*[.!?]*\s*$/iu;

export function hasActivation(text='',word='Darius') { if(word==='Darius') return activationPattern.test(String(text).normalize('NFKC')); const safe=String(word).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); return new RegExp(String.raw`(?:^|${wordBoundary})${safe}(?=$|${wordBoundary})`,'iu').test(String(text).normalize('NFKC')); }
export function isStopCommand(text='') { return stopPattern.test(String(text).normalize('NFKC')); }
