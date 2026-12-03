import { Elysia } from "elysia";
import { db } from "@/externals/utils/db";

const EntityController = new Elysia()
  .get('/entity-active', async () => {
    const data = await db.auth.table('entities')
      .whereNull('deleted_at')
      .first();

    return { data };
  });

export default EntityController;
