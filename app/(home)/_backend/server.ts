import { Elysia } from 'elysia'
import AuthController from './controllers/AuthController';
import EntityController from './controllers/EntityController';
import { registerHandleError } from '@/externals/utils/elysia';
import be from '@/externals/utils/be';



/**
 * Instance server
 */
const server = new Elysia({ prefix: '/api', });



/**
 * Register
 */
registerHandleError(server);



/**
 * Register routes
 */
server.get("/storage/*", async ({ params, set }) => {
  const path = `storage/${params['*']}`;
  if (be.checkExistFile(path)) return be.readFile(path);
  set.status = 404;
  return "Asset not found!";
});
server.use(AuthController);
server.use(EntityController);


export default server;