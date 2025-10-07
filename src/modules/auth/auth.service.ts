import { Injectable } from '@nestjs/common';
import { UserDocument } from '../user/schemas/user.schema';
import { UserService } from '../user/user.service';
import { LoginDto } from './dto/login.dto';
import { LogService } from '../log/log.service';
import { JwtService } from '@nestjs/jwt';
import { CacheManagerService } from '../cache-manager/cache-manager.service';
import { randomBytes } from 'crypto';
import { ConfigService } from '../config/config.service';

import { ethers } from 'ethers';
@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private jwtService: JwtService,
    private cacheManagerService: CacheManagerService,
    private configService: ConfigService,

    private readonly logService: LogService,
  ) {}

  async getNonce(address: string): Promise<{ nonce: string }> {
    const nonce = randomBytes(16).toString('hex');
    await this.cacheManagerService.set(
      address,
      nonce,
      this.configService.isProduction ? 5 * 60 : 5 * 60,
    ); // TTL prod 5mins - development 5seconds
    return { nonce };
  }

  async login({ signature, address, refCode }: LoginDto): Promise<{
    user?: UserDocument;
    isSuccess: boolean;
    message?: string;
    accessToken?: string;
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
          message: 'Nonce is missing or has expired!',
        };
      }
      const isValidSig = await this.verifyMessage(nonce, signature, address);

      if (!isValidSig) {
        await this.logService.logError(
          `Signature verification failed for wallet: ${address}`,
          'login',
        );
        return {
          isSuccess: false,
          message: 'Invalid signature!',
        };
      }

      const user = await this.userService.firstOrCreate(address, refCode);
      const accessToken = await this.jwtService.signAsync(user.toJSON());

      return {
        isSuccess: true,
        accessToken,
        user,
      };
    } catch (error) {
      await this.logService.logError(error, 'login');
      console.log(error);
      throw error;
    }
  }

  async verifyMessage(
    message: string,
    signature: string,
    address: string,
  ): Promise<boolean> {
    const provider = new ethers.providers.JsonRpcProvider(
      this.configService.RPC_URL,
    );
    const walletAbi = [
      'function isValidSignature(bytes32 hash, bytes signature) external view returns (bytes4)',
    ];
    const contract = new ethers.Contract(address, walletAbi, provider);
    const messageHash = ethers.utils.hashMessage(message);
    try {
      const result = await contract.isValidSignature(messageHash, signature);
      // EIP-1271 magic value means valid
      return result.toLowerCase() === '0x1626ba7e';
    } catch (err) {
      console.error('Verification error:', err);
      return false;
    }
  }
}
