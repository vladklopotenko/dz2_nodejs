import express from 'express';
import { PrismaClient } from '@prisma/client';

const app = express();
const prisma = new PrismaClient();
const PORT = 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.set('view engine', 'ejs');

app.get('/', async (req, res) => {
  const { search = '', sort = 'newest', page = 1 } = req.query;

  const where = search ? { title: { contains: search } } : {};
  let orderBy = { createdAt: 'desc' };
  if (sort === 'oldest') orderBy = { createdAt: 'asc' };

  const perPage = 10;
  const pageNum = Number(page);
  const skip = (pageNum - 1) * perPage;

  const announcements = await prisma.announcement.findMany({
    where,
    orderBy,
    skip,
    take: perPage
  });

  const total = await prisma.announcement.count({ where });
  const totalPages = Math.ceil(total / perPage);

  res.render('index', { announcements, search, sort, currentPage: pageNum, totalPages });
});

app.get('/announcements', (req, res) => {
  res.render('new', { errors: {}, data: {} });
});

app.post('/announcements', async (req, res) => {
  const { title, description, price, category, contactInfo } = req.body;
  const errors = {};

  if (!title || title.trim().length < 5) errors.title = 'Назва мін 5 символів';
  if (!description || description.trim().length < 10) errors.description = 'Опис мін 10 символів';
  if (!contactInfo || contactInfo.trim().length < 5) errors.contactInfo = 'Контакт мін 5 символів';

  const validCategories = ['sale', 'service', 'job', 'other'];
  if (!validCategories.includes(category)) errors.category = 'Обери категорію';

  if (!price || isNaN(price) || Number(price) <= 0) errors.price = 'Ціна має бути > 0';

  if (Object.keys(errors).length > 0) return res.render('new', { errors, data: req.body });

  const announcement = await prisma.announcement.create({
    data: {
      title: title.trim(),
      description: description.trim(),
      price: Number(price),
      category,
      contactInfo: contactInfo.trim()
    }
  });

  res.redirect(`/announcements/${announcement.id}`);
});

app.get('/announcements/:id', async (req, res) => {
  const id = Number(req.params.id);
  const announcement = await prisma.announcement.findUnique({ where: { id } });

  if (!announcement) return res.status(404).render('404');
  res.render('announcement', { announcement });
});

app.delete('/announcements/:id', async (req, res) => {
  const id = Number(req.params.id);
  await prisma.announcement.delete({ where: { id } });
  res.status(204).end();
});

app.use((req, res) => res.status(404).render('404'));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error');
});

app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
