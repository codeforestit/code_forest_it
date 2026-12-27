import { v2 as cloudinary } from 'cloudinary';
import mongoose from 'mongoose';
import { env } from '../config/env';
import { AuditLog } from '../models/AuditLog';
import { MediaAsset } from '../models/MediaAsset';
import { AppError } from '../utils/AppError';

if (env.CLOUDINARY_URL) {
  cloudinary.config({ cloudinary_url: env.CLOUDINARY_URL });
}

export class MediaService {
  async listMedia() {
    return MediaAsset.find().sort({ createdAt: -1 }).lean();
  }

  async uploadImage(params: {
    file: Express.Multer.File;
    altText?: { en?: string; bn?: string };
    actorId: string;
    actorRole: string;
    ip: string;
  }) {
    if (!env.CLOUDINARY_URL) {
      throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Media storage provider is not configured');
    }

    const uploadResult = await new Promise<{ secure_url: string; public_id: string }>(
      (resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'code-forest-it',
            resource_type: 'image',
          },
          (error, result) => {
            if (error || !result) {
              return reject(error || new Error('Cloudinary upload failed'));
            }
            resolve({ secure_url: result.secure_url, public_id: result.public_id });
          },
        );
        stream.end(params.file.buffer);
      },
    );

    const dbSession = await mongoose.startSession();
    let assetDocId = '';

    try {
      await dbSession.withTransaction(async () => {
        const [asset] = await MediaAsset.create(
          [
            {
              url: uploadResult.secure_url,
              publicId: uploadResult.public_id,
              mimeType: params.file.mimetype as 'image/jpeg' | 'image/png' | 'image/webp',
              sizeBytes: params.file.size,
              altText: {
                en: params.altText?.en || '',
                bn: params.altText?.bn || '',
              },
              uploadedBy: new mongoose.Types.ObjectId(params.actorId),
            },
          ],
          { session: dbSession },
        );

        assetDocId = asset._id.toString();

        await AuditLog.create(
          [
            {
              actorId: new mongoose.Types.ObjectId(params.actorId),
              role: params.actorRole,
              action: 'UPLOAD_MEDIA',
              entityType: 'MediaAsset',
              entityId: assetDocId,
              diffSummary: `Uploaded ${uploadResult.public_id} (${params.file.size} bytes)`,
              ip: params.ip,
            },
          ],
          { session: dbSession },
        );
      });
    } catch (err) {
      // Best-effort cleanup of uploaded Cloudinary asset if DB transaction fails
      await cloudinary.uploader.destroy(uploadResult.public_id).catch(() => undefined);
      throw err;
    } finally {
      await dbSession.endSession();
    }

    return {
      id: assetDocId,
      url: uploadResult.secure_url,
      publicId: uploadResult.public_id,
      mimeType: params.file.mimetype,
      sizeBytes: params.file.size,
    };
  }

  async deleteMedia(params: {
    id: string;
    actorId: string;
    actorRole: string;
    ip: string;
  }) {
    const asset = await MediaAsset.findById(params.id);
    if (!asset) {
      throw new AppError(404, 'NOT_FOUND', 'Media asset not found');
    }

    if (env.CLOUDINARY_URL) {
      await cloudinary.uploader.destroy(asset.publicId).catch(() => undefined);
    }

    const dbSession = await mongoose.startSession();
    try {
      await dbSession.withTransaction(async () => {
        await MediaAsset.deleteOne({ _id: asset._id }, { session: dbSession });

        await AuditLog.create(
          [
            {
              actorId: new mongoose.Types.ObjectId(params.actorId),
              role: params.actorRole,
              action: 'DELETE_MEDIA',
              entityType: 'MediaAsset',
              entityId: asset._id.toString(),
              diffSummary: `Deleted ${asset.publicId}`,
              ip: params.ip,
            },
          ],
          { session: dbSession },
        );
      });
    } finally {
      await dbSession.endSession();
    }

    return { deleted: true };
  }
}

export const mediaService = new MediaService();
