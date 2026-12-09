import React, { useState, useEffect } from 'react';
import { 
  Database, 
  Layers, 
  Trash2, 
  Sparkles, 
  Users, 
  ArrowUpRight, 
  UploadCloud, 
  Network, 
  CheckCircle2, 
  Table as TableIcon, 
  BarChart3, 
  Bot,
  Play,
  ArrowRight,
  TrendingUp,
  UserCheck,
  Megaphone,
  ShieldAlert,
  Server,
  Zap,
  Check,
  Activity,
  Layers3,
  Sliders,
  DollarSign,
  MessageSquare,
  FileText,
  Mail,
  Phone,
  MapPin,
  Send,
  HelpCircle,
  ThumbsUp,
  Award,
  Globe
} from 'lucide-react';
import { fetchCopilotPrompts } from '../api/client';

export default function Dashboard({ 
  stats, 
  tables, 
  relationships, 
  setActiveTab, 
  onRefresh, 
  onOpenCopilotWithPrompt 
}) {
  const [dashboardPrompts, setDashboardPrompts] = useState([]);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [isSent, setIsSent] = useState(false);

  useEffect(() => {
    if (tables && tables.length > 0) {
      fetchCopilotPrompts()
        .then((prompts) => {
          if (prompts && prompts.length > 0) {
            setDashboardPrompts(prompts);
          }
        })
        .catch(console.error);
    }
  }, [tables]);

  const handleContactSubmit = (e) => {
    e.preventDefault();
    setIsSent(true);
    setTimeout(() => {
      setContactName('');
      setContactEmail('');
      setContactMsg('');
      setIsSent(false);
    }, 3000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '60px', paddingBottom: '40px' }}>
      
      {/* ======================================================== */}
      {/* 1. HERO SECTION (Vibrant Purple & Magenta Gradient)      */}
      {/* ======================================================== */}
      <section style={{
        position: 'relative',
        borderRadius: '32px',
        background: 'linear-gradient(135deg, #6d28d9 0%, #8b5cf6 45%, #d946ef 100%)',
        padding: 'clamp(48px, 6vw, 84px) clamp(24px, 4vw, 48px) clamp(90px, 8vw, 130px)',
        color: '#ffffff',
        textAlign: 'center',
        boxShadow: '0 25px 60px -15px rgba(109, 40, 217, 0.45)',
        overflow: 'hidden'
      }}>
        {/* Soft decorative background circles */}
        <div style={{
          position: 'absolute',
          top: '-15%',
          left: '-10%',
          width: '400px',
          height: '400px',
          borderRadius: '50%',
          background: 'rgba(255, 255, 255, 0.08)',
          filter: 'blur(40px)',
          pointerEvents: 'none'
        }} />
        <div style={{
          position: 'absolute',
          bottom: '-20%',
          right: '-10%',
          width: '500px',
          height: '500px',
          borderRadius: '50%',
          background: 'rgba(236, 72, 153, 0.2)',
          filter: 'blur(50px)',
          pointerEvents: 'none'
        }} />

        <div style={{ maxWidth: '820px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <h1 style={{
            fontSize: 'clamp(2.4rem, 4.5vw, 3.8rem)',
            fontWeight: 800,
            lineHeight: 1.18,
            marginBottom: '18px',
            color: '#ffffff',
            letterSpacing: '-0.025em'
          }}>
            We provide the best strategy<br />to grow up your business
          </h1>

          <p style={{
            fontSize: 'clamp(1rem, 1.4vw, 1.15rem)',
            lineHeight: 1.65,
            color: 'rgba(255, 255, 255, 0.9)',
            maxWidth: '680px',
            margin: '0 auto 32px'
          }}>
            DataForge unifies automated CSV ingestion, local Star Schema database modeling, 
            and multi-domain BI analytics into one intelligent, self-contained warehouse engine.
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setActiveTab('upload')}
              style={{
                padding: '14px 34px',
                fontSize: '0.95rem',
                fontWeight: 700,
                borderRadius: '9999px',
                background: 'linear-gradient(135deg, #f43f5e 0%, #ec4899 100%)',
                color: '#ffffff',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 8px 24px -2px rgba(236, 72, 153, 0.5)',
                transition: 'all 0.2s ease',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 12px 28px -2px rgba(236, 72, 153, 0.6)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 8px 24px -2px rgba(236, 72, 153, 0.5)';
              }}
            >
              <span>Get Started Now</span>
              <ArrowRight size={17} />
            </button>

            <button
              onClick={() => setActiveTab('analytics')}
              style={{
                padding: '14px 28px',
                fontSize: '0.95rem',
                fontWeight: 700,
                borderRadius: '9999px',
                background: 'rgba(255, 255, 255, 0.15)',
                backdropFilter: 'blur(10px)',
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.25)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)';
              }}
            >
              <Play size={15} fill="#ffffff" />
              <span>Explore Analytics</span>
            </button>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 2. THREE FLOATING FEATURE CARDS OVERLAPPING HERO         */}
      {/* ======================================================== */}
      <section style={{
        marginTop: '-110px',
        padding: '0 16px',
        position: 'relative',
        zIndex: 10
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '24px',
          maxWidth: '1200px',
          margin: '0 auto'
        }}>
          {[
            {
              title: 'Market Strategy & BI',
              desc: 'Discover growth velocity, channel revenue distributions, and executive narrative briefings.',
              icon: BarChart3,
              tab: 'analytics',
              gradient: 'linear-gradient(135deg, #7c3aed 0%, #9333ea 100%)'
            },
            {
              title: 'Local Warehousing',
              desc: 'Autonomous Fact vs Dimension classification and foreign key detection inside SQLite.',
              icon: Database,
              tab: 'schema',
              gradient: 'linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)'
            },
            {
              title: 'AI Data Cleaning',
              desc: 'Stream multi-million row CSVs with PyArrow C++, purge duplicates, and impute missing values.',
              icon: Sparkles,
              tab: 'upload',
              gradient: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)'
            }
          ].map((card, idx) => {
            const Icon = card.icon;
            return (
              <div
                key={idx}
                onClick={() => setActiveTab(card.tab)}
                style={{
                  background: '#ffffff',
                  borderRadius: '24px',
                  padding: '36px 28px',
                  textAlign: 'center',
                  boxShadow: '0 20px 45px -10px rgba(124, 58, 237, 0.12), 0 4px 12px rgba(0, 0, 0, 0.03)',
                  border: '1px solid #e9e5ff',
                  cursor: 'pointer',
                  transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '16px'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-6px)';
                  e.currentTarget.style.boxShadow = '0 25px 55px -10px rgba(124, 58, 237, 0.2)';
                  e.currentTarget.style.borderColor = '#c4b5fd';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 20px 45px -10px rgba(124, 58, 237, 0.12), 0 4px 12px rgba(0, 0, 0, 0.03)';
                  e.currentTarget.style.borderColor = '#e9e5ff';
                }}
              >
                <div style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  background: card.gradient,
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 8px 20px -2px rgba(124, 58, 237, 0.35)'
                }}>
                  <Icon size={30} />
                </div>

                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1e1b4b' }}>
                  {card.title}
                </h3>

                <p style={{ fontSize: '0.875rem', color: '#4c477a', lineHeight: 1.6 }}>
                  {card.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ======================================================== */}
      {/* 3. TWO-COLUMN ILLUSTRATED FEATURE SHOWCASES              */}
      {/* ======================================================== */}
      <section style={{ maxWidth: '1200px', margin: '0 auto', width: '100%', padding: '0 16px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '56px' }}>
          
          {/* Row 1: Left Illustration, Right Text */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '48px',
            alignItems: 'center'
          }}>
            {/* Purple Illustration Card */}
            <div style={{
              background: '#fbfaff',
              borderRadius: '26px',
              border: '2px solid #ede9fe',
              padding: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 15px 35px -5px rgba(124, 58, 237, 0.08)'
            }}>
              <div style={{
                width: '180px',
                height: '180px',
                borderRadius: '30px',
                background: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)',
                border: '2px dashed #c4b5fd',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                color: '#7c3aed'
              }}>
                <MessageSquare size={54} strokeWidth={1.8} />
                <span style={{ fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.04em' }}>
                  INTELLIGENT INSIGHTS
                </span>
              </div>
            </div>

            {/* Right Text */}
            <div>
              <span style={{
                fontSize: '0.78rem',
                fontWeight: 800,
                color: '#7c3aed',
                textTransform: 'uppercase',
                letterSpacing: '0.06em'
              }}>
                EXECUTIVE INTELLIGENCE
              </span>
              <h2 style={{
                fontSize: 'clamp(1.8rem, 3vw, 2.5rem)',
                fontWeight: 800,
                color: '#1e1b4b',
                lineHeight: 1.25,
                margin: '10px 0 16px'
              }}>
                Our analytics are custom tailored to your business
              </h2>
              <p style={{ color: '#4c477a', fontSize: '0.95rem', lineHeight: 1.65, marginBottom: '20px' }}>
                Whether monitoring omnichannel retail sales, tracking healthcare bed-stay admissions, 
                or optimizing paid multi-channel ad attribution, our domain-aware engines adapt automatically.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {[
                  'Automatic Fact vs Dimension table discovery',
                  'Foreign key relationship inference across datasets',
                  'Instant offline standalone HTML dashboard exports'
                ].map((txt, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem', fontWeight: 600, color: '#1e1b4b' }}>
                    <div style={{ width: '20px', height: '20px', borderRadius: '50%', background: '#f5f3ff', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 800 }}>
                      ✓
                    </div>
                    <span>{txt}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Row 2: Left Text, Right Illustration */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '48px',
            alignItems: 'center'
          }}>
            <div>
              <span style={{
                fontSize: '0.78rem',
                fontWeight: 800,
                color: '#ec4899',
                textTransform: 'uppercase',
                letterSpacing: '0.06em'
              }}>
                COLLABORATIVE GROWTH
              </span>
              <h2 style={{
                fontSize: 'clamp(1.8rem, 3vw, 2.5rem)',
                fontWeight: 800,
                color: '#1e1b4b',
                lineHeight: 1.25,
                margin: '10px 0 16px'
              }}>
                We can help you grow up your warehouse
              </h2>
              <p style={{ color: '#4c477a', fontSize: '0.95rem', lineHeight: 1.65, marginBottom: '20px' }}>
                Eliminate scattered spreadsheets and unstandardized column formats. 
                DataForge provides automated deduplication, median repair, and B-Tree indexing.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {[
                  'Chunked PyArrow streaming for 10M+ rows with ~58 MB RAM',
                  '5-layer security gatekeeper blocking destructive SQL injections',
                  'Zero third-party vendor lock-in — 100% local database storage'
                ].map((txt, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem', fontWeight: 600, color: '#1e1b4b' }}>
                    <div style={{ width: '20px', height: '20px', borderRadius: '50%', background: '#fdf2f8', color: '#ec4899', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 800 }}>
                      ✓
                    </div>
                    <span>{txt}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Illustration Card */}
            <div style={{
              background: '#fbfaff',
              borderRadius: '26px',
              border: '2px solid #fce7f3',
              padding: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 15px 35px -5px rgba(236, 72, 153, 0.08)'
            }}>
              <div style={{
                width: '180px',
                height: '180px',
                borderRadius: '30px',
                background: 'linear-gradient(135deg, #fdf2f8 0%, #fce7f3 100%)',
                border: '2px dashed #f472b6',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                color: '#ec4899'
              }}>
                <TrendingUp size={54} strokeWidth={1.8} />
                <span style={{ fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.04em' }}>
                  WAREHOUSE VELOCITY
                </span>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ======================================================== */}
      {/* 4. "WORK PROCESS" PURPLE RIBBON BANNER                   */}
      {/* ======================================================== */}
      <section style={{
        background: 'linear-gradient(135deg, #6d28d9 0%, #9333ea 50%, #c026d3 100%)',
        borderRadius: '32px',
        padding: 'clamp(40px, 5vw, 64px) clamp(20px, 3vw, 40px)',
        color: '#ffffff',
        textAlign: 'center',
        boxShadow: '0 25px 60px -15px rgba(109, 40, 217, 0.35)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <h2 style={{ fontSize: 'clamp(2rem, 3.5vw, 2.75rem)', fontWeight: 800, color: '#ffffff', marginBottom: '10px' }}>
          Work Process
        </h2>
        <p style={{ color: 'rgba(255, 255, 255, 0.85)', fontSize: '0.95rem', maxWidth: '600px', margin: '0 auto 40px' }}>
          Our fully automated 6-step data transformation engine cleans and models your data in seconds.
        </p>

        {/* 6 Step Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '16px',
          maxWidth: '1200px',
          margin: '0 auto'
        }}>
          {[
            { step: 'STEP 01', title: 'CSV Upload', icon: UploadCloud },
            { step: 'STEP 02', title: 'Auto Deduplication', icon: Trash2 },
            { step: 'STEP 03', title: 'Median Imputation', icon: CheckCircle2 },
            { step: 'STEP 04', title: 'Star Schema', icon: Network },
            { step: 'STEP 05', title: 'B-Tree Indexing', icon: Zap },
            { step: 'STEP 06', title: 'Live BI Charts', icon: BarChart3 }
          ].map((st, i) => {
            const Icon = st.icon;
            return (
              <div key={i} style={{
                background: '#ffffff',
                borderRadius: '18px',
                padding: '24px 16px',
                color: '#1e1b4b',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '10px',
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.12)',
                transition: 'all 0.2s ease'
              }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '12px',
                  background: '#f5f3ff',
                  color: '#7c3aed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Icon size={20} />
                </div>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#ec4899', letterSpacing: '0.04em' }}>
                  {st.step}
                </span>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1e1b4b' }}>
                  {st.title}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* ======================================================== */}
      {/* 5. "WHAT DO THEY SAY?" TESTIMONIALS                     */}
      {/* ======================================================== */}
      <section style={{ textAlign: 'center', maxWidth: '1200px', margin: '0 auto', width: '100%', padding: '0 16px' }}>
        <h2 style={{ fontSize: 'clamp(2rem, 3.5vw, 2.75rem)', fontWeight: 800, color: '#1e1b4b', marginBottom: '8px' }}>
          What do they say?
        </h2>
        <p style={{ color: '#4c477a', fontSize: '0.95rem', maxWidth: '580px', margin: '0 auto 40px' }}>
          See how analytics leaders and engineering teams streamline their workflows with DataForge AI.
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '24px',
          textAlign: 'left'
        }}>
          {[
            {
              quote: "The PyArrow streaming engine processed our 1.33 GB orders dataset in under 15 seconds without freezing our machines.",
              name: "Sarah Jenkins",
              role: "Head of Data Engineering",
              initials: "SJ"
            },
            {
              quote: "The Star Schema inference automatically linked our orders, customers, and product tables. Saved us days of manual modeling.",
              name: "Marcus Vance",
              role: "Lead BI Architect",
              initials: "MV"
            },
            {
              quote: "Having the 5-layer SQL security gatekeeper gave our compliance team peace of mind. Zero risk of destructive queries.",
              name: "Elena Rostova",
              role: "VP of Product Analytics",
              initials: "ER"
            }
          ].map((item, idx) => (
            <div key={idx} style={{
              background: '#ffffff',
              borderRadius: '22px',
              border: '1px solid #e9e5ff',
              padding: '28px',
              boxShadow: '0 12px 30px -5px rgba(124, 58, 237, 0.07)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '20px'
            }}>
              <p style={{ fontSize: '0.9rem', color: '#4c477a', lineHeight: 1.65, fontStyle: 'italic' }}>
                "{item.quote}"
              </p>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #7c3aed 0%, #ec4899 100%)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '0.85rem'
                }}>
                  {item.initials}
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#1e1b4b' }}>
                    {item.name}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#8b85b4' }}>
                    {item.role}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ======================================================== */}
      {/* 6. "PRICING PLANS" SECTION (Lavender Backing)            */}
      {/* ======================================================== */}
      <section style={{
        background: '#f5f3ff',
        borderRadius: '32px',
        padding: 'clamp(40px, 5vw, 64px) clamp(20px, 3vw, 40px)',
        textAlign: 'center'
      }}>
        <h2 style={{ fontSize: 'clamp(2rem, 3.5vw, 2.75rem)', fontWeight: 800, color: '#1e1b4b', marginBottom: '8px' }}>
          Pricing Plans
        </h2>
        <p style={{ color: '#4c477a', fontSize: '0.95rem', maxWidth: '580px', margin: '0 auto 40px' }}>
          Transparent pricing designed for individual data professionals and enterprise teams.
        </p>

        {/* 3 Pricing Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '24px',
          maxWidth: '1040px',
          margin: '0 auto',
          textAlign: 'center'
        }}>
          {/* Card 1: Basic */}
          <div style={{
            background: '#ffffff',
            borderRadius: '24px',
            border: '1px solid #e9e5ff',
            padding: '36px 28px',
            boxShadow: '0 12px 30px -5px rgba(124, 58, 237, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '20px'
          }}>
            <h4 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1e1b4b' }}>Basic</h4>
            <div style={{
              width: '100%',
              padding: '12px',
              borderRadius: '14px',
              background: '#6366f1',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '1.4rem'
            }}>
              $14.99 <span style={{ fontSize: '0.75rem', fontWeight: 500, opacity: 0.85 }}>/ monthly</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.85rem', color: '#4c477a' }}>
              <div>1,000,000 rows ingestion</div>
              <div>Star Schema generator</div>
              <div>Interactive SVG charts</div>
              <div>Local SQLite database</div>
            </div>
            <button
              onClick={() => setActiveTab('upload')}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 'auto', background: '#6366f1' }}
            >
              Choose Plan
            </button>
          </div>

          {/* Card 2: Premium (Highlighted Hot Pink Card!) */}
          <div style={{
            background: '#ffffff',
            borderRadius: '24px',
            border: '2px solid #ec4899',
            padding: '36px 28px',
            boxShadow: '0 20px 45px -8px rgba(236, 72, 153, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '20px',
            transform: 'scale(1.03)',
            position: 'relative'
          }}>
            <div style={{
              position: 'absolute',
              top: '-12px',
              background: 'linear-gradient(135deg, #f43f5e 0%, #ec4899 100%)',
              color: '#ffffff',
              fontSize: '0.7rem',
              fontWeight: 800,
              padding: '4px 14px',
              borderRadius: '9999px',
              letterSpacing: '0.04em'
            }}>
              MOST POPULAR
            </div>
            <h4 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1e1b4b' }}>Premium</h4>
            <div style={{
              width: '100%',
              padding: '12px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #f43f5e 0%, #ec4899 100%)',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '1.4rem'
            }}>
              $29.99 <span style={{ fontSize: '0.75rem', fontWeight: 500, opacity: 0.85 }}>/ monthly</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.85rem', color: '#4c477a', fontWeight: 600 }}>
              <div>Unlimited streaming datasets</div>
              <div>5-Domain Campaign Studio</div>
              <div>Customer 360 RFM cohorts</div>
              <div>AI Predictive Forecasting</div>
              <div>5-Layer SQL Gatekeeper</div>
            </div>
            <button
              onClick={() => setActiveTab('upload')}
              className="btn btn-hot"
              style={{ width: '100%', marginTop: 'auto' }}
            >
              Choose Plan ➔
            </button>
          </div>

          {/* Card 3: Ultimate */}
          <div style={{
            background: '#ffffff',
            borderRadius: '24px',
            border: '1px solid #e9e5ff',
            padding: '36px 28px',
            boxShadow: '0 12px 30px -5px rgba(124, 58, 237, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '20px'
          }}>
            <h4 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1e1b4b' }}>Ultimate</h4>
            <div style={{
              width: '100%',
              padding: '12px',
              borderRadius: '14px',
              background: '#7c3aed',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '1.4rem'
            }}>
              $49.99 <span style={{ fontSize: '0.75rem', fontWeight: 500, opacity: 0.85 }}>/ monthly</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.85rem', color: '#4c477a' }}>
              <div>Live PostgreSQL & MySQL</div>
              <div>Multi-tenancy teams & RBAC</div>
              <div>Custom PowerPoint decks</div>
              <div>Automated Watchdog alerts</div>
            </div>
            <button
              onClick={() => setActiveTab('connectors')}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 'auto', background: '#7c3aed' }}
            >
              Choose Plan
            </button>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 7. FULL-WIDTH STATS COUNTER BANNER                       */}
      {/* ======================================================== */}
      <section style={{
        background: 'linear-gradient(135deg, #6d28d9 0%, #8b5cf6 50%, #d946ef 100%)',
        borderRadius: '28px',
        padding: '36px 24px',
        color: '#ffffff',
        textAlign: 'center',
        boxShadow: '0 20px 45px -10px rgba(109, 40, 217, 0.35)'
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '24px',
          maxWidth: '1000px',
          margin: '0 auto'
        }}>
          {[
            { num: '120+', label: 'Pipelines Created' },
            { num: '63+', label: 'Happy Data Teams' },
            { num: '18+', label: 'Warehouse Connectors' },
            { num: '27+', label: 'Analytical Studios' }
          ].map((stat, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ fontSize: '2.4rem', fontWeight: 900, color: '#ffffff' }}>
                {stat.num}
              </div>
              <div style={{ fontSize: '0.85rem', color: 'rgba(255, 255, 255, 0.85)', fontWeight: 600 }}>
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ======================================================== */}
      {/* 8. "ANALYTICAL INSIGHTS & ARTICLES" (Blog Section)       */}
      {/* ======================================================== */}
      <section style={{ textAlign: 'center', maxWidth: '1200px', margin: '0 auto', width: '100%', padding: '0 16px' }}>
        <h2 style={{ fontSize: 'clamp(2rem, 3.5vw, 2.75rem)', fontWeight: 800, color: '#1e1b4b', marginBottom: '8px' }}>
          Analytical Insights & Articles
        </h2>
        <p style={{ color: '#4c477a', fontSize: '0.95rem', maxWidth: '580px', margin: '0 auto 40px' }}>
          Read the latest research on high-throughput data cleaning, Star Schema modeling, and AI SQL security.
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '24px',
          textAlign: 'left'
        }}>
          {[
            {
              title: "Streaming 10M Rows with Constant Memory Footprint",
              category: "Engineering",
              desc: "How PyArrow C++ chunking and zero-copy buffers allow local laptops to ingest enterprise datasets.",
              badgeColor: "#7c3aed"
            },
            {
              title: "Autonomous Fact vs. Dimension Schema Discovery",
              category: "Modeling",
              desc: "Classifying transactional metrics and descriptive foreign keys without manual DDL definitions.",
              badgeColor: "#ec4899"
            },
            {
              title: "Securing Natural Language AI Query Assistants",
              category: "Security",
              desc: "A 5-layer gatekeeper architecture to eliminate destructive commands and protect system metadata.",
              badgeColor: "#6366f1"
            }
          ].map((art, idx) => (
            <div key={idx} style={{
              background: '#ffffff',
              borderRadius: '22px',
              border: '1px solid #e9e5ff',
              overflow: 'hidden',
              boxShadow: '0 12px 30px -5px rgba(124, 58, 237, 0.08)',
              display: 'flex',
              flexDirection: 'column'
            }}>
              {/* Graphic Banner */}
              <div style={{
                height: '140px',
                background: idx === 0 
                  ? 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)' 
                  : idx === 1 
                    ? 'linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)' 
                    : 'linear-gradient(135deg, #6366f1 0%, #06b6d4 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff'
              }}>
                <FileText size={42} opacity={0.85} />
              </div>

              <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
                <span style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  color: art.badgeColor,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em'
                }}>
                  {art.category}
                </span>

                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#1e1b4b', lineHeight: 1.35 }}>
                  {art.title}
                </h3>

                <p style={{ fontSize: '0.825rem', color: '#4c477a', lineHeight: 1.6 }}>
                  {art.desc}
                </p>

                <button
                  onClick={() => setActiveTab('analytics')}
                  style={{
                    marginTop: 'auto',
                    padding: '8px 18px',
                    borderRadius: '9999px',
                    background: art.badgeColor,
                    color: '#ffffff',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    border: 'none',
                    cursor: 'pointer',
                    alignSelf: 'flex-start'
                  }}
                >
                  Read Article ➔
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ======================================================== */}
      {/* 9. "TALK TO US" CONTACT SECTION                          */}
      {/* ======================================================== */}
      <section style={{
        background: '#f5f3ff',
        borderRadius: '32px',
        padding: 'clamp(40px, 5vw, 64px) clamp(20px, 3vw, 40px)',
        maxWidth: '1100px',
        margin: '0 auto',
        width: '100%'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <h2 style={{ fontSize: 'clamp(2rem, 3.5vw, 2.75rem)', fontWeight: 800, color: '#1e1b4b', marginBottom: '8px' }}>
            Talk to Us
          </h2>
          <p style={{ color: '#4c477a', fontSize: '0.95rem' }}>
            Have questions about custom database connectors or team setups? Get in touch with our engineering team.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '36px',
          alignItems: 'start'
        }}>
          {/* Left Contact Info */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h4 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1e1b4b' }}>
              Direct Support
            </h4>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#4c477a', fontSize: '0.9rem' }}>
              <Mail size={18} color="#7c3aed" />
              <span>support@dataforge.ai</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#4c477a', fontSize: '0.9rem' }}>
              <Phone size={18} color="#ec4899" />
              <span>+1 (800) 555-DATA</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#4c477a', fontSize: '0.9rem' }}>
              <MapPin size={18} color="#6366f1" />
              <span>San Francisco, CA • Global Remote</span>
            </div>
          </div>

          {/* Right Form */}
          <form onSubmit={handleContactSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <input
                type="text"
                placeholder="Your Name"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                style={{
                  padding: '12px 16px',
                  borderRadius: '12px',
                  border: '1px solid #ddd6fe',
                  background: '#ffffff',
                  fontSize: '0.875rem',
                  outline: 'none'
                }}
              />
              <input
                type="email"
                placeholder="Email Address"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                style={{
                  padding: '12px 16px',
                  borderRadius: '12px',
                  border: '1px solid #ddd6fe',
                  background: '#ffffff',
                  fontSize: '0.875rem',
                  outline: 'none'
                }}
              />
            </div>

            <textarea
              placeholder="Your inquiry or dataset requirements..."
              rows={4}
              required
              value={contactMsg}
              onChange={(e) => setContactMsg(e.target.value)}
              style={{
                padding: '12px 16px',
                borderRadius: '12px',
                border: '1px solid #ddd6fe',
                background: '#ffffff',
                fontSize: '0.875rem',
                outline: 'none',
                resize: 'none'
              }}
            />

            <button
              type="submit"
              style={{
                padding: '12px 28px',
                borderRadius: '9999px',
                background: 'linear-gradient(135deg, #7c3aed 0%, #9333ea 100%)',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.9rem',
                border: 'none',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                alignSelf: 'flex-start',
                boxShadow: '0 6px 18px rgba(124, 58, 237, 0.35)'
              }}
            >
              <Send size={15} />
              <span>{isSent ? 'Message Sent!' : 'Send Message'}</span>
            </button>
          </form>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 10. CURRENT WAREHOUSE TABLES DIRECTORY & SQL PREVIEW     */}
      {/* ======================================================== */}
      <section style={{
        background: '#ffffff',
        borderRadius: '26px',
        border: '1px solid #e9e5ff',
        padding: '28px',
        boxShadow: '0 16px 40px -10px rgba(124, 58, 237, 0.08)'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px'
        }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1e1b4b', marginBottom: '4px' }}>
              Active Warehouse Datasets
            </h3>
            <p style={{ fontSize: '0.8125rem', color: '#4c477a' }}>
              Locally stored relational tables ready for querying and BI analysis
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn btn-secondary" onClick={() => setActiveTab('schema')}>
              <span>Star Schema Explorer</span>
              <ArrowUpRight size={15} />
            </button>
            <button className="btn btn-primary" onClick={() => setActiveTab('upload')}>
              <UploadCloud size={15} />
              <span>Upload CSV</span>
            </button>
          </div>
        </div>

        {/* Dynamic AI Suggested Prompts Bar */}
        {dashboardPrompts.length > 0 && (
          <div style={{
            background: '#f8f6ff',
            border: '1px solid #ddd6fe',
            borderRadius: '16px',
            padding: '14px 18px',
            marginBottom: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sparkles size={16} color="#7c3aed" />
                <span style={{ fontSize: '0.825rem', fontWeight: 800, color: '#1e1b4b' }}>
                  AI Copilot Suggested Inquiries:
                </span>
              </div>
              <span style={{ fontSize: '0.72rem', color: '#7c3aed', fontWeight: 700 }}>
                Click any prompt to launch instant Copilot analysis
              </span>
            </div>

            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
              {dashboardPrompts.slice(0, 6).map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (onOpenCopilotWithPrompt) {
                      onOpenCopilotWithPrompt(prompt);
                    } else {
                      setActiveTab('schema');
                    }
                  }}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #ddd6fe',
                    borderRadius: '9999px',
                    padding: '6px 14px',
                    fontSize: '0.75rem',
                    color: '#7c3aed',
                    cursor: 'pointer',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    whiteSpace: 'nowrap',
                    boxShadow: '0 1px 3px rgba(124, 58, 237, 0.04)',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#7c3aed';
                    e.currentTarget.style.background = '#f5f3ff';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#ddd6fe';
                    e.currentTarget.style.background = '#ffffff';
                  }}
                >
                  <span>⚡</span>
                  <span>{prompt}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tables List */}
        {tables.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '48px 20px',
            border: '1px dashed #e9e5ff',
            borderRadius: '16px',
            background: '#faf8ff'
          }}>
            <TableIcon size={38} color="#c4b5fd" style={{ margin: '0 auto 12px' }} />
            <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#1e1b4b', marginBottom: '8px' }}>
              No Datasets Ingested Yet
            </h4>
            <p style={{ color: '#4c477a', fontSize: '0.85rem', marginBottom: '18px', maxWidth: '420px', margin: '0 auto 18px' }}>
              Drag and drop your CSV datasets to experience automated deduplication, 
              statistical null repair, and relational Star Schema creation.
            </p>
            <button className="btn btn-primary" onClick={() => setActiveTab('upload')}>
              <UploadCloud size={16} />
              <span>Upload Your First Dataset</span>
            </button>
          </div>
        ) : (
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Table Name</th>
                  <th>Source File</th>
                  <th>Role</th>
                  <th>Rows</th>
                  <th>Columns</th>
                  <th>Cleaned Metrics</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tables.map((t) => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)', color: '#7c3aed' }}>
                      {t.table_name}
                    </td>
                    <td style={{ color: '#4c477a' }}>{t.original_filename}</td>
                    <td>
                      <span className={`badge ${t.table_type === 'fact' ? 'badge-fact' : 'badge-dimension'}`}>
                        {t.table_type}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)' }}>{t.row_count.toLocaleString()}</td>
                    <td style={{ fontFamily: 'var(--font-mono)' }}>{t.column_count}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <span style={{ fontSize: '0.75rem', color: '#e11d48', fontWeight: 700 }}>
                          -{t.cleaning_summary?.duplicates_removed || 0} dups
                        </span>
                        <span style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 700 }}>
                          +{t.cleaning_summary?.null_values_filled || 0} imputed
                        </span>
                      </div>
                    </td>
                    <td>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '6px 14px', fontSize: '0.75rem', borderRadius: '9999px' }}
                        onClick={() => setActiveTab('schema')}
                      >
                        Explore Table
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Connected Star Schema Relationships (if any) */}
      {relationships.length > 0 && (
        <section style={{
          background: '#ffffff',
          borderRadius: '26px',
          border: '1px solid #e9e5ff',
          padding: '28px',
          boxShadow: '0 16px 40px -10px rgba(124, 58, 237, 0.08)'
        }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1e1b4b', marginBottom: '8px' }}>
            Connected Star Schema Relationships
          </h3>
          <p style={{ fontSize: '0.8125rem', color: '#4c477a', marginBottom: '18px' }}>
            Foreign key connections automatically mapped between Fact transactions and descriptive Dimensions
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {relationships.map((rel, idx) => (
              <div key={idx} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 18px',
                background: '#faf8ff',
                border: '1px solid #e9e5ff',
                borderRadius: '16px',
                flexWrap: 'wrap'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="badge badge-fact">Fact</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#b45309' }}>
                    {rel.source_table}
                  </span>
                  <span style={{ color: '#8b85b4', fontSize: '0.8rem' }}>({rel.source_column})</span>
                </div>

                <span style={{ color: '#7c3aed', fontWeight: 800 }}>➔</span>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="badge badge-dimension">Dimension</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#059669' }}>
                    {rel.target_table}
                  </span>
                  <span style={{ color: '#8b85b4', fontSize: '0.8rem' }}>({rel.target_column})</span>
                </div>

                <span style={{
                  marginLeft: 'auto',
                  fontSize: '0.75rem',
                  color: '#7c3aed',
                  background: '#f5f3ff',
                  border: '1px solid #ddd6fe',
                  padding: '3px 10px',
                  borderRadius: '9999px',
                  fontWeight: 700
                }}>
                  {rel.relationship_type}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ======================================================== */}
      {/* 11. VIBRANT PURPLE FOOTER                                */}
      {/* ======================================================== */}
      <footer style={{
        background: 'linear-gradient(135deg, #7c3aed 0%, #9333ea 50%, #c026d3 100%)',
        borderRadius: '24px',
        padding: '28px 24px',
        color: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '16px',
        boxShadow: '0 16px 40px -10px rgba(124, 58, 237, 0.35)'
      }}>
        <div style={{ display: 'flex', gap: '14px' }}>
          {[Globe, MessageSquare, Award, ThumbsUp].map((Icon, idx) => (
            <div key={idx} style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.18)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'background 0.2s'
            }}>
              <Icon size={18} color="#ffffff" />
            </div>
          ))}
        </div>
        <p style={{ fontSize: '0.78rem', color: 'rgba(255, 255, 255, 0.8)', fontWeight: 600 }}>
          © 2026 DataForge AI Engine. All rights reserved. Built for high-velocity local analytics.
        </p>
      </footer>

    </div>
  );
}
