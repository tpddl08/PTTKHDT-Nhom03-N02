import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { database } from '../../infrastructure/database/sqlite-database.js';
import { refreshClock } from '../../application/services/bo-dem-gio.service.js';
import { router } from './routes.js';
import express, { type ErrorRequestHandler } from 'express';

export const app=express();
app.disable('x-powered-by');
app.use(express.json({limit:'1mb'}));
app.use((req,res,next)=>{
  res.setHeader('Access-Control-Allow-Origin','http://127.0.0.1:5173');
  res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods','GET, POST, PUT, PATCH, DELETE, OPTIONS');
  if(req.method==='OPTIONS'){res.sendStatus(204);return;}
  next();
});
app.use('/api',router);
const distDir = join(process.cwd(), 'dist');
if (existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(join(distDir, 'index.html'));
  });
}
app.use(((error,req,res,next)=>{
  const status=Number(error.status)||500;
  if(status>=500)console.error(error);
  res.status(status).json({error:status===500?'Đã xảy ra lỗi máy chủ':error.message||'Yêu cầu không hợp lệ'});
}) as ErrorRequestHandler);
export function startServer(){
  refreshClock();
  const timer=setInterval(refreshClock,10000);timer.unref();
  const port=Number(process.env.PORT||8000),host=process.env.HOST||'127.0.0.1';
  const server=app.listen(port,host,()=>console.log(`API đang chạy tại http://${host}:${port}`));
  const close=()=>{clearInterval(timer);server.close(()=>{database.close();process.exit(0)});};
  process.once('SIGINT',close);process.once('SIGTERM',close);
}
