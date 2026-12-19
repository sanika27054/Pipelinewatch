const crypto = require('crypto');
const env = require('./config/env');
const connectDb = require('./config/db');
const Pipeline = require('./models/Pipeline');
const Build = require('./models/Build');
const User = require('./models/User');
const { hashPassword } = require('./utils/password');
const { passwordSchema } = require('./validators/schemas');
const { recordBuild } = require('./services/buildService');

const projects = [
  { name: 'api-gateway', repoUrl: 'https://github.com/acme/api-gateway', failRate: 0.15, base: 95 },
  { name: 'web-frontend', repoUrl: 'https://github.com/acme/web-frontend', failRate: 0.3, base: 150 },
  { name: 'payments-service', repoUrl: 'https://github.com/acme/payments-service', failRate: 0.08, base: 210 },
];

const branches = ['main', 'main', 'develop', 'feature/checkout', 'fix/timeout'];
const hour = 60 * 60 * 1000;

async function seed() {
  await connectDb(env.mongoUri);
  const firstUser = (await User.countDocuments()) === 0;
  const email = process.env.SEED_USER_EMAIL;
  const password = process.env.SEED_USER_PASSWORD;
  if (!email || !passwordSchema.safeParse(password).success) {
    throw new Error(
      'Set SEED_USER_EMAIL and a strong SEED_USER_PASSWORD with upper/lowercase letters, a number, and a special character'
    );
  }
  let owner = await User.findOne({ email: email.toLowerCase() });
  if (!owner) {
    owner = await User.create({
      name: 'PipelineWatch Demo',
      email: email.toLowerCase(),
      passwordHash: await hashPassword(password),
    });
  }
  if (firstUser) {
    await Pipeline.updateMany(
      { $or: [{ owner: { $exists: false } }, { owner: null }] },
      { $set: { owner: owner._id } }
    );
  }
  const previousPipelines = await Pipeline.find({ owner: owner._id }).select('_id').lean();
  await Promise.all([
    Build.deleteMany({ pipeline: { $in: previousPipelines.map((pipeline) => pipeline._id) } }),
    Pipeline.deleteMany({ owner: owner._id }),
  ]);

  for (const project of projects) {
    const pipeline = await Pipeline.create({ name: project.name, repoUrl: project.repoUrl, owner: owner._id });
    const count = 36;

    for (let i = 0; i < count; i++) {
      const startedAt = new Date(Date.now() - (count - i) * 5 * hour);
      const status = Math.random() < project.failRate ? 'failed' : 'success';
      const jitter = Math.round((Math.random() - 0.4) * 60);

      const build = await recordBuild(pipeline._id, {
        status,
        branch: branches[Math.floor(Math.random() * branches.length)],
        commit: crypto.randomBytes(4).toString('hex').slice(0, 7),
        durationSeconds: Math.max(20, project.base + jitter - (status === 'failed' ? 40 : 0)),
        startedAt,
      });
      await Build.updateOne({ _id: build._id }, { $set: { createdAt: startedAt } }, { timestamps: false });
    }
  }

  console.log(`Seeded ${projects.length} pipelines`);
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
