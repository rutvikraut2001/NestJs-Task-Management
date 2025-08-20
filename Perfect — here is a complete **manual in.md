Perfect — here is a complete **manual integration guide** to update your existing NestJS project (which currently uses JWT-based auth) with:

---

### ✅ GOAL:

* 🔄 Replace **JWT auth** → **Keycloak**
* ➕ Add **ClickHouse** to **track user actions**
* ✅ Keep existing **PostgreSQL DB** for tasks/users

---

## 🔁 1. Replace JWT Auth with Keycloak

---

### 📦 A. Install Dependencies

```bash
npm uninstall @nestjs/jwt passport-jwt
npm i keycloak-connect @nestjs/passport passport
```

---

### 📁 B. Delete/Replace JWT Auth Files

#### ❌ Delete these (in `src/auth/`):

* `jwt.strategy.ts`
* `jwt-payload.interface.ts`
* Possibly `auth.service.ts` if it only handled JWT logic.

#### ✅ Create `src/auth/keycloak.guard.ts`

```ts
import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { KeycloakConnectOptions, KeycloakService } from 'keycloak-connect-nestjs';

@Injectable()
export class KeycloakGuard implements CanActivate {
  constructor(private readonly keycloak: KeycloakService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const user = await this.keycloak.grantManager.userInfo(req);
    req.user = user;
    return !!user;
  }
}
```

---

### 🔧 C. Update `auth.module.ts`

```ts
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { KeycloakConnectModule, ResourceGuard, RoleGuard } from 'keycloak-connect-nestjs';

@Module({
  imports: [
    KeycloakConnectModule.register({
      authServerUrl: 'http://localhost:8080',
      realm: 'task-realm',
      clientId: 'nestjs-client',
      secret: 'client-secret',
    }),
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ResourceGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RoleGuard,
    },
  ],
})
export class AuthModule {}
```

---

### 🧠 D. Use Keycloak in Controllers

Example: `tasks.controller.ts`

```ts
import { UseGuards, Req } from '@nestjs/common';
import { KeycloakGuard } from '../auth/keycloak.guard';

@UseGuards(KeycloakGuard)
@Get()
getTasks(@Req() req) {
  const user = req.user;
  // track action later
}
```

---

## 📊 2. Add ClickHouse for User Tracking

---

### 📦 A. Install ClickHouse

```bash
npm i clickhouse
```

---

### 📁 B. Create `src/clickhouse/clickhouse.service.ts`

```ts
import { Injectable, OnModuleInit } from '@nestjs/common';
import { ClickHouse } from 'clickhouse';

@Injectable()
export class ClickhouseService implements OnModuleInit {
  private clickhouse: ClickHouse;

  onModuleInit() {
    this.clickhouse = new ClickHouse({
      url: process.env.CLICKHOUSE_URL || 'http://localhost',
      port: 8123,
      basicAuth: { username: 'default', password: '' },
      format: 'json',
    });

    this.createUserTrackingTable();
  }

  async createUserTrackingTable() {
    await this.clickhouse.query(`
      CREATE TABLE IF NOT EXISTS user_tracking (
        id UUID DEFAULT generateUUIDv4(),
        user_id String,
        action String,
        timestamp DateTime DEFAULT now()
      ) ENGINE = MergeTree()
      ORDER BY timestamp
    `).toPromise();
  }

  async trackUserAction(userId: string, action: string) {
    return this.clickhouse.insert('INSERT INTO user_tracking (user_id, action) VALUES', [
      { user_id: userId, action },
    ]).toPromise();
  }
}
```

---

### 🧩 C. Register Clickhouse in `app.module.ts`

```ts
import { Module } from '@nestjs/common';
import { ClickhouseService } from './clickhouse/clickhouse.service';

@Module({
  providers: [ClickhouseService],
  exports: [ClickhouseService],
})
export class ClickhouseModule {}
```

And include it in `AppModule`:

```ts
import { ClickhouseModule } from './clickhouse/clickhouse.module';

@Module({
  imports: [
    ClickhouseModule,
    AuthModule,
    TasksModule,
  ],
})
```

---

### 🔍 D. Track User Actions in `tasks.controller.ts`

```ts
constructor(private readonly clickhouse: ClickhouseService) {}

@UseGuards(KeycloakGuard)
@Get()
async getTasks(@Req() req) {
  const user = req.user;
  await this.clickhouse.trackUserAction(user.sub, 'GET_TASKS');
  return this.taskService.getTasks();
}
```

---

## 🧪 3. .env Additions

```env
CLICKHOUSE_URL=http://localhost
```

---

## 🐳 4. Docker Compose (optional)

If you're running services locally, extend your `docker-compose.yml`:

```yaml
clickhouse:
  image: clickhouse/clickhouse-server
  ports:
    - "8123:8123"
    - "9000:9000"
  volumes:
    - clickhouse-data:/var/lib/clickhouse
```

---

## ✅ Summary

| Task                         | Done? |
| ---------------------------- | ----- |
| Replaced JWT with Keycloak   | ✅     |
| Added ClickHouse tracking    | ✅     |
| Preserved PostgreSQL (tasks) | ✅     |

---

Would you like me to help with:

* 🧪 Keycloak realm setup?
* 🗃️ SQL migration for ClickHouse init?
* 🧪 Sample tracking logic for task updates/creation?

Let me know, I can prepare it!
