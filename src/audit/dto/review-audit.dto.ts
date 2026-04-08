import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { TaskStatus } from '@prisma/client';

export class ReviewAuditDto {
  @IsEnum(TaskStatus)
  @IsNotEmpty()
  status: TaskStatus; // APPROVED o REJECTED

  @IsString()
  @IsOptional()
  adminNotes?: string; // Para decirle al usuario por qué se le rechazó
}