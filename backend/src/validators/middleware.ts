import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

/**
 * Express middleware factory that validates req.body, req.params, or req.query
 * against a Zod schema. Returns 400 with structured error details on failure.
 *
 * Usage:
 *   router.post('/', validateBody(createPlaybookSchema), handler);
 *   router.get('/:id', validateParams(playbookIdParamSchema), handler);
 */
export function validateBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        return res.status(400).json({
          error: 'Validation failed',
          details: err.issues.map((e: any) => ({
            field: e.path?.join('.') || '',
            message: e.message,
          })),
        });
      }
      next(err);
    }
  };
}

export function validateParams(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.params = schema.parse(req.params) as any;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        return res.status(400).json({
          error: 'Invalid route parameters',
          details: err.issues.map((e: any) => ({
            field: e.path?.join('.') || '',
            message: e.message,
          })),
        });
      }
      next(err);
    }
  };
}

export function validateQuery(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.query = schema.parse(req.query) as any;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        return res.status(400).json({
          error: 'Invalid query parameters',
          details: err.issues.map((e: any) => ({
            field: e.path?.join('.') || '',
            message: e.message,
          })),
        });
      }
      next(err);
    }
  };
}
