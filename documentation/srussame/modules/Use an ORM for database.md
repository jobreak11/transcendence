# Minor Module: Use an ORM for the Database

## 1. Overview & Justification
For this minor module, our project integrates **Drizzle ORM** with a **PostgreSQL** database inside our **NestJS** backend. 

Using an Object-Relational Mapping (ORM) layer instead of raw SQL queries ensures:
* **End-to-End Type Safety:** Database schemas are written directly in TypeScript, catching query and data-shape mismatches at compile time.
* **SQL Injection Prevention:** All queries are automatically parameterized before execution.
* **Maintainable Schema & Validation:** Schema definitions act as a single source of truth, directly integrating with **Zod** (`drizzle-orm/zod`) for runtime DTO validation.

---

## 2. Why Drizzle ORM? (Drizzle vs. Prisma)

### What is Drizzle ORM?
Drizzle is a headless, TypeScript-first ORM modeled tightly around SQL ("*If you know SQL, you know Drizzle*"). Instead of abstracting SQL away behind a heavy object model, it provides both a zero-overhead, type-safe SQL query builder and a relational query API (`db.query`).

### Why Drizzle is Better (and Faster) than Prisma
 Evaluators often ask why Drizzle was chosen over Prisma, and specifically **why Drizzle is faster**:
1. **No Rust Query Engine Overhead (Why it's faster):** Prisma runs an external Rust binary engine alongside the Node.js process (or via WebAssembly), meaning every query requires serializing data from JavaScript, sending it across an inter-process bridge to the Rust engine, and deserializing the JSON result back. **Drizzle runs natively in Node.js** as a thin TypeScript wrapper directly on top of the `pg` (`node-postgres`) driver with zero serialization overhead.
2. **Efficient SQL Generation (Single-Query Joins):** For nested relational queries, Prisma historically executes multiple `SELECT ... WHERE IN (...)` queries and stitches the results together in memory. Drizzle compiles nested relational queries (`with: { ... }`) into a **single SQL query** using PostgreSQL lateral joins and JSON aggregation, drastically reducing database round-trips.
3. **Zero Cold-Start Penalty & Tiny Bundle Size:** Because Drizzle has no external binary engine to spin up, it has near-instant cold starts and a significantly smaller memory footprint inside Docker containers.
4. **Pure TypeScript Schema (No Code Generation Step):** Prisma uses a custom `.prisma` DSL and requires running `npx prisma generate` after every schema change to rebuild `node_modules`. Drizzle schemas are standard `.ts` files—types update instantaneously in the IDE.

### Where Drizzle is Worse than Prisma (Trade-offs)
* **Ecosystem Maturity & Tooling:** Prisma has a larger ecosystem, more community plugins, and a more polished built-in GUI (`Prisma Studio`), whereas `Drizzle Studio` is newer and more minimal.
* **Higher SQL Learning Curve:** Prisma shields developers who don't know SQL well. Drizzle expects you to understand relational database concepts (foreign keys, indexes, join types, and connection pools).
* **Manual Connection Management:** Prisma manages connection pooling internally out of the box, whereas Drizzle requires explicitly configuring and passing the underlying driver (`pg.Pool`).

---

## 3. Architecture & Implementation in NestJS

### A. Dependency Injection (`DrizzleModule`)
Drizzle is registered as a global NestJS module using a custom Symbol injection token (`DRIZZLE`). It injects `ConfigService` to initialize a PostgreSQL connection pool (`pg.Pool`) and binds our relational schema (`dbRelations`) so any service can inject the database client.

```typescript
export const DRIZZLE = Symbol('DRIZZLE');

@Global()
@Module({
  providers: [
    {
      provide: DRIZZLE,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const pool = new Pool({
          // PostgreSQL connection config from environment variables
        });
        return drizzle({ client: pool, relations: dbRelations });
      },
    },
  ],
  exports: [DRIZZLE],
})
export class DrizzleModule {}
```

### B. Schema Definition (`pgTable` & PostgreSQL Enums)
Tables and native PostgreSQL enums are defined in TypeScript using `drizzle-orm/pg-core`. Primary keys use time-ordered **UUIDv7** (`uuidv7()`) for better B-Tree index locality in PostgreSQL compared to random UUIDv4.

```typescript
import { pgEnum, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-orm/zod";
import { v7 as uuidv7 } from 'uuid';
import z from "zod";

export enum ChatRoomVisibilityType {
  PUBLIC = "PUBLIC",
  PRIVATE = "PRIVATE",
  DIRECT_MESSAGE = "DIRECT_MESSAGE",
}

export const chatRoomTypeEnum = pgEnum("chat_room_type", ChatRoomVisibilityType);

export const chat_rooms = pgTable("chat_rooms", {
  id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
  roomName: varchar("room_name", { length: 100 }),
  visibilityType: chatRoomTypeEnum("type")
    .default(ChatRoomVisibilityType.PRIVATE)
    .notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
```

### C. Relational Queries in Services
Instead of writing manual multi-table `LEFT JOIN` boilerplate and mapping flat rows in TypeScript, services use Drizzle's Relational Query API (`this.db.query`). Below is an example fetching paginated user game statistics alongside nested `user` and `user_profile` relations:

```typescript
async getAllUserStats(
  limit: number = 50,
  offset: number = 0,
  orderByRank: boolean = true,
) {
  if (limit < 0 || offset < 0) {
    throw logError(
      this.logger,
      "error from getAllUserStats()",
      "invalid limit / offset usage",
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }

  const result = await this.db.query.user_game_statistics.findMany({
    with: {
      user: {
        with: {
          user_profile: true,
        },
      },
    },
    orderBy: orderByRank === false ? undefined : {
      rankPoint: "desc",
    },
    limit: limit,
    offset: offset,
  });

  return result;
}
```