import { Controller, Get } from '@nestjs/common';
import { Types } from 'mongoose';
import { User } from 'src/common/decorators/user.decorator';
import { UserDocument } from './schemas/user.schema';
import { UserService } from './user.service';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('me')
  getMe(@User() user: UserDocument) {
    return this.userService.getMe(new Types.ObjectId(user._id));
  }
}
