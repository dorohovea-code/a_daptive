import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  await prisma.response.deleteMany();
  await prisma.studentAbility.deleteMany();
  await prisma.item.deleteMany();
  await prisma.subdomain.deleteMany();
  await prisma.groupCourse.deleteMany();
  await prisma.user.deleteMany();
  await prisma.student.deleteMany();
  await prisma.studentGroup.deleteMany();
  await prisma.course.deleteMany();

  const algebra = await prisma.course.create({
    data: {
      slug: "algebra-1",
      title: "Algebra I",
      description: "Linear and quadratic relationships, equations, and graphs.",
      subdomains: {
        create: [
          { slug: "linear", title: "Linear functions" },
          { slug: "quadratic", title: "Quadratic functions" },
        ],
      },
    },
    include: { subdomains: true },
  });

  const calculus = await prisma.course.create({
    data: {
      slug: "calc-intro",
      title: "Introduction to Calculus",
      description: "Limits and the derivative as an instantaneous rate of change.",
      subdomains: {
        create: [{ slug: "derivatives", title: "Derivatives" }],
      },
    },
    include: { subdomains: true },
  });

  const linear = algebra.subdomains.find((s) => s.slug === "linear")!;
  const quadratic = algebra.subdomains.find((s) => s.slug === "quadratic")!;
  const derivatives = calculus.subdomains.find((s) => s.slug === "derivatives")!;

  const items = [
    {
      subdomainId: linear.id,
      title: "Value at a point (easy)",
      difficulty: -2.2,
      stem: "Given $y = x + 3$, what is $y$ when $x = 2$?",
      answerSpec: { type: "numeric" as const, answer: 5, tolerance: 0 },
    },
    {
      subdomainId: linear.id,
      title: "Slope of a line",
      difficulty: -1.5,
      stem: "The line is given by $y = 2x + 1$. What is the **slope**?",
      answerSpec: { type: "numeric" as const, answer: 2, tolerance: 0 },
    },
    {
      subdomainId: linear.id,
      title: "Y-intercept",
      difficulty: -1.0,
      stem: "In $y = -3x + 7$, what is the y-intercept (constant term)?",
      answerSpec: { type: "numeric" as const, answer: 7, tolerance: 0 },
    },
    {
      subdomainId: linear.id,
      title: "Graph: y-intercept",
      difficulty: -0.4,
      stem: `The graph below shows $y = -\\frac{1}{2}x + 1$.

:::graph
{"fn":"-0.5*x+1","xMin":-4,"xMax":4,"yMin":-2,"yMax":4,"label":"y = −½x + 1"}
:::

Where does the graph meet the $y$-axis? Enter the ordinate.`,
      answerSpec: { type: "numeric" as const, answer: 1, tolerance: 0 },
    },
    {
      subdomainId: linear.id,
      title: "Solve an equation",
      difficulty: 0.2,
      stem: "Solve $3x - 5 = 4$. Enter $x$.",
      answerSpec: { type: "numeric" as const, answer: 3, tolerance: 0 },
    },
    {
      subdomainId: linear.id,
      title: "Slope from two points",
      difficulty: 0.8,
      stem: "A line passes through $(1,\\,2)$ and $(3,\\,8)$. What is the slope?",
      answerSpec: { type: "numeric" as const, answer: 3, tolerance: 0 },
    },
    {
      subdomainId: linear.id,
      title: "Graph: zero of the function",
      difficulty: 1.2,
      stem: `On the graph of $y = 2x - 4$:

:::graph
{"fn":"2*x-4","xMin":-1,"xMax":5,"yMin":-5,"yMax":5,"label":"y = 2x − 4"}
:::

For which $x$ is the function zero?`,
      answerSpec: { type: "numeric" as const, answer: 2, tolerance: 0 },
    },
    {
      subdomainId: linear.id,
      title: "Equation from point and slope",
      difficulty: 1.6,
      stem: "A line has slope $m = -2$ and passes through $(1,\\,5)$. What is $b$ in $y = mx + b$?",
      answerSpec: { type: "numeric" as const, answer: 7, tolerance: 0 },
    },
    {
      subdomainId: linear.id,
      title: "System: sum of unknowns",
      difficulty: 2.0,
      stem: "Solve $\\begin{cases} x + y = 10 \\\\ x - y = 2 \\end{cases}$. What is the **sum** $x + y$?",
      answerSpec: { type: "numeric" as const, answer: 10, tolerance: 0 },
    },
    {
      subdomainId: quadratic.id,
      title: "Direction of opening",
      difficulty: -2.0,
      stem: "The parabola $y = x^2 + 1$ opens:",
      answerSpec: {
        type: "mcq" as const,
        options: ["upward", "downward", "horizontally", "undefined"],
        answer: "upward",
      },
    },
    {
      subdomainId: quadratic.id,
      title: "Evaluate a square",
      difficulty: -1.4,
      stem: "Compute $3^2 - 1$.",
      answerSpec: { type: "numeric" as const, answer: 8, tolerance: 0 },
    },
    {
      subdomainId: quadratic.id,
      title: "Vertex of a parabola",
      difficulty: -0.5,
      stem: `Consider $y = x^2 - 4x + 3$.

:::graph
{"fn":"x*x-4*x+3","xMin":-1,"xMax":5,"yMin":-2,"yMax":6,"label":"y = x² − 4x + 3"}
:::

What is the **x-coordinate of the vertex**?`,
      answerSpec: { type: "numeric" as const, answer: 2, tolerance: 0 },
    },
    {
      subdomainId: quadratic.id,
      title: "Discriminant",
      difficulty: 0.0,
      stem: "For $x^2 - 5x + 6 = 0$, the discriminant equals:",
      answerSpec: {
        type: "mcq" as const,
        options: ["1", "13", "25", "36"],
        answer: "1",
      },
    },
    {
      subdomainId: quadratic.id,
      title: "Sum of roots (Vieta)",
      difficulty: 0.6,
      stem: "For the monic equation $x^2 - 5x + 6 = 0$, the sum of the roots is:",
      answerSpec: { type: "numeric" as const, answer: 5, tolerance: 0 },
    },
    {
      subdomainId: quadratic.id,
      title: "Vertex y-coordinate from graph",
      difficulty: 1.1,
      stem: `For $y = -x^2 + 4$:

:::graph
{"fn":"-x*x+4","xMin":-3,"xMax":3,"yMin":-2,"yMax":5,"label":"y = −x² + 4"}
:::

What is the **y-coordinate of the vertex**?`,
      answerSpec: { type: "numeric" as const, answer: 4, tolerance: 0 },
    },
    {
      subdomainId: quadratic.id,
      title: "Product of roots",
      difficulty: 1.5,
      stem: "By Vieta's formulas for $x^2 + 3x - 10 = 0$, the product of the roots is:",
      answerSpec: { type: "numeric" as const, answer: -10, tolerance: 0 },
    },
    {
      subdomainId: quadratic.id,
      title: "Number of real roots",
      difficulty: 1.9,
      stem: "How many real roots does $x^2 + 2x + 5 = 0$ have?",
      answerSpec: {
        type: "mcq" as const,
        options: ["0", "1", "2", "infinitely many"],
        answer: "0",
      },
    },
    {
      subdomainId: quadratic.id,
      title: "Shifted parabola",
      difficulty: 2.2,
      stem: "The graph of $y = (x-3)^2 + 2$ is a shift of $y = x^2$. What is the **x-coordinate** of the new vertex?",
      answerSpec: { type: "numeric" as const, answer: 3, tolerance: 0 },
    },
    {
      subdomainId: derivatives.id,
      title: "Derivative of a constant",
      difficulty: -1.8,
      stem: "What is $\\frac{d}{dx}(5)$?",
      answerSpec: { type: "numeric" as const, answer: 0, tolerance: 0 },
    },
    {
      subdomainId: derivatives.id,
      title: "Power rule",
      difficulty: -1.0,
      stem: "Find $\\frac{d}{dx}\\left(x^3\\right)$. Enter an expression (e.g. `3x^2`).",
      answerSpec: {
        type: "short" as const,
        answer: "3x^2",
        ignoreCase: true,
      },
    },
    {
      subdomainId: derivatives.id,
      title: "Derivative of a linear function",
      difficulty: -0.3,
      stem: "Find $f'(x)$ if $f(x) = 4x - 1$. Enter a number.",
      answerSpec: { type: "numeric" as const, answer: 4, tolerance: 0 },
    },
    {
      subdomainId: derivatives.id,
      title: "Tangent: sin at zero",
      difficulty: 0.4,
      stem: `The function $f(x) = \\sin x$ near zero:

:::graph
{"fn":"sin(x)","xMin":-3.14,"xMax":3.14,"yMin":-1.5,"yMax":1.5,"label":"y = sin x"}
:::

What is $f'(0)$?`,
      answerSpec: { type: "numeric" as const, answer: 1, tolerance: 0 },
    },
    {
      subdomainId: derivatives.id,
      title: "Power rule exponent",
      difficulty: 0.9,
      stem: "If $f(x) = x^5$, then $f'(x) = nx^{n-1}$. What is the exponent $n-1$?",
      answerSpec: { type: "numeric" as const, answer: 4, tolerance: 0 },
    },
    {
      subdomainId: derivatives.id,
      title: "Derivative of cosine at zero",
      difficulty: 1.3,
      stem: `Graph of $y = \\cos x$:

:::graph
{"fn":"cos(x)","xMin":-3.14,"xMax":3.14,"yMin":-1.5,"yMax":1.5,"label":"y = cos x"}
:::

What is $\\frac{d}{dx}\\cos x$ at $x = 0$?`,
      answerSpec: { type: "numeric" as const, answer: 0, tolerance: 0 },
    },
    {
      subdomainId: derivatives.id,
      title: "Tangent to a parabola",
      difficulty: 1.8,
      stem: "For $f(x) = x^2$, find the slope of the tangent at $x = 3$ (that is, $f'(3)$).",
      answerSpec: { type: "numeric" as const, answer: 6, tolerance: 0 },
    },
    {
      subdomainId: derivatives.id,
      title: "Second derivative",
      difficulty: 2.4,
      stem: "Given $f(x) = x^3 - 6x$. What is $f''(x)$? Enter the coefficient $c$ in $f''(x) = cx$.",
      answerSpec: { type: "numeric" as const, answer: 6, tolerance: 0 },
    },
  ];

  await prisma.item.createMany({
    data: items.map((it) => ({
      subdomainId: it.subdomainId,
      title: it.title,
      difficulty: it.difficulty,
      stem: it.stem,
      answerSpec: JSON.stringify(it.answerSpec),
    })),
  });

  const byBand = {
    easy: items.filter((i) => i.difficulty < -0.5).length,
    medium: items.filter((i) => i.difficulty >= -0.5 && i.difficulty <= 1).length,
    hard: items.filter((i) => i.difficulty > 1).length,
  };
  console.log(
    `Seeded ${items.length} items (easy≈${byBand.easy}, mid≈${byBand.medium}, hard≈${byBand.hard}).`,
  );

  const groupA = await prisma.studentGroup.create({
    data: { name: "10A — Algebra" },
  });
  const groupB = await prisma.studentGroup.create({
    data: { name: "11B — Calculus" },
  });
  const openGroup = await prisma.studentGroup.create({
    data: { name: "Open registration" },
  });

  await prisma.groupCourse.createMany({
    data: [
      { groupId: groupA.id, courseId: algebra.id },
      { groupId: groupB.id, courseId: calculus.id },
      { groupId: groupB.id, courseId: algebra.id },
      { groupId: openGroup.id, courseId: algebra.id },
      { groupId: openGroup.id, courseId: calculus.id },
    ],
  });

  await prisma.student.createMany({
    data: [
      {
        name: "Anna Ivanova",
        email: "anna@example.com",
        groupId: groupA.id,
      },
      {
        name: "Boris Petrov",
        email: "boris@example.com",
        groupId: groupA.id,
      },
      {
        name: "Kira Smirnova",
        email: "kira@example.com",
        groupId: groupB.id,
      },
    ],
  });

  const students = await prisma.student.findMany();
  const studentPassword = await bcrypt.hash("student123", 10);
  const adminPassword = await bcrypt.hash("admin123", 10);

  await prisma.user.create({
    data: {
      email: "admin@example.com",
      name: "System Admin",
      passwordHash: adminPassword,
      role: "ADMIN",
    },
  });

  for (const s of students) {
    await prisma.user.create({
      data: {
        email: s.email,
        name: s.name,
        passwordHash: studentPassword,
        role: "STUDENT",
        studentId: s.id,
      },
    });
  }

  console.log("Seeded courses, groups, students, and demo users.");
  console.log("  admin@example.com / admin123");
  console.log("  anna|boris|kira@example.com / student123");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
