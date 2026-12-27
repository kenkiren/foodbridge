import { ZodError } from 'zod'

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function errorMiddleware(error, _request, response, _next) {
  if (error instanceof ZodError) {
    return response.status(400).json({
      success: false,
      message: 'Invalid request',
      errors: error.issues.map(({ path, message }) => ({
        field: path.join('.'),
        message,
      })),
    })
  }

  const status = Number.isInteger(error.status) ? error.status : 500
  const message = status >= 500 ? 'An unexpected error occurred' : error.message

  if (status >= 500) {
    console.error('Request failed with an unexpected server error')
  }

  return response.status(status).json({ success: false, message })
}
