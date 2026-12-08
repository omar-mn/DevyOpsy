import { Router } from "express";
import { applicationIdSchema } from "../../applications/validation.js";
import { createServiceAuthentication } from "../../auth.js";

export function deployRoutes(envVars, serviceToken) {
  const router = Router();
  router.use(createServiceAuthentication(serviceToken));

  router.get("/:id/env/", async (request, response) => {
    const id = applicationIdSchema.parse(request.params.id);
    response.json(await envVars.get(id));
  });

  return router;
}
