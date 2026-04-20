import HttpError from '../utils/httpError.js';

function applyValidatedData(req, source, data) {
  if (source === 'query' || source === 'params') {
    const target = req[source] ?? {};
    for (const key of Object.keys(target)) {
      delete target[key];
    }
    Object.assign(target, data);
    return;
  }

  req[source] = data;
}

function validate(schema, source = 'body') {
  return function validator(req, res, next) {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(
        new HttpError(400, 'Validation failed', result.error.issues.map((issue) => issue.message))
      );
    }
    applyValidatedData(req, source, result.data);
    return next();
  };
}

export default validate;
