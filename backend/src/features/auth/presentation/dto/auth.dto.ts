import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class AdminLoginDto {
  @IsEmail({}, { message: 'Email formati noto’g’ri' })
  email: string;

  @IsString()
  @MinLength(6, { message: 'Parol kamida 6 belgidan iborat bo’lishi kerak' })
  password: string;
}

export class RefreshDto {
  @IsString()
  @IsNotEmpty()
  refreshToken: string;
}

export class GuestDto {
  @IsString()
  @IsNotEmpty({ message: 'webinarId yo’q' })
  webinarId: string;

  // Ilova foydalanuvchisining id'si (querydan). Bo'lmasa — anonim mehmon.
  @IsOptional()
  @IsString()
  userId?: string;

  // Ko'rsatiladigan ism (querydan).
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  deviceType?: string;

  // Telefon raqami (querydan) — hisobotlarda ko'rinadi, frontendga qaytarilmaydi.
  @IsOptional()
  @IsString()
  phone?: string;
}

export class ViewerExchangeDto {
  // Mobil ilova bergan qisqa muddatli kirish tokeni (JWT)
  @IsString()
  @IsNotEmpty({ message: 'Kirish tokeni yo’q' })
  token: string;

  @IsOptional()
  @IsString()
  deviceType?: string;

  @IsOptional()
  @IsString()
  appVersion?: string;
}
