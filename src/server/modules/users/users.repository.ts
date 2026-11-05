import "server-only";
import { eq } from "drizzle-orm";
import { users, type User } from "@/server/db/schema";
import { BaseRepository } from "@/server/lib/crud/base.repository";

export class UsersRepository extends BaseRepository<typeof users> {
  protected readonly table = users;

  /** Login lookup. `phone` must already be normalized to E.164. */
  async findByPhone(phone: string): Promise<User | undefined> {
    const [row] = await this.db.select().from(users).where(eq(users.phone, phone)).limit(1);
    return row;
  }
}
