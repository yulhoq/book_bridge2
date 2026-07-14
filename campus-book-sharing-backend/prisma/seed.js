/* eslint-disable no-console */
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: 'Computer Science', slug: 'computer-science' },
  { name: 'Mathematics', slug: 'mathematics' },
  { name: 'Physics', slug: 'physics' },
  { name: 'Business & Economics', slug: 'business-economics' },
  { name: 'Literature', slug: 'literature' },
  { name: 'Engineering', slug: 'engineering' },
  { name: 'Biology & Life Sciences', slug: 'biology-life-sciences' },
  { name: 'History & Social Sciences', slug: 'history-social-sciences' },
];

async function main() {
  console.log('Seeding categories...');
  for (const category of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {},
      create: category,
    });
  }

  console.log('Seeding admin user...');
  const adminPasswordHash = await bcrypt.hash('ChangeMe123!', 12);
  await prisma.user.upsert({
    where: { universityEmail: 'admin@university.edu' },
    update: {},
    create: {
      universityEmail: 'admin@university.edu',
      studentId: 'ADMIN-0001',
      fullName: 'Platform Administrator',
      passwordHash: adminPasswordHash,
      isAdmin: true,
    },
  });

  console.log('Seed complete. Default admin: admin@university.edu / ChangeMe123! (change this immediately)');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
