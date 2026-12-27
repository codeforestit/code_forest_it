import { CheckCircle2, Cpu, Shield, Target } from 'lucide-react';
import { AnimatedBadge } from '@/components/ui/AnimatedBadge';
import { Link } from '@/i18n/routing';

const TECH_STACK = [
  'Next.js & React',
  'TypeScript',
  'Node.js & Express.js',
  'MongoDB Atlas',
  'Flutter / React Native (Android & iOS)',
  'Cloudflare & Tailwind CSS',
];

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'ROI & Workflow Discovery',
    desc: 'We audit your manual bottlenecks and define measurable time/cost savings before writing code.',
  },
  {
    step: '02',
    title: 'Fixed-Scope Blueprint',
    desc: 'Clear deliverables, fixed timeline, and transparent BDT/USD pricing with zero hidden surprises.',
  },
  {
    step: '03',
    title: 'Cross-Platform Build & QA',
    desc: 'Clean, secure engineering across Web, Android, and iOS with automated testing.',
  },
  {
    step: '04',
    title: 'Launch, Training & SLA Support',
    desc: 'Smooth deployment, team onboarding, and ongoing monitoring.',
  },
];

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
      <div className="max-w-3xl">
        <AnimatedBadge>About Code Forest IT</AnimatedBadge>
        <h1 className="mt-4 text-4xl font-extrabold text-white">
          Bridging High-Cost Custom Engineering and Cheap, Unreliable Scripts
        </h1>
        <p className="mt-4 text-slate-400">
          Code Forest IT is a software and SaaS development company serving Bangladesh and
          international clients. Our mission is simple: deliver measurable Business ROI—saving time,
          eliminating manual errors, and giving owners mobile control on Web, Android, and iOS.
        </p>
      </div>

      <div className="mt-12 grid gap-5 md:grid-cols-3">
        <div className="rounded-3xl border border-blue-500/20 bg-[#080e1e] p-6 transition hover:border-sky-400/40">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500/15 text-sky-400">
            <Target className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-white">ROI-First Philosophy</h2>
          <p className="mt-2 text-sm text-slate-400">
            Every feature is justified by business impact—hours saved, leakage cut, or revenue
            accelerated.
          </p>
        </div>
        <div className="rounded-3xl border border-blue-500/20 bg-[#080e1e] p-6 transition hover:border-sky-400/40">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500/15 text-sky-400">
            <Shield className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-white">Security & Reliability</h2>
          <p className="mt-2 text-sm text-slate-400">
            Role-based access, audit trails, bot protection, and production-grade cloud architecture.
          </p>
        </div>
        <div className="rounded-3xl border border-blue-500/20 bg-[#080e1e] p-6 transition hover:border-sky-400/40">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500/15 text-sky-400">
            <Cpu className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-white">Modern Core Stack</h2>
          <p className="mt-2 text-sm text-slate-400">
            Built with proven, maintainable technologies for fast 4G performance and global scale.
          </p>
        </div>
      </div>

      <section className="mt-14 rounded-3xl border border-blue-500/20 bg-[#080e1e] p-8">
        <h2 className="text-2xl font-bold text-white">Core Technology Stack</h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TECH_STACK.map((tech) => (
            <div
              key={tech}
              className="flex items-center gap-2.5 rounded-2xl border border-blue-500/15 bg-[#050914] px-4 py-3 text-sm font-medium text-slate-200"
            >
              <CheckCircle2 className="h-4 w-4 text-sky-400" />
              <span>{tech}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-2xl font-bold text-white">Our 4-Step Delivery Process</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {PROCESS_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-3xl border border-blue-500/20 bg-[#080e1e] p-6 transition hover:border-sky-400/40"
            >
              <span className="text-xs font-bold tracking-wider text-sky-400">
                STEP {item.step}
              </span>
              <h3 className="mt-2 text-lg font-bold text-white">{item.title}</h3>
              <p className="mt-2 text-sm text-slate-400">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-14 rounded-3xl border border-blue-500/30 bg-gradient-to-r from-[#081024] to-[#0a1634] p-8 sm:flex sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Ready to automate your operations?</h2>
          <p className="mt-1 text-sm text-slate-400">
            Book a free consultation and get a clear ROI roadmap.
          </p>
        </div>
        <Link
          href="/contact"
          className="mt-4 inline-block rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-6 py-3 text-sm font-bold text-white shadow-[0_0_22px_rgba(59,130,246,0.35)] transition hover:brightness-110 sm:mt-0"
        >
          Book a Free Consultation
        </Link>
      </div>
    </main>
  );
}
