import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export function loadDariusPolicy(root='prompts') {
  const personality=readFileSync(join(root,'darius-personality.md'),'utf8').trim();
  const policy=readFileSync(join(root,'darius-policy.md'),'utf8').trim();
  return `${personality}\n\n${policy}`;
}
