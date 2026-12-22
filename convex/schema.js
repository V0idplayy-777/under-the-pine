import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  trees: defineTable({ key: v.string(), code: v.string(), name: v.string(), style: v.number(), bg: v.string() })
    .index("key", ["key"]).index("code", ["code"]),
  gifts: defineTable({ tree: v.id("trees"), sender: v.string(), from: v.string(), msg: v.string(), present: v.number(), color: v.string() })
    .index("tree", ["tree"]).index("sender", ["sender"]),
});
