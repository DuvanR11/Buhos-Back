import { Controller, Post, Body, Get, Delete, Param, UseGuards } from '@nestjs/common';
import { SocialAccountsService } from './social-accounts.service';
import { CreateSocialAccountDto } from './dto/create-social-account.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Platform } from '@prisma/client';

@Controller('social-accounts')
@UseGuards(JwtAuthGuard) // Asegura que haya un token válido
export class SocialAccountsController {
  constructor(private readonly socialAccountsService: SocialAccountsService) {}

  @Post()
  async linkAccount(
    @CurrentUser() user: any, // Extraemos el usuario del Token
    @Body() createSocialAccountDto: CreateSocialAccountDto,
  ) {
    // Usamos el userId del token para evitar que un usuario modifique cuentas de otros
    return this.socialAccountsService.upsertAccount(user.userId, createSocialAccountDto);
  }

  @Get()
  async getMyAccounts(@CurrentUser() user: any) {
    return this.socialAccountsService.getUserAccounts(user.userId);
  }

  @Delete(':platform')
  async unlinkAccount(
    @CurrentUser() user: any,
    @Param('platform') platform: Platform,
  ) {
    return this.socialAccountsService.removeAccount(user.userId, platform);
  }
}