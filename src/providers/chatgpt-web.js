import { createCommandProvider } from './command.js';

// Adaptador deliberadamente opcional: não lê cookies, perfis ou tokens do navegador.
// Só é habilitado quando o administrador fornece um comando local explícito.
export function createChatgptWebProvider({command=process.env.CHATGPT_WEB_COMMAND}={}) {
  return createCommandProvider({name:'chatgpt-web',command});
}
