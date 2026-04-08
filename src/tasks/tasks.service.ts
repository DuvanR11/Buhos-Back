import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';

@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}

  // Solo para Administradores
  async create(data: CreateTaskDto) {
    return this.prisma.task.create({
      data: {
        title: data.title,
        description: data.description,
        rewardPoints: data.rewardPoints,
        platforms: data.platforms,
        targetUrl: data.targetUrl, // <-- FALTABA ESTO
      },
    });
  }

  // Para Administradores (ven todas)
  async findAll() {
    return this.prisma.task.findMany({
      orderBy: { createdAt: 'desc' }
    });
  }

  // Para Usuarios (ven solo las activas)
  async findActiveTasks() {
    return this.prisma.task.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' }
    });
  }
}