import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db';
import { SiteSettings } from '../models/SiteSettings';
import { User } from '../models/User';

async function seed() {
  await connectDB();

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@codeforestit.com';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe123!';
  const adminName = process.env.SEED_ADMIN_NAME || 'Super Admin';

  const existingAdmin = await User.findOne({ email: adminEmail.toLowerCase() });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await User.create({
      name: adminName,
      email: adminEmail.toLowerCase(),
      passwordHash,
      role: 'super_admin',
      status: 'active',
    });
    console.log(`✅ Seeded initial super_admin: ${adminEmail}`);
  } else {
    console.log(`ℹ️ super_admin already exists: ${adminEmail}`);
  }

  const existingSettings = await SiteSettings.findOne({ key: 'global' });
  if (!existingSettings) {
    await SiteSettings.create({
      key: 'global',
      heroTitle: {
        en: 'Software Built for Measurable Business ROI',
        bn: 'ব্যবসায়িক ROI-এর জন্য আধুনিক সফটওয়্যার সমাধান',
      },
      heroSubtitle: {
        en: 'Productized services, custom software, and cross-platform SaaS across Web, Android, and iOS.',
        bn: 'ওয়েব, অ্যান্ড্রয়েড ও আইওএস-এ প্রোডাক্টাইজড সার্ভিস, কাস্টম সফটওয়্যার এবং SaaS সমাধান।',
      },
      whatsappUrl: 'https://wa.me/8801700000000',
      calendlyUrl: 'https://calendly.com/codeforestit/discovery',
      contactEmail: 'hello@codeforestit.com',
      socialLinks: {
        facebook: 'https://facebook.com/codeforestit',
        linkedin: 'https://linkedin.com/company/codeforestit',
        github: 'https://github.com/codeforestit',
      },
      defaultSeo: {
        metaTitle: {
          en: 'Code Forest IT | ROI-First Software & SaaS Development',
          bn: 'কোড ফরেস্ট আইটি | ব্যবসায়িক ROI-ভিত্তিক সফটওয়্যার ও SaaS',
        },
        metaDescription: {
          en: 'Save time, reduce errors, and scale faster with Code Forest IT.',
          bn: 'সময় বাঁচান, ভুল কমান এবং কোড ফরেস্ট আইটি-র সাথে ব্যবসা বাড়ান।',
        },
      },
    });
    console.log('✅ Seeded default global site_settings');
  } else {
    console.log('ℹ️ global site_settings already exists');
  }

  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('❌ Seed failed:', err);
  await disconnectDB().catch(() => undefined);
  process.exit(1);
});
