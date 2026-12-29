import { getSetting, setSetting } from "./db.js";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

let clientPromise = null;

export async function configureSupabase(url, anonKey) {
  if (!url || !anonKey) throw new Error("Informe a URL e a chave pública do Supabase.");
  const parsed = new URL(url);
  if (parsed.protocol !== "https:") throw new Error("A URL do Supabase precisa usar HTTPS.");
  await setSetting("supabase", { url: parsed.origin, anonKey });
  clientPromise = null;
}

export async function getSupabaseClient() {
  if (clientPromise) return clientPromise;
  clientPromise = (async () => {
    // Configuração embutida no pacote: todos os visitantes usam o mesmo projeto,
    // sem precisar copiar chaves para o navegador. O fallback local mantém compatibilidade
    // com instalações antigas que já salvaram a configuração no IndexedDB.
    const localConfig = await getSetting("supabase");
    const url = SUPABASE_URL.startsWith("https://") ? SUPABASE_URL : localConfig?.url;
    const anonKey = SUPABASE_ANON_KEY.startsWith("eyJ") || SUPABASE_ANON_KEY.startsWith("sb_publishable_")
      ? SUPABASE_ANON_KEY : localConfig?.anonKey;
    if (!url || !anonKey) return null;
    const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
    return createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
  })();
  return clientPromise;
}

export async function signIn(email, password) {
  const client = await getSupabaseClient();
  if (!client) throw new Error("A conexão do Universo ainda não foi configurada pelo responsável pelo site.");
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const client = await getSupabaseClient();
  if (!client) return;
  const { error } = await client.auth.signOut();
  if (error) throw error;
}

export async function currentSession() {
  const client = await getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function requestPasswordReset(email, redirectTo = location.origin) {
  const client = await getSupabaseClient();
  if (!client) throw new Error("Configure o Supabase em Configurações antes de solicitar a recuperação.");
  const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) throw error;
}

export async function updatePassword(newPassword) {
  const client = await getSupabaseClient();
  if (!client) throw new Error("Configure o Supabase em Configurações.");
  const { data, error } = await client.auth.updateUser({ password: newPassword });
  if (error) throw error;
  return data;
}
