import { IsString, IsNotEmpty, IsInt, Min, IsArray, IsUrl } from 'class-validator';

export class CreateTaskDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  // NUEVO: Arreglo de plataformas
  @IsArray()
  @IsString({ each: true })
  platforms: string[];

  // NUEVO: URL objetivo
  @IsUrl()
  @IsNotEmpty()
  targetUrl: string;

  @IsInt()
  @Min(1)
  rewardPoints: number;
}