import 'reflect-metadata'
import { RecordsController } from './records.js'
import { Controller, Get, HttpException, Module, type ArgumentsHost } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import type { Request, Response, NextFunction } from 'express'
import helmet from 'helmet'
import { ZodError } from 'zod'
import { Prisma } from '@prisma/client'
import { db } from './db.js'
import { AuthController } from './auth.js'
import { UsersController, DirectoryController } from './admin.js'

@Controller('health')
class Health {
  @Get()
  async health() {
    await db.branch.count()
    return {ok:true}
  }
}

@Module({controllers:[RecordsController, Health, AuthController, UsersController, DirectoryController]})
class AppModule {}

async function start() {
  const origin = process.env.APP_ORIGIN
  if (!process.env.DATABASE_URL || !origin || (process.env.NODE_ENV === 'production' && !origin.startsWith('https://'))) throw Error()
  const app = await NestFactory.create<NestExpressApplication>(AppModule,{logger:false})
  app.setGlobalPrefix('api')
  app.use(helmet())
  app.use((req:Request,res:Response,next:NextFunction)=>{
    res.set('Cache-Control','no-store')
    if (req.method !== 'GET' && (req.headers.origin !== origin || req.get('X-CRM') !== '1' || !req.is('application/json'))) {
      res.status(403).json({message:'Запрос отклонён'})
      return
    }
    next()
  })
  app.useGlobalFilters({catch(err:unknown,host:ArgumentsHost){
    const status = err instanceof HttpException ? err.getStatus() : err instanceof ZodError ? 400 :
      err instanceof Prisma.PrismaClientKnownRequestError && ['P2002','P2025','P2034'].includes(err.code) ? 409 : 503
    const messages:Record<number,string> = {400:'Проверьте введённые данные',401:'Требуется вход',
      403:'Недостаточно прав',404:'Запись недоступна',409:'Конфликт данных. Обновите страницу и проверьте запись.',
      429:'Слишком много попыток. Подождите минуту.'}
    host.switchToHttp().getResponse<Response>().status(status).json({message:messages[status] ?? 'Сервис временно недоступен'})
  }})
  await app.listen(Number(process.env.PORT ?? 3000),process.env.NODE_ENV==='test'?'127.0.0.1':'0.0.0.0')
}
start().catch(()=>{ console.error('Ошибка запуска API. Проверьте конфигурацию.'); process.exitCode=1 })
