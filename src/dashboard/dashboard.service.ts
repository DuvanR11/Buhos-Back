import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TaskStatus } from '@prisma/client';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  // 1. Obtener el Top 10 de usuarios con más puntos
  // Agrega esto en tu DashboardService
  async getLeaderboard(limit: number = 10) {
    const topUsers = await this.prisma.user.findMany({
      where: { totalScore: { gt: 0 } }, // Solo usuarios con puntos
      orderBy: { totalScore: 'desc' },
      take: limit,
      select: {
        id: true,
        email: true,
        totalScore: true,
        streakCount: true,
      }
    });

    // Mapeamos los datos para proteger el email completo y asignar la posición
    return topUsers.map((user, index) => ({
      rank: index + 1,
      username: user.email.split('@')[0], // duvan@buhos.com -> duvan
      score: user.totalScore,
      streak: user.streakCount
    }));
  }

  // 2. Obtener las estadísticas personales de un usuario
  async getUserStats(userId: string) {
    // Obtenemos los puntos actuales
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { totalScore: true },
    });

    // Contamos las tareas según su estado
    const pendingTasksCount = await this.prisma.taskAudit.count({
      where: { userId, status: TaskStatus.PENDING },
    });

    const approvedTasksCount = await this.prisma.taskAudit.count({
      where: { userId, status: TaskStatus.APPROVED },
    });

    const rejectedTasksCount = await this.prisma.taskAudit.count({
      where: { userId, status: TaskStatus.REJECTED },
    });

    return {
      currentScore: user?.totalScore || 0,
      tasks: {
        pending: pendingTasksCount,
        approved: approvedTasksCount,
        rejected: rejectedTasksCount,
      },
    };
  }

  // 3. (Para el Admin) Obtener un resumen global de la plataforma
  async getAdminOverview() {
    const totalUsers = await this.prisma.user.count({ where: { role: 'USER' } });
    const pendingAudits = await this.prisma.taskAudit.count({ where: { status: TaskStatus.PENDING } });
    const totalTasks = await this.prisma.task.count({ where: { isActive: true } });

    return {
      totalUsers,
      activeTasks: totalTasks,
      auditsRequiringAttention: pendingAudits,
    };
  }

  async getAnalytics() {
    // Traemos todas las auditorías con los datos de sus tareas
    const allAudits = await this.prisma.taskAudit.findMany({
      include: { task: true },
    });

    // 1. Rendimiento por Plataforma (ROI Detallado)
    const roiMap: Record<string, any> = {};

    allAudits.forEach(audit => {
      const platform = audit.platform;
      
      if (!roiMap[platform]) {
        roiMap[platform] = { 
          platform, 
          totalInteractions: 0, 
          approvedInteractions: 0, 
          pointsInvested: 0 
        };
      }

      roiMap[platform].totalInteractions += 1;

      if (audit.status === 'APPROVED') {
        roiMap[platform].approvedInteractions += 1;
        roiMap[platform].pointsInvested += audit.task.rewardPoints;
      }
    });

    // Calculamos el porcentaje de efectividad
    const platformROI = Object.values(roiMap).map(stat => ({
      ...stat,
      approvalRate: stat.totalInteractions > 0 
        ? Math.round((stat.approvedInteractions / stat.totalInteractions) * 100) 
        : 0
    })).sort((a, b) => b.pointsInvested - a.pointsInvested); // Ordenamos por mayor inversión

    // 2. Formatear para la gráfica de pastel (mantenemos la compatibilidad anterior)
    const platformStats = platformROI.map(stat => ({
      name: stat.platform,
      value: stat.totalInteractions
    }));

    // 3. Tasa de Aprobación Global
    const statusStatsRaw = await this.prisma.taskAudit.groupBy({
      by: ['status'],
      _count: { status: true },
    });
    const statusStats = statusStatsRaw.map(stat => ({
      name: stat.status,
      value: stat._count.status
    }));

    // 4. Actividad de los últimos 7 días
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentAudits = allAudits.filter(a => new Date(a.createdAt) >= sevenDaysAgo);

    const dailyActivity: Record<string, any> = {};
    recentAudits.forEach(audit => {
      const dateStr = audit.createdAt.toISOString().split('T')[0];
      if (!dailyActivity[dateStr]) {
        dailyActivity[dateStr] = { date: dateStr, APPROVED: 0, REJECTED: 0, PENDING: 0 };
      }
      dailyActivity[dateStr][audit.status] += 1;
    });

    return {
      platformStats,
      platformROI, // <-- Nueva data de ROI
      statusStats,
      dailyActivity: Object.values(dailyActivity).sort((a: any, b: any) => a.date.localeCompare(b.date))
    };
  }


  // Agrega esto al final de tu DashboardService
  async exportUsersToCSV() {
    // 1. Buscamos a todos los usuarios ordenados por puntos (Leaderboard)
    // También contamos cuántas tareas aprobadas tienen
    const users = await this.prisma.user.findMany({
      include: {
        _count: {
          select: { taskAudits: { where: { status: 'APPROVED' } } }
        }
      },
      orderBy: { totalScore: 'desc' }
    });

    // 2. Definimos las cabeceras del archivo Excel/CSV
    let csv = 'ID_Usuario,Correo_Electronico,Rol,Puntos_Totales,Racha_Diaria,Codigo_Referido,Misiones_Aprobadas,Fecha_Registro\n';

    // 3. Llenamos las filas con los datos
    users.forEach(user => {
      const date = user.createdAt.toISOString().split('T')[0];
      const referralCode = user.referralCode || 'Sin Codigo';
      
      // Concatenamos separando por comas y agregamos un salto de línea al final
      csv += `${user.id},${user.email},${user.role},${user.totalScore},${user.streakCount},${referralCode},${user._count.taskAudits},${date}\n`;
    });

    return csv;
  }
}