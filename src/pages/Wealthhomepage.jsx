import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Mail, Target, Landmark, TrendingUp, Bot, FileText, ShieldCheck, Lock,
    Users, Check, X, Menu, ArrowRight, Sparkles, KeyRound, EyeOff, ChevronRight,
    Briefcase, Building2, HeartHandshake, ChevronDown
} from 'lucide-react';
import './Wealthhomepage.css';

/* ---------------------------------------------------------------------- */
/*  Static content                                                         */
/* ---------------------------------------------------------------------- */

const CATEGORY_STYLES = {
    'Food & Dining': { color: '#B14A5D' },
    'Income': { color: '#00E676' },
    'Debt & EMI': { color: '#FF9800' },
    'Transport': { color: '#00F0FF' },
    'Shopping': { color: '#7000FF' },
    'Transfers': { color: '#8B949E' },
};

const TRANSACTION_POOL = [
    { merchant: 'Swiggy', amount: '₹482', direction: 'debit', category: 'Food & Dining' },
    { merchant: 'Salary — Infosys Ltd', amount: '₹86,400', direction: 'credit', category: 'Income' },
    { merchant: 'HDFC EMI — Personal Loan', amount: '₹16,490', direction: 'debit', category: 'Debt & EMI' },
    { merchant: 'Uber', amount: '₹214', direction: 'debit', category: 'Transport' },
    { merchant: 'Amazon', amount: '₹1,249', direction: 'debit', category: 'Shopping' },
    { merchant: 'UPI — Rahul Sharma', amount: '₹2,000', direction: 'debit', category: 'Transfers' },
    { merchant: 'Freelance payout — Upwork', amount: '₹18,300', direction: 'credit', category: 'Income' },
    { merchant: 'Zomato', amount: '₹356', direction: 'debit', category: 'Food & Dining' },
    { merchant: 'Blue Dart — Bike parts', amount: '₹899', direction: 'debit', category: 'Shopping' },
    { merchant: 'Axis Bank — Home Loan EMI', amount: '₹28,120', direction: 'debit', category: 'Debt & EMI' },
];

const FEATURES = [
    {
        icon: Mail,
        title: 'Automatic ledger & email capture',
        body: "Connect Gmail or Outlook once, read-only, via OAuth2 — never a password. Every UPI alert, bank email, and payment receipt is read the moment it lands and turned into a categorized ledger entry.",
    },
    {
        icon: Target,
        title: 'Goal engine',
        body: "Set a goal — a bike, a house down payment, an emergency fund — and get a live feasibility score based on how you actually save, not a flat average. We allocate surplus automatically.",
    },
    {
        icon: Landmark,
        title: 'Debt & EMI tracking',
        body: "Log a home loan or a personal loan and see the full amortization schedule. The Debt-Goal Optimizer tells you when an extra ₹10,000 is better spent prepaying a loan.",
    },
    {
        icon: TrendingUp,
        title: 'Predictive cash flow',
        body: "A 30/60/90-day balance forecast built for real income patterns, salaried or freelance, so a tight week shows up on your radar before it happens.",
    },
    {
        icon: Bot,
        title: 'AI financial coach',
        body: "Ask it anything about your own money: “Can I slow down my EMI prepayment this month?” Answers are grounded in your real transactions and goals.",
    },
    {
        icon: FileText,
        title: 'Monthly statements',
        body: "A clean PDF and HTML statement lands in your inbox every month on its own — income, spending by category, goal progress, and loan position.",
    },
];

const COMPARE_ROWS = [
    { label: 'Linked email accounts', free: '1 (daily sync)', premium: 'Unlimited, real-time' },
    { label: 'Transaction history', free: '90 days', premium: 'Unlimited' },
    { label: 'Goals', free: '2, manual split', premium: 'Unlimited + auto-allocation' },
    { label: 'Loans / EMI tracked', free: '1', premium: 'Unlimited + prepayment optimizer' },
    { label: 'Monthly statement', free: 'Plain HTML email', premium: 'Branded PDF + HTML, archived' },
    { label: 'AI categorization', free: 'Rule-based only', premium: 'Full AI cascade' },
    { label: 'AI financial coach chat', free: false, premium: true },
    { label: 'Predictive cash flow', free: false, premium: true },
    { label: 'Fraud / anomaly alerts', free: 'Basic thresholds', premium: 'ML-driven, explained' },
    { label: 'Household shared ledger', free: false, premium: 'Up to 4 members' },
];

const SECURITY_POINTS = [
    {
        icon: KeyRound,
        title: 'OAuth2, never your password',
        body: 'We connect to Gmail or Outlook through their own sign-in screen. Your email password never touches our servers.',
    },
    {
        icon: Lock,
        title: 'Encrypted at rest and in transit',
        body: 'AES-256 for stored data, TLS 1.3 for everything in motion, including traffic between our own internal services.',
    },
    {
        icon: EyeOff,
        title: 'We read receipts, not inboxes',
        body: 'Only messages from a fixed list of banks and payment apps are ever opened. The raw email is processed in memory and discarded.',
    },
    {
        icon: ShieldCheck,
        title: 'Revoke access in one tap',
        body: 'Disconnect a mailbox any time and its access token is revoked immediately, both on our side and with the provider.',
    },
];

const STEPS = [
    { n: '01', title: 'Connect your inbox', body: 'Sign in with Google or Microsoft in a few taps. Read-only access, revocable any time.' },
    { n: '02', title: 'We read the receipts', body: 'UPI alerts, bank debits, EMI notices — parsed into structured entries within minutes of arriving.' },
    { n: '03', title: 'Your money organizes itself', body: 'Categorized, matched to goals and loans, and rolled into a forecast — no spreadsheet required.' },
];

const USE_CASES = [
    {
        icon: Briefcase,
        tag: 'For Freelancers',
        title: 'Tame irregular income',
        body: 'When your income fluctuates, flat averages fail. Ledgerly builds dynamic 90-day cash flow forecasts based on invoice patterns, so you always know when to save and when you can spend.'
    },
    {
        icon: Building2,
        title: 'Optimize your salary',
        tag: 'For Professionals',
        body: 'RSUs, bonuses, and fixed paydays. See exactly where your money leaks, auto-allocate to goals before you spend it, and figure out the optimal time to prepay that home loan.'
    },
    {
        icon: HeartHandshake,
        title: 'Sync the household',
        tag: 'For Families',
        body: 'Connect up to 4 accounts. See a combined ledger for shared expenses, without merging bank accounts. Stop asking "did you pay the electricity bill?" — it\'s already logged.'
    }
];

const FAQS = [
    { q: 'Does Ledgerly have access to my bank account?', a: 'No. Ledgerly only connects to your email (Gmail/Outlook) via read-only OAuth2. It cannot initiate transactions, read passwords, or access your bank portal. We parse transaction receipts and alerts.' },
    { q: 'Is my data sold to third parties or used for ads?', a: 'Never. Our business model is a simple SaaS subscription. We do not sell data, we do not show ads, and we do not recommend third-party financial products for affiliate commissions.' },
    { q: 'What happens if I disconnect my email?', a: 'The OAuth token is instantly revoked. No new data can be synced. You can choose to retain your historical ledger or wipe it completely with one click in your account settings.' },
    { q: 'Does it work for both business and personal expenses?', a: 'Yes. The AI automatically categorizes typical personal expenses and business tools (like AWS or Adobe), and you can set custom rules to separate them.' },
];

/* ---------------------------------------------------------------------- */
/*  Animation Variants                                                     */
/* ---------------------------------------------------------------------- */

const fadeInUp = {
    hidden: { opacity: 0, y: 40 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } }
};

const staggerContainer = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.15 } }
};

/* ---------------------------------------------------------------------- */
/*  Main component                                                         */
/* ---------------------------------------------------------------------- */

export default function WealthHomepage() {
    const [scrolled, setScrolled] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const navigate = useNavigate();
    const [billing, setBilling] = useState('monthly');
    const [feed, setFeed] = useState(() => TRANSACTION_POOL.slice(0, 4).map((t, i) => ({ ...t, id: `seed-${i}` })));
    const [openFaq, setOpenFaq] = useState(null);
    const poolIndex = useRef(4);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', onScroll);
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        const id = setInterval(() => {
            const next = TRANSACTION_POOL[poolIndex.current % TRANSACTION_POOL.length];
            poolIndex.current += 1;
            setFeed((prev) => [{ ...next, id: `${Date.now()}` }, ...prev].slice(0, 5));
        }, 3000);
        return () => clearInterval(id);
    }, []);

    const scrollTo = useCallback((id) => {
        setMenuOpen(false);
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, []);

    const openAuth = (view) => {
        setMenuOpen(false);
        navigate('/' + view);
    };

    const toggleFaq = (idx) => {
        setOpenFaq(openFaq === idx ? null : idx);
    };

    return (
        <div className="wm-home">
            {/* ---------------- Nav ---------------- */}
            <header className={`nav ${scrolled ? 'is-scrolled' : ''}`}>
                <div className="nav__brand">
                    <span className="nav__mark">₹</span>
                    Ledgerly
                </div>
                <nav className="nav__links">
                    <button className="link" onClick={() => scrollTo('features')}>Product</button>
                    <button className="link" onClick={() => scrollTo('how-it-works')}>How it works</button>
                    <button className="link" onClick={() => scrollTo('pricing')}>Pricing</button>
                    <button className="link" onClick={() => scrollTo('security')}>Security</button>
                </nav>
                <div className="nav__actions">
                    <button className="btn btn--ghost" onClick={() => openAuth('login')}>Log in</button>
                    <button className="btn btn--accent" onClick={() => openAuth('signup')}>Get started free</button>
                    <button className="nav__burger" aria-label="Open menu" onClick={() => setMenuOpen((v) => !v)}>
                        <Menu size={24} />
                    </button>
                </div>
            </header>

            <AnimatePresence>
                {menuOpen && (
                    <motion.div 
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="wrap" 
                        style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 24, paddingTop: 12 }}
                    >
                        <button className="link" onClick={() => scrollTo('features')} style={{ background: 'none', border: 'none', textAlign: 'left', fontSize: '1.1rem', color: '#fff' }}>Product</button>
                        <button className="link" onClick={() => scrollTo('how-it-works')} style={{ background: 'none', border: 'none', textAlign: 'left', fontSize: '1.1rem', color: '#fff' }}>How it works</button>
                        <button className="link" onClick={() => scrollTo('pricing')} style={{ background: 'none', border: 'none', textAlign: 'left', fontSize: '1.1rem', color: '#fff' }}>Pricing</button>
                        <button className="link" onClick={() => scrollTo('security')} style={{ background: 'none', border: 'none', textAlign: 'left', fontSize: '1.1rem', color: '#fff' }}>Security</button>
                        <button className="btn btn--ghost btn--block" onClick={() => openAuth('login')}>Log in</button>
                        <button className="btn btn--accent btn--block" onClick={() => openAuth('signup')}>Get started free</button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ---------------- Hero ---------------- */}
            <section className="hero">
                <div className="hero__grid">
                    <motion.div 
                        initial="hidden"
                        animate="visible"
                        variants={staggerContainer}
                    >
                        <motion.div variants={fadeInUp}>
                            <span className="eyebrow"><span className="eyebrow__dot" />Zero-entry finance</span>
                        </motion.div>
                        <motion.h1 variants={fadeInUp}>
                            Your money,<br />organizing <span className="text-gradient-accent">itself.</span>
                        </motion.h1>
                        <motion.p className="hero__sub" variants={fadeInUp}>
                            Connect your inbox once. Every UPI payment, bank alert, and EMI debit turns into a
                            categorized ledger entry automatically — so your goals, your debt payoff plan, and your
                            cash flow forecast run on real data.
                        </motion.p>
                        <motion.div className="hero__cta" variants={fadeInUp}>
                            <button className="btn btn--accent" onClick={() => openAuth('signup')}>
                                Get started free <ArrowRight size={18} />
                            </button>
                            <button className="btn btn--ghost" onClick={() => scrollTo('how-it-works')}>
                                See how it works
                            </button>
                        </motion.div>
                    </motion.div>

                    <motion.div 
                        className="hero__visual" 
                        aria-hidden="true"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                    >
                        <div className="feed__head">
                            <div className="feed__label">
                                <Mail size={16} />
                                Auto-captured from inbox
                            </div>
                            <div className="feed__live">
                                <span className="eyebrow__dot" />
                                Live
                            </div>
                        </div>
                        <div className="feed__list">
                            <AnimatePresence>
                                {feed.map((t, i) => (
                                    <motion.div
                                        key={t.id}
                                        layout
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1 - (i * 0.15), x: 0 }}
                                        exit={{ opacity: 0, scale: 0.9 }}
                                        transition={{ duration: 0.4 }}
                                        className="feed__row"
                                    >
                                        <div className="feed__row-left">
                                            <div className="feed__glyph">{t.merchant.charAt(0)}</div>
                                            <div style={{ minWidth: 0 }}>
                                                <span className="feed__merchant">{t.merchant}</span>
                                                <span className="feed__cat" style={CATEGORY_STYLES[t.category]}>
                                                    {t.category}
                                                </span>
                                            </div>
                                        </div>
                                        <span
                                            className="feed__amount"
                                            style={{ color: t.direction === 'credit' ? '#00E676' : '#FFFFFF' }}
                                        >
                                            {t.direction === 'credit' ? '+' : '−'}{t.amount}
                                        </span>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* ---------------- Ecosystem Marquee ---------------- */}
            <div className="trust">
                <div className="trust__title">Seamlessly extracts data from</div>
                <div className="marquee-container">
                    <motion.div 
                        className="marquee-content"
                        animate={{ x: [0, -1000] }}
                        transition={{ repeat: Infinity, duration: 25, ease: "linear" }}
                    >
                        {/* Repeated for smooth loop */}
                        {[...Array(3)].map((_, i) => (
                            <React.Fragment key={i}>
                                <div className="trust__item">HDFC Bank</div>
                                <div className="trust__item">SBI</div>
                                <div className="trust__item">ICICI Bank</div>
                                <div className="trust__item">Swiggy</div>
                                <div className="trust__item">Zomato</div>
                                <div className="trust__item">Amazon</div>
                                <div className="trust__item">Uber</div>
                                <div className="trust__item">Google Pay</div>
                                <div className="trust__item">PhonePe</div>
                            </React.Fragment>
                        ))}
                    </motion.div>
                </div>
            </div>

            {/* ---------------- How it works ---------------- */}
            <section id="how-it-works">
                <div className="wrap">
                    <motion.div 
                        className="section__head"
                        initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={fadeInUp}
                    >
                        <span className="section__eyebrow">How it works</span>
                        <h2 className="section__title text-gradient">Three steps. Then it runs on its own.</h2>
                    </motion.div>
                    
                    <motion.div 
                        className="steps"
                        initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer}
                    >
                        {STEPS.map((s) => (
                            <motion.div className="step-card" key={s.n} variants={fadeInUp}>
                                <div className="step-card__n">{s.n}</div>
                                <h3>{s.title}</h3>
                                <p>{s.body}</p>
                            </motion.div>
                        ))}
                    </motion.div>
                </div>
            </section>

            {/* ---------------- Use Cases ---------------- */}
            <section style={{ background: 'var(--bg-secondary)', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
                <div className="wrap">
                    <motion.div 
                        className="section__head section__head--center"
                        initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={fadeInUp}
                    >
                        <span className="section__eyebrow">Built for you</span>
                        <h2 className="section__title text-gradient">Financial clarity, whoever you are.</h2>
                    </motion.div>

                    <motion.div 
                        className="usecases-grid"
                        initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer}
                    >
                        {USE_CASES.map((uc, i) => (
                            <motion.div className="usecase-card" key={i} variants={fadeInUp}>
                                <div className="usecase-card__img">
                                    <uc.icon size={48} color="var(--accent-primary)" opacity={0.8} />
                                </div>
                                <div className="usecase-card__body">
                                    <span className="usecase-card__tag">{uc.tag}</span>
                                    <h3>{uc.title}</h3>
                                    <p>{uc.body}</p>
                                </div>
                            </motion.div>
                        ))}
                    </motion.div>
                </div>
            </section>

            {/* ---------------- Features ---------------- */}
            <section id="features">
                <div className="wrap">
                    <motion.div 
                        className="section__head"
                        initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={fadeInUp}
                    >
                        <span className="section__eyebrow">What you get</span>
                        <h2 className="section__title text-gradient">Everything a wealth manager tracks, without the manager.</h2>
                        <p className="section__sub">
                            One ledger feeds every other feature — goals, debt payoff, forecasts, and statements all
                            read from the same automatically-captured data.
                        </p>
                    </motion.div>

                    <motion.div 
                        className="features-grid"
                        initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer}
                    >
                        {FEATURES.map((f) => (
                            <motion.div className="feature-card" key={f.title} variants={fadeInUp}>
                                <div className="feature-card__content">
                                    <div className="feature-card__icon"><f.icon size={24} /></div>
                                    <h3>{f.title}</h3>
                                    <p>{f.body}</p>
                                </div>
                            </motion.div>
                        ))}
                    </motion.div>
                </div>
            </section>

            {/* ---------------- Pricing ---------------- */}
            <section id="pricing" className="pricing-section">
                <div className="wrap">
                    <motion.div 
                        className="section__head section__head--center"
                        initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={fadeInUp}
                    >
                        <span className="section__eyebrow">Pricing</span>
                        <h2 className="section__title text-gradient">Free covers tracking. Premium covers decisions.</h2>
                        <p className="section__sub" style={{ margin: '20px auto', maxWidth: '600px' }}>
                            Start with the free plan for as long as you like. Upgrade when you want the platform to make decisions with you, not just show you numbers.
                        </p>
                    </motion.div>

                    <motion.div 
                        style={{ textAlign: 'center' }}
                        initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={fadeInUp}
                    >
                        <div className="billing-toggle">
                            <button className={billing === 'monthly' ? 'active' : ''} onClick={() => setBilling('monthly')}>Monthly</button>
                            <button className={billing === 'annual' ? 'active' : ''} onClick={() => setBilling('annual')}>
                                Annual <span className="save">save 30%</span>
                            </button>
                        </div>
                    </motion.div>

                    <motion.div 
                        className="plans"
                        initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer}
                    >
                        <motion.div className="plan-card" variants={fadeInUp}>
                            <div className="plan-card__name">Free</div>
                            <div className="plan-card__price">₹0</div>
                            <div className="plan-card__period">forever</div>
                            <ul className="plan-card__list">
                                <li><Check size={18} />1 linked inbox, synced once a day</li>
                                <li><Check size={18} />90 days of transaction history</li>
                                <li><Check size={18} />2 goals, tracked manually</li>
                                <li><Check size={18} />1 loan or EMI tracked</li>
                                <li><Check size={18} />Plain monthly email summary</li>
                            </ul>
                            <button className="btn btn--ghost btn--block" onClick={() => openAuth('signup')}>Start free</button>
                        </motion.div>

                        <motion.div className="plan-card plan-card--premium" variants={fadeInUp}>
                            <div className="plan-card__name">Premium</div>
                            <div className="plan-card__price">{billing === 'monthly' ? '₹299' : '₹2,499'}</div>
                            <div className="plan-card__period">{billing === 'monthly' ? 'per month' : 'per year'}</div>
                            <ul className="plan-card__list">
                                <li><Check size={18} />Unlimited inboxes, real-time sync</li>
                                <li><Check size={18} />Unlimited goals with auto-allocation</li>
                                <li><Check size={18} />Unlimited loans + prepayment optimizer</li>
                                <li><Check size={18} />AI financial coach & cash flow forecast</li>
                                <li><Check size={18} />Branded PDF statements, household sharing</li>
                            </ul>
                            <button className="btn btn--accent btn--block" onClick={() => openAuth('signup')}>Go Premium</button>
                        </motion.div>
                    </motion.div>

                    <motion.div 
                        className="compare"
                        initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={fadeInUp}
                    >
                        <table>
                            <thead>
                                <tr>
                                    <th>Feature</th>
                                    <th>Free</th>
                                    <th>Premium</th>
                                </tr>
                            </thead>
                            <tbody>
                                {COMPARE_ROWS.map((row) => (
                                    <tr key={row.label}>
                                        <td>{row.label}</td>
                                        <td>
                                            {typeof row.free === 'boolean'
                                                ? (row.free ? <Check size={18} className="yes" /> : <X size={18} className="no" />)
                                                : row.free}
                                        </td>
                                        <td>
                                            {typeof row.premium === 'boolean'
                                                ? (row.premium ? <Check size={18} className="yes" /> : <X size={18} className="no" />)
                                                : row.premium}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </motion.div>
                </div>
            </section>

            {/* ---------------- Security ---------------- */}
            <section id="security" className="section--security">
                <div className="wrap">
                    <motion.div 
                        className="section__head"
                        initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={fadeInUp}
                    >
                        <span className="section__eyebrow">Security & privacy</span>
                        <h2 className="section__title text-gradient">Boring by design.</h2>
                        <p className="section__sub">
                            Reading financial email is the most sensitive thing this product does, so it's the most
                            constrained part of the architecture.
                        </p>
                    </motion.div>
                    
                    <motion.div 
                        className="security-grid"
                        initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer}
                    >
                        {SECURITY_POINTS.map((p) => (
                            <motion.div className="security-card" key={p.title} variants={fadeInUp}>
                                <div className="security-card__icon"><p.icon size={22} /></div>
                                <h3>{p.title}</h3>
                                <p>{p.body}</p>
                            </motion.div>
                        ))}
                    </motion.div>
                </div>
            </section>

            {/* ---------------- FAQ ---------------- */}
            <section id="faq">
                <div className="wrap">
                    <motion.div 
                        className="section__head section__head--center"
                        initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={fadeInUp}
                    >
                        <span className="section__eyebrow">FAQ</span>
                        <h2 className="section__title text-gradient">Frequently asked questions</h2>
                    </motion.div>

                    <motion.div 
                        className="faq-list"
                        initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer}
                    >
                        {FAQS.map((faq, i) => (
                            <motion.div 
                                key={i} 
                                className={`faq-item ${openFaq === i ? 'is-open' : ''}`}
                                variants={fadeInUp}
                            >
                                <button className="faq-question" onClick={() => toggleFaq(i)}>
                                    {faq.q}
                                    <ChevronDown size={20} className="faq-icon" />
                                </button>
                                <AnimatePresence>
                                    {openFaq === i && (
                                        <motion.div 
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.3 }}
                                            style={{ overflow: 'hidden' }}
                                        >
                                            <div className="faq-answer">{faq.a}</div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </motion.div>
                        ))}
                    </motion.div>
                </div>
            </section>

            {/* ---------------- Final CTA ---------------- */}
            <section className="final-cta">
                <div className="wrap">
                    <motion.div
                        initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={fadeInUp}
                    >
                        <h2 className="text-gradient">Stop typing your expenses. Start deciding what to do with them.</h2>
                        <p>Free to start, no card required. Connect your inbox in under two minutes.</p>
                        <div className="final-cta__actions">
                            <button className="btn btn--accent" onClick={() => openAuth('signup')}>
                                Get started free <ChevronRight size={18} />
                            </button>
                            <button className="btn btn--ghost" onClick={() => scrollTo('features')}>Explore features</button>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* ---------------- Footer ---------------- */}
            <footer className="footer">
                <div className="wrap">
                    <div className="footer__top">
                        <div className="nav__brand">
                            <span className="nav__mark">₹</span>
                            Ledgerly
                        </div>
                        <div className="footer__cols">
                            <div className="footer__col">
                                <h4>Product</h4>
                                <button onClick={() => scrollTo('features')}>Features</button>
                                <button onClick={() => scrollTo('pricing')}>Pricing</button>
                                <button onClick={() => scrollTo('security')}>Security</button>
                            </div>
                            <div className="footer__col">
                                <h4>Account</h4>
                                <button onClick={() => openAuth('login')}>Log in</button>
                                <button onClick={() => openAuth('signup')}>Sign up</button>
                            </div>
                            <div className="footer__col">
                                <h4>Legal</h4>
                                <a href="#privacy">Privacy policy</a>
                                <a href="#terms">Terms of service</a>
                            </div>
                        </div>
                    </div>
                    <div className="footer__bottom">
                        <span>© {new Date().getFullYear()} Ledgerly. All rights reserved.</span>
                        <span className="mono" style={{ fontSize: '0.8rem' }}>Built for money that files itself.</span>
                    </div>
                </div>
            </footer>

        </div>
    );
}