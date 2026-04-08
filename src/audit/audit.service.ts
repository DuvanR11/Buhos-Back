import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SubmitAuditDto } from './dto/submit-audit.dto';
import { ReviewAuditDto } from './dto/review-audit.dto';
import { TaskStatus } from '@prisma/client';
import { startOfDay, differenceInDays } from 'date-fns';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  // 1. El usuario envía su evidencia
  async submitTask(userId: string, data: SubmitAuditDto) {
    // Verificar si el usuario ya envió esta tarea antes
    const existingAudit = await this.prisma.taskAudit.findUnique({
      where: {
        taskId_userId_platform: { 
          taskId: data.taskId, 
          userId, 
          platform: data.platform 
        },
      },
    });

    if (existingAudit) {
      throw new ConflictException(`Ya enviaste evidencia para esta misión en ${data.platform}`);
    }

    // Crear el registro en estado PENDING
    return this.prisma.taskAudit.create({
      data: {
        taskId: data.taskId,
        userId: userId,
        platform: data.platform,
        evidenceUrl: data.evidenceUrl,
        status: TaskStatus.PENDING,
      },
    });
  }

  // 2. El Admin pide la lista de tareas pendientes por revisar
  // 2. El Admin pide la lista de tareas pendientes por revisar
  async getPendingAudits() {
    // Obtenemos las auditorías pendientes y adjuntamos el historial completo del usuario
    const pendingAudits = await this.prisma.taskAudit.findMany({
      where: { status: TaskStatus.PENDING },
      include: {
        user: { 
          select: { 
            email: true,
            // Traemos el historial para calcular el Trust Score
            taskAudits: { select: { status: true } }
          } 
        },
        task: { select: { title: true, rewardPoints: true, platforms: true } },
      },
      orderBy: { createdAt: 'asc' }, // Las más antiguas primero
    });

    // Mapeamos los resultados para calcular el Trust Score sin enviar datos pesados al frontend
    return pendingAudits.map(audit => {
      const userHistory = audit.user.taskAudits;
      
      const approved = userHistory.filter(a => a.status === 'APPROVED').length;
      const rejected = userHistory.filter(a => a.status === 'REJECTED').length;
      const totalResolved = approved + rejected;

      // Si no tiene historial resuelto, confiaremos en él al 100% por ser nuevo
      const trustScore = totalResolved > 0 ? Math.round((approved / totalResolved) * 100) : 100;

      // Limpiamos el array crudo para que la API responda rápido
      const { taskAudits, ...userWithoutHistory } = audit.user;

      return {
        ...audit,
        user: {
          ...userWithoutHistory,
          trustScore,
          history: { approved, rejected, totalResolved }
        }
      };
    });
  }

  // 3. El Admin aprueba o rechaza
  async reviewAudit(auditId: string, data: ReviewAuditDto) {
    const audit = await this.prisma.taskAudit.findUnique({
      where: { id: auditId },
      include: { task: true },
    });

    if (!audit) throw new NotFoundException('Auditoría no encontrada');
    if (audit.status !== TaskStatus.PENDING) throw new ConflictException('Esta tarea ya fue auditada');

    // Si se rechaza, solo actualizamos el estado
    if (data.status === TaskStatus.REJECTED) {
      return this.prisma.taskAudit.update({
        where: { id: auditId },
        data: { status: data.status, adminNotes: data.adminNotes },
      });
    }

    // Si se aprueba, usamos una TRANSACCIÓN: Actualizamos estado, sumamos puntos y verificamos referidos
    if (data.status === TaskStatus.APPROVED) {
      return this.prisma.$transaction(async (prismaClient) => {
      
        // 1. Obtener datos actuales del usuario
        const user = await prismaClient.user.findUnique({ where: { id: audit.userId } });
        
        if (!user) {
          throw new NotFoundException('El usuario ya no existe en la base de datos');
        }

        const now = new Date();
        const lastUpdate = user.lastStreakUpdate ? startOfDay(user.lastStreakUpdate) : null;
        const today = startOfDay(now);

        let newStreak = user.streakCount;

        if (!lastUpdate) {
          // Primera vez que hace una tarea
          newStreak = 1;
        } else {
          const diff = differenceInDays(today, lastUpdate);

          if (diff === 1) {
            // Es el día siguiente exacto: ¡Aumenta la racha!
            newStreak += 1;
          } else if (diff > 1) {
            // Pasó más de un día: Se rompió la racha, vuelve a 1
            newStreak = 1;
          }
          // Si diff === 0, ya hizo una tarea hoy, la racha se mantiene igual
        }

        // 2. Actualizar auditoría
        const updatedAudit = await prismaClient.taskAudit.update({
          where: { id: auditId },
          data: { status: data.status, adminNotes: data.adminNotes },
        });

        // 3. Actualizar Usuario: Puntos + Racha
        await prismaClient.user.update({
          where: { id: audit.userId },
          data: { 
            totalScore: { increment: audit.task.rewardPoints },
            streakCount: newStreak,
            lastStreakUpdate: now
          },
        });

        // 4. --- LÓGICA DE BONO DE REFERIDO ---
        // Contamos cuántas tareas aprobadas tiene este usuario en total
        const approvedTasksCount = await prismaClient.taskAudit.count({
          where: { userId: audit.userId, status: TaskStatus.APPROVED }
        });

        // Si esta es exactamente su PRIMERA tarea aprobada y fue invitado por alguien
        if (approvedTasksCount === 1 && user.referredById) {
          const BONUS_POINTS = 200; // Puntos para ambos

          // 4.a Darle el bono al usuario nuevo
          await prismaClient.user.update({
            where: { id: user.id },
            data: { totalScore: { increment: BONUS_POINTS } }
          });

          // 4.b Darle el bono al usuario que lo invitó
          await prismaClient.user.update({
            where: { id: user.referredById },
            data: { totalScore: { increment: BONUS_POINTS } }
          });
        }

        return updatedAudit;
      });
    }
  }
}