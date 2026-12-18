function validateRequest(schema, source = "body") {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      next(result.error);
      return;
    }

    if (source === "body") {
      req.body = result.data;
    } else {
      req.validated = { ...req.validated, [source]: result.data };
    }

    next();
  };
}

export default validateRequest;
