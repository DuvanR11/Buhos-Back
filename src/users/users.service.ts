import { Injectable, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from '../auth/dto/register.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async createUser(data: RegisterDto) {
    // 1. Verificar si el usuario ya existe
    const existingUser = await this.prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      throw new ConflictException('El correo ya está registrado');
    }

    // 2. Lógica de Referidos: Verificar si usó un código de invitación válido
    // Le decimos a TypeScript que esto puede ser un string o null
    let referredById: string | null = null;
    
    if (data.referralCode) {
      const referrer = await this.prisma.user.findUnique({
        where: { referralCode: data.referralCode },
      });
      if (referrer) {
        referredById = referrer.id;
      }
    }

    // 3. Generar un código de referido único para este nuevo usuario
    // Toma la primera parte del correo, la pone en mayúsculas, quita caracteres raros y le suma un número
    const baseCode = data.email.split('@')[0].toUpperCase().replace(/[^A-Z0-9]/g, '');
    const myReferralCode = `BUHO-${baseCode}-${Math.floor(Math.random() * 9000) + 1000}`;

    // 4. Encriptar la contraseña
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(data.password, saltRounds);

    // 5. Guardar en la base de datos
    const newUser = await this.prisma.user.create({
      data: {
        email: data.email,
        passwordHash: hashedPassword,
        referralCode: myReferralCode, // Asignamos su código propio
        referredById: referredById,   // Relacionamos a quién lo invitó (si existe)
      },
      select: {
        id: true,
        email: true,
        role: true,
        referralCode: true,
        createdAt: true,
        // Excluimos explícitamente el passwordHash por seguridad
      }
    });

    return newUser;
  }
}