import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { TasksModule } from './tasks/tasks.module';
import { SocialAccountsModule } from './social-accounts/social-accounts.module';
import { AuditModule } from './audit/audit.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    PrismaModule, 
    TasksModule, 
    SocialAccountsModule, 
    AuditModule, 
    DashboardModule,
    AuthModule,
    UsersModule
    
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
