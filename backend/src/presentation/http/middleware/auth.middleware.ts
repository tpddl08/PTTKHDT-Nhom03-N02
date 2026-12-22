import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { currentUser } from '../../../application/services/nguoi-dung.service.js';
import { AppError } from '../../../application/app-error.js';

export interface AuthRequest extends Request { user?: Record<string, any> }
declare global { namespace Express { interface Request { user?: Record<string, any> } } }
export const asyncRoute=(fn:(req:AuthRequest,res:Response,next:NextFunction)=>unknown):RequestHandler=>(req,res,next)=>{
  try{Promise.resolve(fn(req as AuthRequest,res,next)).then(result=>{if(!res.headersSent)res.json(result??null)}).catch(next)}catch(error){next(error)}
};
export function authenticate(req:AuthRequest,_res:Response,next:NextFunction){
  try{
    const token=req.header('authorization')?.replace(/^Bearer\s+/i,'');
    if(!token)throw new AppError('Vui lòng đăng nhập',401);
    req.user=currentUser(token);next();
  }catch(error){next(error)}
}
export function allowRoles(...roles:string[]):RequestHandler{return (req,_res,next)=>{
  const user=(req as AuthRequest).user;
  if(!user||!roles.includes(user.loaiNguoiDung)){next(new AppError('Bạn không có quyền thực hiện thao tác này',403));return;}
  next();
}}
