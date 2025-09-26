import { Injectable } from '@nestjs/common';
import { UserDocument } from '../user/schemas/user.schema';
import { UserService } from '../user/user.service';
import { LoginDto } from './dto/login.dto';
import { ethers, verifyMessage } from 'ethers';
import { LogService } from '../log/log.service';
import { JwtService } from '@nestjs/jwt';
import { CacheManagerService } from '../cache-manager/cache-manager.service';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { isValidEip1271Signature } from '@etherspot/eip1271-verification-util';

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    // private jwtService: JwtService,
    private cacheManagerService: CacheManagerService,
    // private configService: ConfigService,

    private readonly logService: LogService,
  ) {}

  async getNonce(address: string): Promise<{ nonce: string }> {
    const nonce = randomBytes(16).toString('hex');
    await this.cacheManagerService.set(address, nonce, 5 * 60 * 1000); // TTL prod 5mins - development 5seconds
    return { nonce };
  }

  async login({ signature, address, refCode }: LoginDto): Promise<{
    user?: UserDocument;
    isSuccess: boolean;
    message?: string;
  }> {
    try {
      const nonce = await this.cacheManagerService.get(address);
      if (!nonce) {
        await this.logService.logError(
          `Nonce not found or expired for wallet: ${address}`,
          'login',
        );
        return {
          isSuccess: false,
          message: 'Nonce not found or expired. Please request a new nonce.',
        };
      }
      const rpcUrl = 'https://sepolia.drpc.org';
      const hash = ethers.hashMessage(nonce);
      console.log({ rpcUrl, address, hash, signature, nonce });
      const isValidSig = await isValidEip1271Signature(
        [rpcUrl],
        address,
        hash,
        signature,
      );
      console.log('isValidSig', isValidSig);
      if (!isValidSig) {
        await this.logService.logError(
          `Signature verification failed for wallet: ${address}`,
          'login',
        );
        return {
          isSuccess: false,
          message: 'Invalid Signature.',
        };
      }

      const user = await this.userService.firstOrCreate(address, refCode);
      return {
        isSuccess: true,
        user,
      };
    } catch (error) {
      console.log('error', error);
      throw error;
    }
  }
}
