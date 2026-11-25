import { PrismaClient } from "@prisma/client";

const p = new PrismaClient();

async function main() {
  const counts = {
    users: await p.user.count(),
    roles: await p.userRole.count(),
    students: await p.student.count(),
    groups: await p.studentGroup.count(),
    domains: await p.domain.count(),
    items: await p.item.count(),
    tests: await p.test.count(),
    assignments: await p.assignment.count(),
    invites: await p.groupInvite.count(),
  };
  console.log("counts", counts);
  const users = await p.user.findMany({
    include: { roles: true },
    orderBy: { email: "asc" },
  });
  for (const u of users) {
    console.log(
      `  ${u.email} → ${u.roles.map((r) => r.role).join("+")}`,
    );
  }
}

main()
  .then(() => p.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await p.$disconnect();
    process.exit(1);
  });
