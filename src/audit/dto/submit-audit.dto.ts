import { IsNotEmpty, IsString, IsUrl } from 'class-validator';

export class SubmitAuditDto {
  @IsString()
  @IsNotEmpty()
  taskId: string;

  @IsUrl()
  @IsNotEmpty()
  evidenceUrl: string;

  // NUEVO: Agregamos platform para que deje de marcar el error 1 y 2
  @IsString()
  @IsNotEmpty()
  platform: string; 
}