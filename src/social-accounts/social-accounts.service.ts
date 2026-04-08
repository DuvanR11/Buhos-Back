import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSocialAccountDto } from './dto/create-social-account.dto';
import { Platform } from '@prisma/client';

@Injectable()
export class SocialAccountsService {
  constructor(private prisma: PrismaService) {}

  // Crear o actualizar la cuenta social
  async upsertAccount(userId: string, data: CreateSocialAccountDto) {
    return this.prisma.socialAccount.upsert({
      where: {
        userId_platform: { // El índice único que definimos en Prisma
          userId: userId,
          platform: data.platform,
        },
      },
      update: {
        username: data.username, // Si ya existe, solo actualizamos el handle
      },
      create: {
        userId: userId,
        platform: data.platform,
        username: data.username, // Si no existe, creamos el registro completo
      },
    });
  }

  // Obtener todas las cuentas de un usuario específico
  async getUserAccounts(userId: string) {
    return this.prisma.socialAccount.findMany({
      where: { userId },
      select: {
        platform: true,
        username: true,
        createdAt: true,
      }
    });
  }

  // Desvincular/Eliminar una cuenta social
  async removeAccount(userId: string, platform: Platform) {
    return this.prisma.socialAccount.delete({
      where: {
        userId_platform: {
          userId: userId,
          platform: platform,
        },
      },
    });
  }
}