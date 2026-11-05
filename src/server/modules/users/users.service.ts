import "server-only";
import type { users } from "@/server/db/schema";
import { CrudService } from "@/server/lib/crud/base.service";
import type { UsersRepository } from "./users.repository";

export class UsersService extends CrudService<typeof users> {
  constructor(repo: UsersRepository) {
    super(repo, "User");
  }
}
