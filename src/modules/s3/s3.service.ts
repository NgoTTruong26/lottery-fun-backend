import { Injectable } from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  PutObjectCommandInput,
} from '@aws-sdk/client-s3';
import { ConfigService } from '../config/config.service';
import {
  IS3UploadJsonParams,
  IS3UploadMetadatas,
  IS3UploadMetadatasFromImageUrl,
} from './interfaces/s3.interface';

@Injectable()
export class S3Service {
  private s3: S3Client;
  private bucketName: string;
  private s3Path: string;
  private publicUrl: string;

  constructor(private configService: ConfigService) {
    this.s3 = new S3Client({
      region: this.configService.AWS_REGION_NAME,
      credentials: {
        accessKeyId: this.configService.AWS_ACCESS_KEY_ID,
        secretAccessKey: this.configService.AWS_SECRET_ACCESS_KEY,
      },
    });
    this.bucketName = this.configService.AWS_S3_BUCKET;
    this.s3Path = this.configService.AWS_S3_PATH;
    this.publicUrl = `https://${this.bucketName}.s3.${this.configService.AWS_REGION_NAME}.amazonaws.com/`;
  }

  private async uploadJson(data: IS3UploadJsonParams) {
    const key = `${this.s3Path}/${data.fileName}`;
    const params: PutObjectCommandInput = {
      Bucket: this.bucketName,
      Key: key,
      Body: Buffer.from(JSON.stringify(data.metadata)),
      ContentType: 'application/json',
      ACL: 'public-read',
      Metadata: {
        'Content-Type': 'application/json',
      },
    };

    const command = new PutObjectCommand(params);
    await this.s3.send(command);
    return this.publicUrl + key;
  }

  async uploadImage(fileName: string, file: Express.Multer.File) {
    const key = `${this.s3Path}/${fileName}.${file.mimetype.split('/')[1]}`;
    const params: PutObjectCommandInput = {
      Bucket: this.bucketName,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
      ACL: 'public-read',
    };

    const command = new PutObjectCommand(params);
    await this.s3.send(command);
    return this.publicUrl + key;
  }
  public async uploadMetadatasFromImage(data: IS3UploadMetadatas) {
    const imageUrl = await this.uploadImage(data.fileName, data.file);

    const param = {
      fileName: data.fileName,
      metadata: {
        name: data.name,
        image: imageUrl,
        symbol: data.symbol,
        description: data.description,
      },
    };

    const metadataUrl = await this.uploadJson(param);
    return { imageUrl, metadataUrl };
  }

  public async uploadMetadatasFromImageUrl(
    data: IS3UploadMetadatasFromImageUrl,
  ) {
    const param = {
      fileName: data.fileName,
      metadata: {
        name: data.name,
        image: data.imageUrl,
        symbol: data.symbol,
        description: data.description,
      },
    };

    const metadataUrl = await this.uploadJson(param);
    return { metadataUrl };
  }
}
