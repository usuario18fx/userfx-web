import { NextRequest } from 'next/server';
import { createHash } from 'node:crypto';
import Redis from 'ioredis';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const TTL = 65;
const headers = { 'Cache-Control': 'private, no-store', 'Vary': 'Cookie', 'X-Content-Type-Options': 'nosniff' };
const reply = (body: unknown, status = 200) => Response.json(body, {status, headers});
let redis: Redis | undefined;
function db() {
  if (!process.env.REDIS_URL) throw new Error('Redis unavailable');
  if (!redis) {
    redis = new Redis(process.env.REDIS_URL, {maxRetriesPerRequest: 1, connectTimeout: 4000, commandTimeout: 5000, lazyConnect: false});
    redis.on('error', () => {});
  }
  return redis;
}
function trusted(req: NextRequest) {
  const u = new URL(req.url);
  const hosts = new Set(['user18fx.com','www.user18fx.com','userfx-web.vercel.app',process.env.VERCEL_URL,process.env.VERCEL_PROJECT_PRODUCTION_URL,process.env.NOVA_ALLOWED_HOST].filter(Boolean));
  return (process.env.NODE_ENV !== 'production' && ['localhost','127.0.0.1','[::1]'].includes(u.hostname)) || (u.protocol === 'https:' && hosts.has(u.hostname));
}
async function account(req: NextRequest) {
  const r = await fetch(new URL('/api/access-session',req.url), {headers:{Accept:'application/json',Cookie:req.headers.get('cookie') || ''},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(7000)});
  if (r.status === 401 || r.status === 403) return null;
  if (!r.ok) throw new Error('Session unavailable');
  const a = await r.json();
  if (a.authenticated !== true || typeof a.accountId !== 'string' || !a.accountId) return null;
  const id = createHash('sha256').update('fx-meeting-v1:'+a.accountId).digest('hex').slice(0,32);
  const handle = a.accessMode === 'telegram_identity' && typeof a.telegramUsername === 'string' && /^@?[A-Za-z0-9_]{5,32}$/.test(a.telegramUsername) ? '@'+a.telegramUsername.replace(/^@/,'') : '';
  return {id,name:handle || 'FX '+id.slice(0,6).toUpperCase(),handle};
}
async function handle(req: NextRequest, write: boolean) {
  if (!trusted(req)) return reply({ok:false},403);
  if (write && req.headers.get('origin') !== new URL(req.url).origin) return reply({ok:false},403);
  try {
    const a = await account(req);
    if (!a) return reply({ok:false},401);
    const d = db();
    const ns = (process.env.CODE_ENGINE_NAMESPACE || 'userfx:vault')+':nova-presence:v1:'+(process.env.NODE_ENV==='production'?'prod':'dev');
    const index=ns+':index', key=ns+':user:'+a.id;
    const now=Date.now();
    if(write) {
      const b=await req.json();
      if(typeof b?.visible!=='boolean') return reply({ok:false},400);
      if(b.visible) {
        // Only verified server identity is published; never client profile or media.
        const t = await d.multi().set(key,JSON.stringify(a),'EX',TTL).zadd(index,now+TTL*1000,a.id).zremrangebyscore(index,'-inf',now).exec();
        if(!t || t.some(([err])=>err)) throw new Error('Presence write failed');
      } else {
        const t = await d.multi().del(key).zrem(index,a.id).exec();
        if(!t || t.some(([err])=>err)) throw new Error('Presence delete failed');
      }
    }
    const ids=await d.zrevrangebyscore(index,'+inf',now+1,'LIMIT',0,200);
    const values=ids.length?await d.mget(...ids.map(id=>ns+':user:'+id)):[];
    const users=values.flatMap(raw=>{try{const u=JSON.parse(raw||'null');return u&&typeof u.id==='string'&&typeof u.name==='string'&&typeof u.handle==='string'?[{id:u.id,name:u.name,handle:u.handle}]:[];}catch{return [];}});
    return reply({ok:true,selfId:a.id,users,ttl:TTL,limit:200});
  } catch { return reply({ok:false,error:'Presence unavailable'},503); }
}
export function GET(req: NextRequest) {return handle(req,false);}
export function POST(req: NextRequest) {return handle(req,true);}
