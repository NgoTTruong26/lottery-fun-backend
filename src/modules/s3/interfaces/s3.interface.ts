export interface IS3UploadMetadatas {
  fileName: string;
  name: string;
  symbol: string;
  description?: string;
  file: Express.Multer.File;
}

export interface IS3UploadMetadatasFromImageUrl {
  fileName: string;
  name: string;
  symbol: string;
  description?: string;
  imageUrl: string;
}

export interface IS3UploadMetaDataFromUrl {
  fileName: string;
  name: string;
  symbol: string;
  description?: string;
  file: string;
}

export interface IS3UploadJsonParams {
  fileName: string;
  metadata: {
    name: string;
    image: string;
    symbol: string;
    description?: string;
  };
}
