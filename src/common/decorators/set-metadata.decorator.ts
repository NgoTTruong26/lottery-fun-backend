import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const IS_SILENT_AUTH_KEY = 'isSilentAuth';
export const SilentAuth = () => SetMetadata(IS_SILENT_AUTH_KEY, true);
