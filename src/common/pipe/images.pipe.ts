import {
  PipeTransform,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';

@Injectable()
export class ImagesValidationPipe implements PipeTransform {
  constructor(private readonly fieldName: string = 'images') {}
  transform(files: Array<Express.Multer.File>) {
    if (!files) {
      throw new UnprocessableEntityException([`${this.fieldName} is required`]);
    }
    if (files.length < 2 || files.length > 5) {
      throw new UnprocessableEntityException(
        'Number of images must be between 2 and 5',
      );
    }
    files.forEach((file) => {
      if (
        !['image/jpeg', 'image/png', 'image/gif', 'video/mp4'].includes(
          file.mimetype,
        )
      ) {
        throw new UnprocessableEntityException([
          `Invalid ${this.fieldName} file type. Only JPEG, PNG, GIF, MP4 are allowed`,
        ]);
      }
    });

    return files;
  }
}
