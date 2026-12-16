import type { ApiErrorBody } from '@frc/shared';
import type { FastifyError, FastifyInstance } from 'fastify';
import { AppError } from '../lib/errors.ts';
import { isWebAppRoute, sendWebApp } from './webApp.ts';

function body(error: AppError): ApiErrorBody {
  return {
    error: {
      code: error.code,
      message: error.message,
      ...(error.fields ? { fields: error.fields } : {}),
    },
  };
}

/** Maps every error to the shared `ApiErrorBody` shape; internals are never leaked to clients. */
export function registerErrorHandling(app: FastifyInstance, options: { webApp: boolean } = { webApp: false }): void {
  app.setErrorHandler((error: FastifyError | AppError, request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send(body(error));
    }
    // Fastify's own client errors (malformed JSON, wrong content type, body too large).
    if (error.statusCode !== undefined && error.statusCode >= 400 && error.statusCode < 500) {
      return reply.status(400).send(body(new AppError('VALIDATION_FAILED', error.message)));
    }
    request.log.error(error);
    return reply.status(500).send(body(new AppError('INTERNAL_ERROR', 'Unexpected server error')));
  });

  app.setNotFoundHandler((request, reply) => {
    if (options.webApp && isWebAppRoute(request)) return sendWebApp(reply);
    return reply.status(404).send(body(new AppError('NOT_FOUND', 'Route not found')));
  });
}
