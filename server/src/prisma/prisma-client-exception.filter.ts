import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Response } from 'express';

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaClientExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(PrismaClientExceptionFilter.name);

    catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();

        let status = HttpStatus.INTERNAL_SERVER_ERROR;
        let message = 'Internal server error';

        this.logger.error(`[Prisma Error ${exception.code}]: ${exception.message}`);

        switch (exception.code) {
            case 'P2002': // Unique constraint failed
                status = HttpStatus.CONFLICT;
                message = 'A record with this data already exists.';
                break;
            case 'P2025': // Record not found
                status = HttpStatus.NOT_FOUND;
                message = 'The requested resource was not found.';
                break;
            case 'P2003': // Foreign key constraint failed
                status = HttpStatus.BAD_REQUEST;
                message = 'Invalid reference to a related resource.';
                break;
            default:
                // Các lỗi DB khác sẽ bị ẩn sau message chung chung "Database operation failed"
                status = HttpStatus.INTERNAL_SERVER_ERROR;
                message = 'Database operation failed.';
                break;
        }

        response.status(status).json({
            statusCode: status,
            message: message,
            error: HttpStatus[status],
        });
    }
}