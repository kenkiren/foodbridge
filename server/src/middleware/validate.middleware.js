export function validateRequest(schema, source = 'body', target = `validated${source[0].toUpperCase()}${source.slice(1)}`) {
  return (request, _response, next) => {
    const result = schema.safeParse(request[source])
    if (!result.success) return next(result.error)
    request[target] = result.data
    return next()
  }
}
