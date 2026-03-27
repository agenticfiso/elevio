// In-memory data store (replace with database in production)
import { Group } from "@/types";

class DataStore {
  private groups: Map<string, Group> = new Map();

  // Groups
  createGroup(group: Group): Group {
    this.groups.set(group.id, group);
    return group;
  }

  getGroup(id: string): Group | undefined {
    return this.groups.get(id);
  }

  getGroupByInviteCode(code: string): Group | undefined {
    const groups = Array.from(this.groups.values());
    return groups.find((g) => g.inviteCode === code);
  }

  updateGroup(id: string, updates: Partial<Group>): Group | undefined {
    const group = this.groups.get(id);
    if (!group) return undefined;
    const updated = { ...group, ...updates };
    this.groups.set(id, updated);
    return updated;
  }

  getAllGroups(): Group[] {
    const result: Group[] = [];
    this.groups.forEach((g) => result.push(g));
    return result;
  }
}

// Singleton
const store = new DataStore();
export default store;
