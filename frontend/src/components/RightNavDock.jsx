import React, { useEffect } from 'react';
import { 
  LayoutDashboard, 
  BarChart3, 
  TrendingUp, 
  ShieldAlert, 
  Server, 
  UploadCloud, 
  Network, 
  Users, 
  UserCheck,
  ChevronRight, 
  Sparkles, 
  ChevronLeft,
  X,
  Compass,
  ArrowRight,
  Megaphone
} from 'lucide-react';

export default function RightNavDock({
  activeTab,
  setActiveTab,
  currentUser,
  uploadStatus,
  isVisible,
  onToggleVisible,
  isMobile,
  onCloseMobile,
  onToggleCopilot
}) {
  const isAdmin = currentUser?.role === 'admin';

  const navItems = [
    { 
      id: 'dashboard', 
      label: 'Overview', 
      desc: 'KPIs & table directory', 
      icon: LayoutDashboard,
      badge: null,
      color: '#7c3aed'
    },
    { 
      id: 'analytics', 
      label: 'BI Analytics', 
      desc: 'Charts, aggregations & SQL', 
      icon: BarChart3,
      badge: 'BI',
      color: '#ec4899'
    },
    { 
      id: 'predictive', 
      label: 'AI Predictive Studio', 
      desc: 'AutoML & Digital Twin', 
      icon: TrendingUp,
      badge: 'Twin AI',
      color: '#8b5cf6'
    },
    { 
      id: 'customers', 
      label: 'Customer 360 & RFM', 
      desc: 'RFM cohorts & retention', 
      icon: UserCheck,
      badge: 'Growth',
      color: '#d946ef'
    },
    { 
      id: 'campaigns', 
      label: 'Campaign Studio', 
      desc: 'Marketing attribution & Power BI', 
      icon: Megaphone,
      badge: 'Attribution',
      color: '#f43f5e'
    },
    { 
      id: 'alerts', 
      label: 'Watchdog Alerts', 
      desc: 'Automated anomaly detection', 
      icon: ShieldAlert,
      badge: null,
      color: '#f59e0b'
    },
    { 
      id: 'connectors', 
      label: 'Live Connectors', 
      desc: 'PostgreSQL, MySQL, SQLite', 
      icon: Server,
      badge: 'Phase 2',
      color: '#06b6d4'
    },
    { 
      id: 'upload', 
      label: 'Upload & Clean', 
      desc: 'Autonomous CSV ingestion', 
      icon: UploadCloud,
      badge: null,
      color: '#7c3aed'
    },
    { 
      id: 'schema', 
      label: 'Star Schema & SQL', 
      desc: 'Relationships & data explorer', 
      icon: Network,
      badge: null,
      color: '#9333ea'
    },
  ];

  if (isAdmin) {
    navItems.push({
      id: 'users',
      label: 'User Management',
      desc: 'Enterprise roles & RBAC',
      icon: Users,
      badge: 'Admin',
      color: '#6366f1'
    });
  }

  // Keyboard shortcut Ctrl+B or Cmd+B to toggle tabs
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        onToggleVisible();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onToggleVisible]);

  // Auto-scroll active tab into view in dock
  useEffect(() => {
    if (activeTab) {
      const activeEl = document.getElementById(`tab-btn-${activeTab}`);
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [activeTab]);

  // Handle Tab Click
  const handleItemClick = (id) => {
    setActiveTab(id);
    if (isMobile && onCloseMobile) {
      onCloseMobile();
    }
  };

  // If mobile drawer
  if (isMobile) {
    if (!isVisible) return null;

    return (
      <div 
        className="mobile-nav-backdrop" 
        onClick={onCloseMobile}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          zIndex: 9999,
          display: 'flex',
          justifyContent: 'flex-end',
          animation: 'fadeIn 0.2s ease'
        }}
      >
        <div 
          className="mobile-nav-drawer"
          onClick={(e) => e.stopPropagation()}
          style={{
            width: '85%',
            maxWidth: '340px',
            height: '100%',
            background: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
            boxShadow: '-8px 0 32px rgba(15, 23, 42, 0.25)',
            display: 'flex',
            flexDirection: 'column',
            animation: 'slideInRight 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
            overflowY: 'auto'
          }}
        >
          {/* Drawer Header */}
          <div style={{
            padding: '20px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#ffffff'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'var(--gradient-brand)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: 'var(--shadow-glow)'
              }}>
                <Compass size={20} color="#ffffff" />
              </div>
              <div>
                <div style={{ fontSize: '1rem', fontWeight: '800', fontFamily: 'var(--font-heading)', color: 'var(--text-primary)' }}>
                  Navigation Tabs
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                  {navItems.length} Workspace Views
                </div>
              </div>
            </div>

            <button
              onClick={onCloseMobile}
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                background: '#f8fafc',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#64748b'
              }}
              title="Close Navigation Drawer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Drawer Items - scrollable & responsive */}
          <div 
            className="dock-tabs-scroll"
            style={{ 
              padding: '14px 16px', 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '8px', 
              flex: '1 1 auto',
              minHeight: 0,
              overflowY: 'auto'
            }}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const isUploadingTab = item.id === 'upload' && uploadStatus?.isUploading;

              return (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    border: isActive ? '1px solid #ddd6fe' : '1px solid transparent',
                    background: isActive ? '#f5f3ff' : '#ffffff',
                    cursor: 'pointer',
                    textAlign: 'left',
                    width: '100%',
                    transition: 'all 0.15s ease',
                    boxShadow: isActive ? '0 4px 14px rgba(124, 58, 237, 0.12)' : '0 1px 3px rgba(15, 23, 42, 0.03)'
                  }}
                >
                  <div style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    background: isActive ? item.color : '#f1f5f9',
                    color: isActive ? '#ffffff' : item.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    transition: 'all 0.2s ease',
                    boxShadow: isActive ? `0 4px 12px ${item.color}40` : 'none'
                  }}>
                    <Icon size={18} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: '0.875rem',
                      fontWeight: isActive ? '700' : '600',
                      color: isActive ? '#4338ca' : 'var(--text-primary)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}>
                      <span>{item.label}</span>
                      {item.badge && (
                        <span style={{
                          fontSize: '0.65rem',
                          fontWeight: '700',
                          padding: '1px 6px',
                          borderRadius: '4px',
                          background: isActive ? '#c7d2fe' : '#f1f5f9',
                          color: isActive ? '#3730a3' : '#64748b'
                        }}>
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.desc}
                    </div>
                  </div>
                  {isUploadingTab && (
                    <span className="spinner" style={{ width: '14px', height: '14px', border: '2px solid #4f46e5', borderTopColor: 'transparent', borderRadius: '50%' }} />
                  )}
                  {isActive && <ChevronRight size={16} color="#4f46e5" />}
                </button>
              );
            })}
          </div>

          {/* Drawer Footer with Copilot */}
          <div style={{ padding: '16px', borderTop: '1px solid var(--border-color)', background: '#ffffff' }}>
            <button
              onClick={() => {
                if (onCloseMobile) onCloseMobile();
                if (onToggleCopilot) onToggleCopilot();
              }}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #4f46e5 0%, #312e81 100%)',
                color: '#ffffff',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                fontWeight: '700',
                fontSize: '0.875rem',
                cursor: 'pointer',
                boxShadow: '0 4px 16px rgba(79, 70, 229, 0.35)'
              }}
            >
              <Sparkles size={16} color="#fbbf24" />
              <span>Ask AI Copilot</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Desktop Dock Layout
  return (
    <aside 
      className={`right-nav-dock ${isVisible ? 'is-visible' : 'is-hidden'}`}
      style={{
        width: isVisible ? '290px' : '0px',
        opacity: isVisible ? 1 : 0,
        pointerEvents: isVisible ? 'auto' : 'none',
        display: isVisible ? 'flex' : 'none',
        flexDirection: 'column',
        position: 'sticky',
        top: '80px',
        height: 'calc(100vh - 96px)',
        maxHeight: 'calc(100vh - 96px)',
        zIndex: 80,
        transition: 'width 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease',
        flexShrink: 0
      }}
    >
      {/* Navigation Dock Glass Card */}
      <div 
        className="glass-panel" 
        style={{
          width: '290px',
          height: '100%',
          maxHeight: '100%',
          display: 'flex',
          flexDirection: 'column',
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid var(--border-color)',
          borderRadius: '20px',
          boxShadow: '0 8px 30px -4px rgba(124, 58, 237, 0.08), 0 2px 8px rgba(0, 0, 0, 0.02)',
          padding: '12px 10px',
          boxSizing: 'border-box',
          overflow: 'hidden'
        }}
      >
        {/* Dock Header with Tab Controls */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '2px 4px 10px 4px',
          borderBottom: '1px solid #f1f5f9',
          marginBottom: '8px',
          flexShrink: 0
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '26px',
              height: '26px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #7c3aed 0%, #ec4899 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(124, 58, 237, 0.3)'
            }}>
              <Compass size={14} color="#ffffff" />
            </div>
            <div>
              <span style={{
                fontSize: '0.8rem',
                fontWeight: '800',
                color: '#1e1b4b',
                fontFamily: 'var(--font-heading)',
                letterSpacing: '0.02em',
                textTransform: 'uppercase'
              }}>
                Workspace Tabs
              </span>
              <div style={{ fontSize: '0.64rem', color: '#8b85b4', fontWeight: '600' }}>
                {navItems.length} Studios Available
              </div>
            </div>
          </div>

          {/* User Right to Hide Tabs button */}
          <button
            onClick={onToggleVisible}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 8px',
              borderRadius: '6px',
              border: '1px solid #e9e5ff',
              background: '#fbfaff',
              color: '#8b85b4',
              fontSize: '0.72rem',
              fontWeight: '700',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#f5f3ff';
              e.currentTarget.style.color = '#7c3aed';
              e.currentTarget.style.borderColor = '#ddd6fe';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#fbfaff';
              e.currentTarget.style.color = '#8b85b4';
              e.currentTarget.style.borderColor = '#e9e5ff';
            }}
            title="Hide navigation tabs to expand workspace (Ctrl+B)"
          >
            <span>Hide</span>
            <ChevronRight size={13} />
          </button>
        </div>

        {/* Dynamic Scrollable Tab Items List - User Management & all studios clearly visible */}
        <div 
          className="dock-tabs-scroll"
          style={{
            flex: '1 1 auto',
            minHeight: 0,
            overflowY: 'auto',
            overflowX: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            paddingRight: '3px'
          }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const isUploadingTab = item.id === 'upload' && uploadStatus?.isUploading;

            return (
              <button
                key={item.id}
                id={`tab-btn-${item.id}`}
                onClick={() => handleItemClick(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '9px',
                  padding: '7px 9px',
                  borderRadius: '10px',
                  border: isActive ? '1px solid #ddd6fe' : '1px solid transparent',
                  background: isActive ? '#f5f3ff' : 'transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                  width: '100%',
                  transition: 'all 0.16s ease',
                  position: 'relative',
                  flexShrink: 0
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = '#fbfaff';
                    e.currentTarget.style.borderColor = '#e9e5ff';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.borderColor = 'transparent';
                  }
                }}
              >
                {/* Left Active Glow Bar */}
                {isActive && (
                  <div style={{
                    position: 'absolute',
                    left: 0,
                    top: '12%',
                    bottom: '12%',
                    width: '3px',
                    borderRadius: '0 4px 4px 0',
                    background: item.color,
                    boxShadow: `0 0 8px ${item.color}`
                  }} />
                )}

                {/* Icon Box */}
                <div style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '8px',
                  background: isActive ? item.color : '#f1f5f9',
                  color: isActive ? '#ffffff' : item.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: isActive ? `0 3px 8px ${item.color}35` : 'none'
                }}>
                  <Icon size={15} />
                </div>

                {/* Label & Description */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '4px',
                    lineHeight: 1.2
                  }}>
                    <span style={{
                      fontSize: '0.8rem',
                      fontWeight: isActive ? '700' : '600',
                      color: isActive ? '#312e81' : '#1e1b4b',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      {item.label}
                    </span>
                    {item.badge && (
                      <span style={{
                        fontSize: '0.62rem',
                        fontWeight: '700',
                        padding: '1px 5px',
                        borderRadius: '4px',
                        background: isActive ? '#e0e7ff' : '#f1f5f9',
                        color: isActive ? '#4338ca' : '#64748b',
                        flexShrink: 0
                      }}>
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <div style={{
                    fontSize: '0.66rem',
                    color: isActive ? '#6366f1' : 'var(--text-muted)',
                    marginTop: '2px',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {item.desc}
                  </div>
                </div>

                {/* Live Upload Progress Indicator */}
                {isUploadingTab && (
                  <span className="spinner" style={{ width: '12px', height: '12px', border: '1.5px solid #4f46e5', borderTopColor: 'transparent', borderRadius: '50%' }} />
                )}
              </button>
            );
          })}
        </div>

        {/* Dock Footer with AI Copilot & Keyboard Tip */}
        <div style={{
          marginTop: '8px',
          paddingTop: '8px',
          borderTop: '1px solid #f1f5f9',
          flexShrink: 0
        }}>
          {/* AI Copilot Compact Button */}
          <button
            onClick={onToggleCopilot}
            style={{
              width: '100%',
              padding: '8px 10px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)',
              color: '#ffffff',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 4px 12px rgba(30, 27, 75, 0.25)',
              transition: 'all 0.18s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = '0 6px 16px rgba(30, 27, 75, 0.35)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(30, 27, 75, 0.25)';
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Sparkles size={14} color="#fbbf24" />
              <span style={{ fontSize: '0.76rem', fontWeight: '700' }}>AI Data Copilot</span>
            </div>
            <ArrowRight size={13} color="#c7d2fe" />
          </button>

          {/* Keyboard tip */}
          <div style={{
            marginTop: '6px',
            textAlign: 'center',
            fontSize: '0.64rem',
            color: '#94a3b8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px'
          }}>
            <span>Tip: Press</span>
            <kbd style={{
              background: '#f1f5f9',
              border: '1px solid #cbd5e1',
              borderRadius: '4px',
              padding: '1px 4px',
              fontSize: '0.62rem',
              fontFamily: 'var(--font-mono)',
              color: '#475569'
            }}>Ctrl+B</kbd>
            <span>to hide tabs</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
