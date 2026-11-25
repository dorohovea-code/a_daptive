import { PrismaClient, type Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";

const prisma = new PrismaClient();

async function userWithRoles(
  email: string,
  name: string,
  password: string,
  roles: Role[],
  studentId?: string,
) {
  return prisma.user.create({
    data: {
      email,
      name,
      passwordHash: await bcrypt.hash(password, 10),
      studentId,
      roles: { create: roles.map((role) => ({ role })) },
    },
  });
}

async function main() {
  // Wipe in FK-safe order (idempotent re-seed after migrate reset / manual seed)
  await prisma.attemptResponse.deleteMany();
  await prisma.attempt.deleteMany();
  await prisma.assignment.deleteMany();
  await prisma.testItem.deleteMany();
  await prisma.courseTest.deleteMany();
  await prisma.test.deleteMany();
  await prisma.item.deleteMany();
  await prisma.studentAbility.deleteMany();
  await prisma.groupInvite.deleteMany();
  await prisma.teacherGroup.deleteMany();
  await prisma.groupCourse.deleteMany();
  await prisma.userRole.deleteMany();
  await prisma.user.deleteMany();
  await prisma.student.deleteMany();
  await prisma.studentGroup.deleteMany();
  await prisma.course.deleteMany();
  await prisma.domain.deleteMany();

  // Domain tree
  const algebraRoot = await prisma.domain.create({
    data: { slug: "algebra", title: "Algebra" },
  });
  const linear = await prisma.domain.create({
    data: {
      slug: "linear",
      title: "Linear functions",
      parentId: algebraRoot.id,
    },
  });
  const quadratic = await prisma.domain.create({
    data: {
      slug: "quadratic",
      title: "Quadratic functions",
      parentId: algebraRoot.id,
    },
  });
  const calcRoot = await prisma.domain.create({
    data: { slug: "calculus", title: "Calculus" },
  });
  const derivatives = await prisma.domain.create({
    data: {
      slug: "derivatives",
      title: "Derivatives",
      parentId: calcRoot.id,
    },
  });

  const courseAlg = await prisma.course.create({
    data: {
      slug: "algebra-1",
      title: "Algebra I",
      description: "Linear and quadratic relationships.",
    },
  });
  const courseCalc = await prisma.course.create({
    data: {
      slug: "calc-intro",
      title: "Introduction to Calculus",
      description: "Derivatives as rates of change.",
    },
  });

  const itemsData = [
    {
      domainId: linear.id,
      title: "Value at a point",
      difficulty: -1.5,
      stem: "Given $y = x + 3$, what is $y$ when $x = 2$?",
      answerSpec: { type: "numeric", answer: 5, tolerance: 0 },
    },
    {
      domainId: linear.id,
      title: "Slope",
      difficulty: -0.5,
      stem: "The line $y = 2x + 1$. What is the **slope**?",
      answerSpec: { type: "numeric", answer: 2, tolerance: 0 },
    },
    {
      domainId: linear.id,
      title: "Graph intercept",
      difficulty: 0.2,
      stem: `Graph of $y = -\\frac{1}{2}x + 1$:

:::graph
{"fn":"-0.5*x+1","xMin":-4,"xMax":4,"yMin":-2,"yMax":4,"label":"y = −½x + 1"}
:::

Y-intercept (ordinate)?`,
      answerSpec: { type: "numeric", answer: 1, tolerance: 0 },
    },
    {
      domainId: quadratic.id,
      title: "Vertex x",
      difficulty: 0,
      stem: `For $y = x^2 - 4x + 3$:

:::graph
{"fn":"x*x-4*x+3","xMin":-1,"xMax":5,"yMin":-2,"yMax":6,"label":"y = x² − 4x + 3"}
:::

X-coordinate of the vertex?`,
      answerSpec: { type: "numeric", answer: 2, tolerance: 0 },
    },
    {
      domainId: quadratic.id,
      title: "Discriminant",
      difficulty: 0.7,
      stem: "For $x^2 - 5x + 6 = 0$, the discriminant is:",
      answerSpec: {
        type: "mcq",
        options: ["1", "13", "25", "36"],
        answer: "1",
      },
    },
    {
      domainId: derivatives.id,
      title: "Power rule",
      difficulty: -0.3,
      stem: "Find $\\frac{d}{dx}(x^3)$. Enter e.g. `3x^2`.",
      answerSpec: { type: "short", answer: "3x^2", ignoreCase: true },
    },
    {
      domainId: derivatives.id,
      title: "sin derivative at 0",
      difficulty: 0.9,
      stem: `For $f(x)=\\sin x$:

:::graph
{"fn":"sin(x)","xMin":-3.14,"xMax":3.14,"yMin":-1.5,"yMax":1.5,"label":"y = sin x"}
:::

What is $f'(0)$?`,
      answerSpec: { type: "numeric", answer: 1, tolerance: 0 },
    },
  ];

  const items = [];
  for (const it of itemsData) {
    items.push(
      await prisma.item.create({
        data: {
          domainId: it.domainId,
          title: it.title,
          stem: it.stem,
          difficulty: it.difficulty,
          answerSpec: JSON.stringify(it.answerSpec),
        },
      }),
    );
  }

  const admin = await userWithRoles(
    "admin@example.com",
    "System Admin",
    "admin123",
    ["ADMIN"],
  );
  const methodist = await userWithRoles(
    "methodist@example.com",
    "Maya Methodist",
    "method123",
    ["METHODIST"],
  );

  const rootGroup = await prisma.studentGroup.create({
    data: { name: "School Cohort" },
  });
  const group10A = await prisma.studentGroup.create({
    data: { name: "10A — Algebra", parentId: rootGroup.id },
  });
  const group11B = await prisma.studentGroup.create({
    data: { name: "11B — Calculus", parentId: rootGroup.id },
  });

  const teacher = await userWithRoles(
    "teacher@example.com",
    "Tom Teacher",
    "teach123",
    ["TEACHER", "METHODIST"],
  );
  await prisma.teacherGroup.create({
    data: { userId: teacher.id, groupId: rootGroup.id },
  });

  const annaStudent = await prisma.student.create({
    data: {
      name: "Anna Ivanova",
      email: "anna@example.com",
      groupId: group10A.id,
    },
  });
  await userWithRoles(
    "anna@example.com",
    "Anna Ivanova",
    "student123",
    ["STUDENT"],
    annaStudent.id,
  );

  const borisStudent = await prisma.student.create({
    data: {
      name: "Boris Petrov",
      email: "boris@example.com",
      groupId: group10A.id,
    },
  });
  await userWithRoles(
    "boris@example.com",
    "Boris Petrov",
    "student123",
    ["STUDENT"],
    borisStudent.id,
  );

  const kiraStudent = await prisma.student.create({
    data: {
      name: "Kira Smirnova",
      email: "kira@example.com",
      groupId: group11B.id,
    },
  });
  await userWithRoles(
    "kira@example.com",
    "Kira Smirnova",
    "student123",
    ["STUDENT"],
    kiraStudent.id,
  );

  const invite = await prisma.groupInvite.create({
    data: {
      groupId: group10A.id,
      token: "invite-10a",
      maxUses: 100,
      enabled: true,
    },
  });

  const linearItems = items.filter((i) => i.domainId === linear.id);
  const quadItems = items.filter((i) => i.domainId === quadratic.id);
  const derivItems = items.filter((i) => i.domainId === derivatives.id);

  const testLinear = await prisma.test.create({
    data: {
      title: "Linear functions check",
      instruction: "Adaptive practice on linear functions. Show your work mentally.",
      algorithmId: "elo-rasch-1pl",
      maxAttempts: 3,
      maxItemsPerAttempt: 5,
      showStudentMetrics: "OFF",
      demoEnabled: true,
      demoToken: nanoid(12),
      createdById: methodist.id,
      items: {
        create: linearItems.map((it, order) => ({
          itemId: it.id,
          order,
        })),
      },
      courses: { create: [{ courseId: courseAlg.id }] },
    },
  });

  const testMixed = await prisma.test.create({
    data: {
      title: "Algebra mixed",
      instruction: "Items from linear and quadratic domains.",
      algorithmId: "elo-rasch-1pl",
      maxAttempts: 2,
      maxItemsPerAttempt: 6,
      createdById: methodist.id,
      items: {
        create: [...linearItems, ...quadItems].map((it, order) => ({
          itemId: it.id,
          order,
        })),
      },
      courses: { create: [{ courseId: courseAlg.id }] },
    },
  });

  const testDeriv = await prisma.test.create({
    data: {
      title: "Derivatives intro",
      instruction: "Adaptive items on derivatives.",
      algorithmId: "elo-rasch-1pl",
      maxAttempts: 3,
      maxItemsPerAttempt: 4,
      createdById: teacher.id,
      items: {
        create: derivItems.map((it, order) => ({ itemId: it.id, order })),
      },
      courses: { create: [{ courseId: courseCalc.id }] },
    },
  });

  // Assign Algebra course to 10A (dynamic tests)
  await prisma.assignment.create({
    data: {
      groupId: group10A.id,
      courseId: courseAlg.id,
      assignedById: teacher.id,
    },
  });
  // Assign derivatives test to 11B
  await prisma.assignment.create({
    data: {
      groupId: group11B.id,
      testId: testDeriv.id,
      assignedById: teacher.id,
    },
  });
  // Also assign algebra course to root → 11B inherits
  await prisma.assignment.create({
    data: {
      groupId: rootGroup.id,
      courseId: courseAlg.id,
      assignedById: teacher.id,
    },
  });

  console.log("Seed complete.");
  console.log("  admin@example.com / admin123");
  console.log("  methodist@example.com / method123");
  console.log("  teacher@example.com / teach123  (TEACHER+METHODIST)");
  console.log("  anna|boris|kira@example.com / student123");
  console.log("  invite token for 10A:", invite.token);
  console.log("  demo token (linear test):", testLinear.demoToken);
  void testMixed;
  void admin;
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
