import { Controller, Get, UseGuards, Query, Res } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { Response } from 'express';

@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  // ==========================================
  // RUTAS PÚBLICAS (Para usuarios logueados)
  // ==========================================

  @Get('leaderboard')
  getLeaderboard(@Query('limit') limit?: string) {
    const take = limit ? parseInt(limit, 10) : 10;
    return this.dashboardService.getLeaderboard(take);
  }

  @Get('my-stats')
  getMyStats(@CurrentUser() user: any) {
    return this.dashboardService.getUserStats(user.userId);
  }

  // ==========================================
  // RUTAS DE ADMINISTRADOR
  // ==========================================

  @Get('admin-overview')
  @Roles(Role.ADMIN)
  getAdminOverview() {
    return this.dashboardService.getAdminOverview();
  }

  // Agrégalo en la sección de RUTAS DE ADMINISTRADOR
  @Get('analytics')
  @Roles(Role.ADMIN)
  getAnalytics() {
    return this.dashboardService.getAnalytics();
  }

  // --- ENDPOINT PARA DESCARGAR EL EXCEL/CSV ---
  @Get('export/users')
  @Roles(Role.ADMIN)
  async exportUsers(@Res() res: Response) {
    const csvData = await this.dashboardService.exportUsersToCSV();
    
    // Configuramos las cabeceras HTTP para forzar la descarga del archivo
    res.header('Content-Type', 'text/csv');
    res.attachment('buhos_reporte_usuarios.csv');
    
    return res.send(csvData);
  }
  
}