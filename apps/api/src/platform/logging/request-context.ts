import { FastifyRequest } from 'fastify';

export type RequestWithId = FastifyRequest & {
  requestId: string;
  startTimeMs: number;
};
