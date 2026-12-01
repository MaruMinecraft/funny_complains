const bcrypt = require('bcryptjs')
const prisma = require('../src/db')

async function main() {
  const categories = ['Соседи', 'Учёба', 'Работа', 'Транспорт', 'Вселенская несправедливость']
  for (const name of categories) {
    await prisma.category.upsert({ where: { name }, update: {}, create: { name } })
  }

  const email = process.env.ADMIN_EMAIL || 'admin@bureau.test'
  const password = process.env.ADMIN_PASSWORD || 'admin12345'
  const admin = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { name: 'Главный Жалобщик', email, passwordHash: await bcrypt.hash(password, 10), role: 'ADMIN' },
  })

  if ((await prisma.complaint.count()) === 0) {
    const cat = await prisma.category.findFirst()
    await prisma.complaint.createMany({
      data: [
        { title: 'Кот занимает моё рабочее место', description: 'Сидит на клавиатуре и смотрит с осуждением.', authorId: admin.id, categoryId: cat.id },
        { title: 'Сосед сверлит в семь утра', description: 'Именно когда я решил изменить свою жизнь.', authorId: admin.id, categoryId: cat.id },
      ],
    })
  }
}

main().then(() => prisma.$disconnect()).catch((e) => { console.error(e); process.exit(1) })