import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { Platform } from '@prisma/client';

export class CreateSocialAccountDto {
  @IsEnum(Platform, { message: 'La plataforma no es válida' })
  @IsNotEmpty()
  platform: Platform; // Ej: TIKTOK, X, FACEBOOK

  @IsString()
  @IsNotEmpty()
  username: string; // Ej: @duvanrivera o el enlace a su perfil
}