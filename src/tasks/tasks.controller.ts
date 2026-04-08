import { Controller, Post, Body, Get, UseGuards } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('tasks')
@UseGuards(JwtAuthGuard, RolesGuard) // Protegemos todas las rutas con JWT
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  // ==========================================
  // RUTAS DE ADMINISTRADOR
  // ==========================================
  @Post()
  @Roles(Role.ADMIN) // Solo un token con rol ADMIN puede entrar aquí
  createTask(@Body() createTaskDto: CreateTaskDto) {
    return this.tasksService.create(createTaskDto);
  }

  @Get('all')
  @Roles(Role.ADMIN)
  getAllTasks() {
    return this.tasksService.findAll();
  }

  // ==========================================
  // RUTAS DE USUARIO REGULAR
  // ==========================================
  @Get('active')
  // No le ponemos @Roles() para que cualquier usuario logueado pueda entrar
  getActiveTasks(@CurrentUser() user: any) {
    // Podrías usar el 'user.userId' aquí en el futuro para filtrar las tareas 
    // que este usuario en específico ya completó y no mostrárselas de nuevo.
    return this.tasksService.findActiveTasks();
  }
}