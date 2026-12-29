// Cofre criptográfico local — AES-GCM + derivação PBKDF2.
// A chave de dados permanece apenas em memória durante a sessão desbloqueada.
import { getSetting, setSetting } from "./db.js";

const ITERATIONS = 310_000;
const encoder = new TextEncoder();
let dataKey = null;
let dataKeyRaw = null;

function toBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function fromBase64(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}
function randomBytes(length) { return crypto.getRandomValues(new Uint8Array(length)); }
async function deriveWrappingKey(secret, salt) {
  const material = await crypto.subtle.importKey("raw", encoder.encode(secret), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function wrap(rawKey, wrappingKey) {
  const iv = randomBytes(12);
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: encoder.encode("universo-2027:v1") }, wrappingKey, rawKey);
  return { iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(ciphertext)) };
}
async function unwrap(envelope, wrappingKey) {
  const raw = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(envelope.iv), additionalData: encoder.encode("universo-2027:v1") }, wrappingKey, fromBase64(envelope.ciphertext));
  return new Uint8Array(raw);
}

export async function createVault(passphrase) {
  if (typeof passphrase !== "string" || passphrase.length < 12) throw new Error("Use uma frase-senha com pelo menos 12 caracteres.");
  if (await getSetting("cryptoVault")) throw new Error("Já existe um cofre neste dispositivo. Use desbloquear ou a recuperação.");
  const rawDataKey = randomBytes(32);
  const recoveryBytes = randomBytes(32);
  const recoveryKey = toBase64(recoveryBytes);
  const passSalt = randomBytes(16);
  const recoverySalt = randomBytes(16);
  const passKey = await deriveWrappingKey(passphrase, passSalt);
  const recoveryWrappingKey = await deriveWrappingKey(recoveryKey, recoverySalt);
  const metadata = {
    version: 1,
    kdf: "PBKDF2-SHA-256",
    iterations: ITERATIONS,
    cipher: "AES-256-GCM",
    passSalt: toBase64(passSalt),
    passWrappedKey: await wrap(rawDataKey, passKey),
    recoverySalt: toBase64(recoverySalt),
    recoveryWrappedKey: await wrap(rawDataKey, recoveryWrappingKey),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  await setSetting("cryptoVault", metadata);
  if(typeof window!=="undefined")window.dispatchEvent(new CustomEvent("universo-record-change"));
  dataKeyRaw = new Uint8Array(rawDataKey);
  dataKey = await crypto.subtle.importKey("raw", dataKeyRaw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  return { recoveryKey, metadata: { version: metadata.version, cipher: metadata.cipher, kdf: metadata.kdf } };
}

export async function unlockVault(passphrase) {
  const metadata = await getSetting("cryptoVault");
  if (!metadata) throw new Error("Nenhum cofre foi criado neste dispositivo.");
  const key = await deriveWrappingKey(passphrase, fromBase64(metadata.passSalt));
  try { dataKeyRaw = await unwrap(metadata.passWrappedKey, key); dataKey = await crypto.subtle.importKey("raw", dataKeyRaw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]); return true; }
  catch { throw new Error("Frase-senha incorreta ou dados do cofre danificados."); }
}

export async function recoverVault(recoveryKey) {
  const metadata = await getSetting("cryptoVault");
  if (!metadata) throw new Error("Nenhum cofre foi criado neste dispositivo.");
  const key = await deriveWrappingKey(recoveryKey.trim(), fromBase64(metadata.recoverySalt));
  try { dataKeyRaw = await unwrap(metadata.recoveryWrappedKey, key); dataKey = await crypto.subtle.importKey("raw", dataKeyRaw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]); return true; }
  catch { throw new Error("Chave de recuperação inválida ou cofre danificado."); }
}

export async function encryptPrivateValue(value, context = "planner-private") {
  if (!dataKey) throw new Error("O cofre está bloqueado.");
  const iv = randomBytes(12);
  const aad = encoder.encode(`universo-2027:v1:${context}`);
  const plaintext = encoder.encode(JSON.stringify(value));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: aad }, dataKey, plaintext);
  return { algorithm: "AES-256-GCM", version: 1, context, iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(ciphertext)) };
}

export async function decryptPrivateValue(envelope, expectedContext = null) {
  if (!dataKey) throw new Error("O cofre está bloqueado.");
  if (envelope?.algorithm !== "AES-256-GCM" || envelope.version !== 1 || !envelope.context) throw new Error("Envelope criptográfico incompatível.");
  if (expectedContext && envelope.context !== expectedContext) throw new Error("O registro não corresponde ao contexto criptográfico esperado.");
  const aad = encoder.encode(`universo-2027:v1:${envelope.context}`);
  const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(envelope.iv), additionalData: aad }, dataKey, fromBase64(envelope.ciphertext));
  return JSON.parse(new TextDecoder().decode(plaintext));
}

export async function vaultStatus() {
  const metadata = await getSetting("cryptoVault");
  return { exists: Boolean(metadata), unlocked: Boolean(dataKey), version: metadata?.version ?? null, cipher: metadata?.cipher ?? null };
}
export function lockVault() { dataKey = null; dataKeyRaw = null; }

export async function changeVaultPassphrase(newPassphrase){
 if(!dataKey)throw new Error('Desbloqueie o cofre antes de trocar a frase-senha.');
 if(typeof newPassphrase!=='string'||newPassphrase.length<12)throw new Error('Use uma frase-senha com pelo menos 12 caracteres.');
 const metadata=await getSetting('cryptoVault');if(!metadata)throw new Error('Cofre não encontrado.');
 if(!dataKeyRaw)throw new Error('A chave do cofre não está disponível nesta sessão.');const salt=randomBytes(16);const wrapping=await deriveWrappingKey(newPassphrase,salt);
 metadata.passSalt=toBase64(salt);metadata.passWrappedKey=await wrap(dataKeyRaw,wrapping);metadata.updatedAt=new Date().toISOString();
 await setSetting('cryptoVault',metadata);return true;
}
