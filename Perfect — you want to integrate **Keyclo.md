Perfect — you want to integrate **Keycloak** into your **NestJS application** using the official [`nestjs-keycloak-connect`](https://www.npmjs.com/package/keycloak-connect-nestjs) library.

---

## ✅ Goal:

* Use [`keycloak-connect-nestjs`](https://github.com/ferrerojosh/nest-keycloak-connect)
* Protect routes with Keycloak roles/scopes
* Cleanly replace existing JWT-based logic

---

## 📦 1. Install Dependencies

```bash
npm i keycloak-connect @nestjs/passport passport keycloak-connect-nestjs
```

---

## 🧱 2. Keycloak Configuration (in `AuthModule`)

Create a new file: `src/auth/auth.module.ts`:

```ts
import { Module } from '@nestjs/common';
import {
  KeycloakConnectModule,
  ResourceGuard,
  RoleGuard,
} from 'keycloak-connect-nestjs';
import { APP_GUARD } from '@nestjs/core';

@Module({
  imports: [
    KeycloakConnectModule.register({
      authServerUrl: 'http://localhost:8080',
      realm: 'task-realm',
      clientId: 'nestjs-client',
      secret: 'your-client-secret',
    }),
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ResourceGuard, // Protects @Resource decorators
    },
    {
      provide: APP_GUARD,
      useClass: RoleGuard, // Protects @Roles decorators
    },
  ],
  exports: [KeycloakConnectModule],
})
export class AuthModule {}
```

---

## 🔐 3. Protect Routes with Guards

In any controller:

```ts
import { Roles, Resource } from 'keycloak-connect-nestjs';
import { UseGuards, Controller, Get, Req } from '@nestjs/common';

@Controller('tasks')
@Resource('task-resource') // Keycloak resource name
export class TaskController {
  @Get()
  @Roles({ roles: ['user'] }) // Keycloak role
  getTasks(@Req() req) {
    const user = req.user;
    return `User ${user?.preferred_username} is authenticated`;
  }
}
```

---

## 🧠 4. Inject Keycloak user in controller

You can access the authenticated Keycloak user from the request:

```ts
@Get('profile')
getProfile(@Req() req) {
  return req.user; // contains decoded access token
}
```

---

## 🧪 5. Keycloak Setup (UI)

1. Open Keycloak → `http://localhost:8080`
2. Create **realm**: `task-realm`
3. Create **client**: `nestjs-client`

   * Access Type: `confidential`
   * Enable `service accounts`
4. Set Redirect URI: `http://localhost:3000/*`
5. Create **roles**: `user`, `admin`
6. Create test user and assign roles

---

## 🧪 6. Environment Setup

In `.env` (optional, if using `ConfigModule`):

```env
KEYCLOAK_REALM=task-realm
KEYCLOAK_CLIENT_ID=nestjs-client
KEYCLOAK_SECRET=your-client-secret
KEYCLOAK_AUTH_URL=http://localhost:8080
```

Then use dynamic config like:

```ts
KeycloakConnectModule.registerAsync({
  useFactory: () => ({
    authServerUrl: process.env.KEYCLOAK_AUTH_URL,
    realm: process.env.KEYCLOAK_REALM,
    clientId: process.env.KEYCLOAK_CLIENT_ID,
    secret: process.env.KEYCLOAK_SECRET,
  }),
})
```

---

## 🧩 7. Update `app.module.ts`

```ts
import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { TasksModule } from './tasks/tasks.module';

@Module({
  imports: [
    AuthModule,
    TasksModule,
  ],
})
export class AppModule {}
```

---

## ✅ Summary

| Feature                                               | Status |
| ----------------------------------------------------- | ------ |
| 🔐 Keycloak integrated with `nestjs-keycloak-connect` | ✅      |
| 🔐 Roles/Resources protected                          | ✅      |
| ✅ JWT logic removed (optional)                        | ✅      |
| 🌐 Supports Keycloak web login                        | ✅      |

---

Would you like me to:

* Generate the zip file with this updated Keycloak setup?
* Provide you a sample Postman collection to test with a Keycloak token?

Let me know!
