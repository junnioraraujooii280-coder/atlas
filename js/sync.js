import {getSupabaseClient,currentSession} from './supabase.js';
import {pendingOutbox,clearOutbox,getRecord,saveConflict,allRecords,applyRemoteRecord,getSetting,setSetting} from './db.js';
const PRIVATE_SECTIONS=['diario','saude','espiritualidade','desenvolvimento'];
let activeSync=null;
export async function syncNow(){
 if(activeSync)return activeSync;
 activeSync=(async()=>{
 if(!navigator.onLine)throw new Error('Sem conexão. As alterações permanecem na fila local.');
 const client=await getSupabaseClient();if(!client)throw new Error('Configure o Supabase antes de sincronizar.');
 const session=await currentSession();if(!session?.user?.id)throw new Error('Entre na sua conta antes de sincronizar.');
 let pushed=0,pulled=0,conflicts=0,errors=[],vaultCompatible=true;
 try{const localVault=await getSetting('cryptoVault');const {data:remoteVault,error:vaultReadError}=await client.from('user_vaults').select('envelope,revision,updated_at').eq('owner_id',session.user.id).maybeSingle();if(vaultReadError)throw vaultReadError;if(localVault&&!remoteVault){const {error}=await client.from('user_vaults').insert({owner_id:session.user.id,envelope:localVault,revision:1});if(error)throw error;}else if(!localVault&&remoteVault){await setSetting('cryptoVault',remoteVault.envelope);}else if(!localVault&&!remoteVault){vaultCompatible=false;}else if(localVault&&remoteVault&&JSON.stringify(localVault)!==JSON.stringify(remoteVault.envelope)){if(localVault.createdAt===remoteVault.envelope.createdAt&&localVault.updatedAt&&localVault.updatedAt>(remoteVault.envelope.updatedAt||'')){const {data,error}=await client.from('user_vaults').update({envelope:localVault,revision:Number(remoteVault.revision)+1,updated_at:new Date().toISOString()}).eq('owner_id',session.user.id).eq('revision',remoteVault.revision).select('revision').maybeSingle();if(error)throw error;if(!data)throw new Error('O cofre foi alterado em outro dispositivo durante a sincronização.');}else if(localVault.createdAt===remoteVault.envelope.createdAt){await setSetting('cryptoVault',remoteVault.envelope);}else{vaultCompatible=false;errors.push('Há cofres diferentes vinculados à mesma conta. Não foram mesclados automaticamente. Use o mesmo cofre/chave de recuperação nos dispositivos.');}}}catch(e){vaultCompatible=false;errors.push('Cofre remoto: '+(e.message||String(e)));}
 for(const item of await pendingOutbox()){
  try{
   const local=await getRecord(item.id);if(!local){await clearOutbox(item.id);continue;}
   if(local.environment==='planner'&&PRIVATE_SECTIONS.includes(local.section)&&(!vaultCompatible||!await getSetting('cryptoVault')))throw new Error('Cofre não está sincronizado/compatível; conteúdo privado não será enviado.');
   if(local.environment==='planner'&&PRIVATE_SECTIONS.includes(local.section)&&(!local.encrypted||!local.privateEnvelope))throw new Error('Registro privado legado sem criptografia: migre-o pelo Cofre antes de sincronizar.');
   const {data:remote,error:readError}=await client.from('user_records').select('id,revision,payload,deleted_at').eq('id',item.id).maybeSingle();if(readError)throw readError;
   if(!remote){if(local.remoteRevision){await saveConflict({id:item.id,local,remote:{revision:0,payload:null},createdAt:new Date().toISOString(),kind:'remote-missing'});conflicts++;continue;}
    const {error}=await client.from('user_records').insert({id:local.id,owner_id:session.user.id,environment:local.environment,record_type:local.section,payload:local,encrypted:Boolean(local.privateEnvelope),schema_version:local.schemaVersion||1,revision:1,client_updated_at:local.updatedAt,deleted_at:local.deletedAt||null});if(error)throw error;local.remoteRevision=1;await applyRemoteRecord(local,1);await clearOutbox(item.id);pushed++;continue;
   }
   if(Number(remote.revision)!==Number(local.remoteRevision||0)){
    await saveConflict({id:item.id,local,remote,createdAt:new Date().toISOString(),kind:'revision-mismatch'});conflicts++;continue;
   }
   const nextRevision=Number(remote.revision)+1;
   const {data,error}=await client.from('user_records').update({environment:local.environment,record_type:local.section,payload:local,encrypted:Boolean(local.privateEnvelope),schema_version:local.schemaVersion||1,revision:nextRevision,client_updated_at:local.updatedAt,deleted_at:local.deletedAt||null}).eq('id',item.id).eq('owner_id',session.user.id).eq('revision',remote.revision).select('revision').maybeSingle();
   if(error)throw error;if(!data){const {data:latest}=await client.from('user_records').select('id,revision,payload,deleted_at').eq('id',item.id).maybeSingle();await saveConflict({id:item.id,local,remote:latest||remote,createdAt:new Date().toISOString(),kind:'concurrent-update'});conflicts++;continue;}
   await applyRemoteRecord({...local,remoteRevision:data.revision},data.revision);await clearOutbox(item.id);pushed++;
  }catch(e){errors.push(e.message||String(e));}
 }
 const last=await getSetting('lastSyncAt');let remoteRows=[],offset=0,pullFailed=false;
 while(true){let query=client.from('user_records').select('id,revision,payload,updated_at,environment,record_type,encrypted,deleted_at').order('updated_at',{ascending:true}).order('id',{ascending:true}).range(offset,offset+499);const {data,error}=await query;if(error){errors.push(error.message);pullFailed=true;break;}remoteRows.push(...(data||[]));if(!data||data.length<500)break;offset+=500;}
 if(!pullFailed){const localRows=await allRecords(null,{includeDeleted:true});const localMap=new Map(localRows.map(r=>[r.id,r]));const dirty=new Set((await pendingOutbox()).map(x=>x.id));
  for(const row of remoteRows){if(row.environment==='planner'&&PRIVATE_SECTIONS.includes(row.record_type)&&(!vaultCompatible||!row.encrypted||!row.payload?.privateEnvelope)){errors.push('Registro privado remoto sem envelope criptográfico foi bloqueado.');continue;}const local=localMap.get(row.id);if(local&&dirty.has(row.id))continue;if(!local||Number(row.revision)>Number(local.remoteRevision||0)){await applyRemoteRecord(row.payload,row.revision);pulled++;}}
 }
 await setSetting('lastSyncAt',new Date().toISOString());return{pushed,pulled,conflicts,errors,last};
 })();try{return await activeSync;}finally{activeSync=null;}
}
