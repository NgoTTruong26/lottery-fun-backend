import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { parse } from 'stacktrace-parser';

import { Logs, LOGS_MODEL } from './schemas/log.schema';
import { Model } from 'mongoose';
import { AxiosError } from 'axios';

@Injectable()
export class LogService {
  constructor(
    @InjectModel(LOGS_MODEL)
    private readonly logsModel: Model<Logs>,
  ) {}

  async logError(
    error: any,
    context: string = '',
    metadata?: {
      file_name: string;
      method_name: string;
      message: string;
      line_number: number;
      file_path: string;
    },
  ): Promise<void> {
    let errorInfo: any = {};

    if (error instanceof Error) {
      errorInfo = this.getErrorInfo(error);
    }
    if (error instanceof AxiosError) {
      errorInfo = {
        ...metadata,
        error: JSON.parse(JSON.stringify(error)),
      };
    }

    if (!errorInfo?.method_name) {
      errorInfo.method_name = context;
    }

    await (await this.logsModel.create({ ...errorInfo, context })).save();
  }

  getErrorInfo(error: any): {
    file_name: string | undefined;
    method_name: string;
    message: string;
    line_number: number | null;
    file_path: string | null;
    error: any;
  } {
    const stack = parse(error?.stack);
    const filePath = stack[0].file;
    const fileName = filePath?.split('/').pop();
    return {
      file_name: fileName,
      method_name: stack[0].methodName || '',
      message: error?.message || 'Unknown message error',
      line_number: stack[0].lineNumber,
      file_path: filePath,
      error,
    };
  }
}
