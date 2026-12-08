import { HttpError } from "../errors.js";

export function createEnvVarsService(database, applications) {
  async function get(id) {
    const { rows } = await database.query(
      `SELECT a.owner_id, COALESCE((
         SELECT json_object_agg(key, value)
         FROM application_env_vars WHERE application_id = a.id
       ), '{}'::json) AS vars
       FROM applications a WHERE a.id = $1`,
      [id],
    );
    if (!rows.length)
      throw new HttpError(
        404,
        "application_not_found",
        "Application not found.",
      );
    return { application_id: id, ...rows[0] };
  }

  return {
    get,
    async getOwned(id, ownerId) {
      await applications.getOwned(id, ownerId);
      const { vars } = await get(id);
      return { vars };
    },
    replaceOwned(id, ownerId, vars) {
      return database.transaction(async (client) => {
        // Lock the application so concurrent replacements cannot merge sets.
        await applications.getOwned(id, ownerId, client, true);
        const keys = Object.keys(vars);
        await client.query(
          `DELETE FROM application_env_vars
           WHERE application_id = $1 AND NOT (key = ANY($2::text[]))`,
          [id, keys],
        );
        const { rows } = await client.query(
          `INSERT INTO application_env_vars (application_id, key, value)
           SELECT $1, env.key, env.value
           FROM unnest($2::text[], $3::text[]) AS env(key, value)
           ON CONFLICT (application_id, key) DO UPDATE
           SET value = EXCLUDED.value, updated_at = clock_timestamp()
           RETURNING key, value`,
          [id, keys, Object.values(vars)],
        );
        return {
          vars: Object.fromEntries(rows.map(({ key, value }) => [key, value])),
        };
      });
    },
  };
}
