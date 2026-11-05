import "server-only";
import type { cantons } from "@/server/db/schema";
import { CrudService } from "@/server/lib/crud/base.service";
import type { CantonsRepository } from "./cantons.repository";

export class CantonsService extends CrudService<typeof cantons> {
  constructor(repo: CantonsRepository) {
    super(repo, "Canton");
  }
}
