import { Request } from 'express';
import { prisma } from '../config/prisma';

export async function logAudit(
  req: Request | null,
  action: string,
  entity: string,
  entityId: string | null,
  summary: string,
  metadata?: Record<string, unknown>
) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: req?.user?.id ?? null,
        action,
        entity,
        entityId,
        summary,
        metadata: metadata ? JSON.stringify(metadata) : null,
        ipAddress: req?.ip ?? null,
      },
    });
  } catch (err) {
    console.warn('[AuditLog] Failed:', err);
  }
}
