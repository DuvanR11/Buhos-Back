import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail({}, { message: 'El correo debe ser válido' })
  @IsNotEmpty()
  email: string;

  @IsString()
  @MinLength(6, { message: 'La contraseña debe tener mínimo 6 caracteres' })
  @IsNotEmpty()
  password: string;

  // Agregamos el código de referido como opcional
  @IsOptional()
  @IsString()
  referralCode?: string;
}