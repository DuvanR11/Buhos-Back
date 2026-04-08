import { Controller, Post, Body, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service';
import { SubmitAuditDto } from './dto/submit-audit.dto';
import { ReviewAuditDto } from './dto/review-audit.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('audit')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  // ==========================================
  // RUTAS DE USUARIO
  // ==========================================
  @Post('submit')
  // Cualquier usuario logueado puede enviar
  submitTask(@CurrentUser() user: any, @Body() submitAuditDto: SubmitAuditDto) {
    return this.auditService.submitTask(user.userId, submitAuditDto);
  }

  // ==========================================
  // RUTAS DE ADMINISTRADOR
  // ==========================================
  @Get('pending')
  @Roles(Role.ADMIN)
  getPendingTasks() {
    return this.auditService.getPendingAudits();
  }

  @Patch(':id/review')
  @Roles(Role.ADMIN)
  reviewTask(
    @Param('id') auditId: string,
    @Body() reviewAuditDto: ReviewAuditDto,
  ) {
    return this.auditService.reviewAudit(auditId, reviewAuditDto);
  }
}