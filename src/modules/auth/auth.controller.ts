import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
} from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { Public } from 'src/common/decorators/set-metadata.decorator';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

@Public()
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('nonce/:address')
  @ApiOperation({ summary: `Get nonce of wallet address` })
  nonce(@Param('address') address: string) {
    return this.authService.getNonce(address);
  }

  @Post('login')
  @ApiOperation({ summary: 'User login by signature' })
  async login(@Body() loginDto: LoginDto) {
    const { isSuccess, message, accessToken, user } =
      await this.authService.login(loginDto);
    if (!isSuccess) {
      throw new BadRequestException(message);
    }
    return {
      accessToken,
      user,
    };
  }
}
