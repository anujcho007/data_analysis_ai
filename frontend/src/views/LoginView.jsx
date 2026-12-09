import React, { useState } from 'react';
import { 
  Sparkles, 
  ShieldCheck, 
  Lock, 
  User, 
  Mail,
  UserPlus,
  ArrowRight, 
  AlertCircle, 
  CheckCircle2, 
  Database,
  BarChart3,
  Layers,
  Cpu,
  Check
} from 'lucide-react';
import { loginUser, registerUser } from '../api/client';

export default function LoginView({ onLoginSuccess }) {
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  
  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  // Register form state
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const handleLoginSubmit = async (e) => {
    e?.preventDefault();
    if (!username.trim() || !password.trim()) {
      setErrorMessage('Please enter both username and password.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const data = await loginUser({ username: username.trim(), password });
      if (data && data.user) {
        onLoginSuccess(data.user);
      }
    } catch (err) {
      setErrorMessage(err.message || 'Invalid username or password.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e?.preventDefault();
    setErrorMessage(null);

    if (!regUsername.trim() || !regEmail.trim() || !regPassword) {
      setErrorMessage('Username, email, and password are required.');
      return;
    }

    if (regUsername.trim().length < 3) {
      setErrorMessage('Username must be at least 3 characters.');
      return;
    }

    if (!regUsername.trim().replace('_', '').match(/^[a-zA-Z0-9]+$/)) {
      setErrorMessage('Username may only contain letters, numbers, and underscores.');
      return;
    }

    if (regPassword.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsLoading(true);

    try {
      const data = await registerUser({
        username: regUsername.trim(),
        email: regEmail.trim().toLowerCase(),
        password: regPassword,
        full_name: regFullName.trim() || null
      });

      if (data && data.user) {
        setSuccessMessage('Account created successfully! Loading your studio...');
        setTimeout(() => {
          onLoginSuccess(data.user);
        }, 600);
      }
    } catch (err) {
      setErrorMessage(err.message || 'Registration failed. Please try a different username or email.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = (user, pass) => {
    setUsername(user);
    setPassword(pass);
    setErrorMessage(null);
    setIsLoading(true);
    loginUser({ username: user, password: pass })
      .then((data) => {
        if (data && data.user) {
          onLoginSuccess(data.user);
        }
      })
      .catch((err) => {
        setErrorMessage(err.message || 'Failed to authenticate demo user.');
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #6d28d9 0%, #8b5cf6 45%, #d946ef 100%)',
      padding: '24px',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Decorative ambient aura */}
      <div style={{
        position: 'absolute',
        top: '-15%',
        left: '10%',
        width: '600px',
        height: '600px',
        borderRadius: '50%',
        background: 'rgba(255, 255, 255, 0.1)',
        filter: 'blur(50px)',
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'absolute',
        bottom: '-15%',
        right: '10%',
        width: '600px',
        height: '600px',
        borderRadius: '50%',
        background: 'rgba(236, 72, 153, 0.25)',
        filter: 'blur(60px)',
        pointerEvents: 'none'
      }} />

      <div style={{
        width: '100%',
        maxWidth: '480px',
        position: 'relative',
        zIndex: 2
      }}>
        {/* Porcelain Card */}
        <div style={{
          padding: '36px 32px',
          borderRadius: '28px',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.25), 0 4px 12px rgba(0, 0, 0, 0.05)',
          background: '#ffffff',
          border: '1px solid #e9e5ff'
        }}>
          {/* Header Brand */}
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div style={{
              width: '52px',
              height: '52px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #7c3aed 0%, #ec4899 100%)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 24px -3px rgba(124, 58, 237, 0.45)',
              marginBottom: '12px'
            }}>
              <Sparkles size={26} color="#ffffff" />
            </div>

            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '3px 12px',
              background: '#f5f3ff',
              border: '1px solid #ddd6fe',
              borderRadius: '9999px',
              fontSize: '0.7rem',
              color: '#7c3aed',
              fontWeight: 800,
              marginBottom: '10px'
            }}>
              <span>✦ SMART ANALYTICS & WAREHOUSE</span>
            </div>

            <h1 style={{
              fontSize: '1.75rem',
              fontWeight: 800,
              fontFamily: 'var(--font-heading)',
              letterSpacing: '-0.025em',
              color: '#1e1b4b',
              marginBottom: '6px'
            }}>
              DataForge AI
            </h1>

            <p style={{
              fontSize: '0.85rem',
              color: '#4c477a',
              lineHeight: 1.5
            }}>
              {authMode === 'login' 
                ? 'Sign in to access your data warehouse and analytics studios' 
                : 'Create your account to start analyzing and cleaning datasets'}
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            background: '#f8fafc',
            padding: '4px',
            borderRadius: '14px',
            border: '1px solid #e2e8f0',
            marginBottom: '22px'
          }}>
            <button
              type="button"
              onClick={() => { setAuthMode('login'); setErrorMessage(null); }}
              style={{
                padding: '10px 16px',
                borderRadius: '11px',
                fontSize: '0.85rem',
                fontWeight: authMode === 'login' ? 700 : 600,
                background: authMode === 'login' ? '#ffffff' : 'transparent',
                color: authMode === 'login' ? '#1e1b4b' : '#64748b',
                boxShadow: authMode === 'login' ? '0 2px 8px rgba(15, 23, 42, 0.08)' : 'none',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <Lock size={15} color={authMode === 'login' ? '#7c3aed' : '#94a3b8'} />
              <span>Sign In</span>
            </button>

            <button
              type="button"
              onClick={() => { setAuthMode('register'); setErrorMessage(null); }}
              style={{
                padding: '10px 16px',
                borderRadius: '11px',
                fontSize: '0.85rem',
                fontWeight: authMode === 'register' ? 700 : 600,
                background: authMode === 'register' ? '#ffffff' : 'transparent',
                color: authMode === 'register' ? '#1e1b4b' : '#64748b',
                boxShadow: authMode === 'register' ? '0 2px 8px rgba(15, 23, 42, 0.08)' : 'none',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <UserPlus size={15} color={authMode === 'register' ? '#ec4899' : '#94a3b8'} />
              <span>Create Account</span>
            </button>
          </div>

          {/* Success Banner */}
          {successMessage && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '12px 16px',
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              borderRadius: '12px',
              color: '#065f46',
              fontSize: '0.85rem',
              marginBottom: '18px'
            }}>
              <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '12px 16px',
              background: '#fff1f2',
              border: '1px solid #fecdd3',
              borderRadius: '12px',
              color: '#be123c',
              fontSize: '0.85rem',
              marginBottom: '18px'
            }}>
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* LOGIN FORM */}
          {authMode === 'login' ? (
            <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontWeight: 600, fontSize: '0.8125rem', color: '#1e1b4b' }}>
                  Username
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={18} color="#8b85b4" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    required
                    placeholder="Enter your username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="form-input"
                    style={{
                      width: '100%',
                      paddingLeft: '42px',
                      fontSize: '0.9rem',
                      borderRadius: '12px',
                      borderColor: '#e9e5ff'
                    }}
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontWeight: 600, fontSize: '0.8125rem', color: '#1e1b4b' }}>
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={18} color="#8b85b4" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="form-input"
                    style={{
                      width: '100%',
                      paddingLeft: '42px',
                      fontSize: '0.9rem',
                      borderRadius: '12px',
                      borderColor: '#e9e5ff'
                    }}
                    disabled={isLoading}
                  />
                </div>
              </div>

              <button
                type="submit"
                style={{
                  width: '100%',
                  padding: '13px',
                  marginTop: '6px',
                  fontSize: '0.95rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  borderRadius: '9999px',
                  background: 'linear-gradient(135deg, #7c3aed 0%, #ec4899 100%)',
                  color: '#ffffff',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 8px 24px -2px rgba(236, 72, 153, 0.45)',
                  transition: 'all 0.2s ease'
                }}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span style={{
                      width: '18px',
                      height: '18px',
                      border: '2px solid rgba(255,255,255,0.4)',
                      borderTopColor: '#ffffff',
                      borderRadius: '50%',
                      display: 'inline-block',
                      animation: 'spin 0.8s linear infinite'
                    }}></span>
                    <span>Verifying Credentials...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to Studio</span>
                    <ArrowRight size={17} />
                  </>
                )}
              </button>

              <div style={{ textAlign: 'center', marginTop: '8px' }}>
                <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  Don't have an account yet?{' '}
                  <button
                    type="button"
                    onClick={() => { setAuthMode('register'); setErrorMessage(null); }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#7c3aed',
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontSize: '0.82rem',
                      padding: 0,
                      textDecoration: 'underline'
                    }}
                  >
                    Sign Up Free
                  </button>
                </span>
              </div>
            </form>
          ) : (
            /* REGISTER FORM */
            <form onSubmit={handleRegisterSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontWeight: 600, fontSize: '0.8125rem', color: '#1e1b4b' }}>
                  Full Name <span style={{ color: '#94a3b8', fontWeight: 400 }}>(Optional)</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={17} color="#8b85b4" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    placeholder="e.g. Sarah Jenkins"
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    className="form-input"
                    style={{
                      width: '100%',
                      paddingLeft: '40px',
                      fontSize: '0.88rem',
                      borderRadius: '12px',
                      borderColor: '#e9e5ff'
                    }}
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontWeight: 600, fontSize: '0.8125rem', color: '#1e1b4b' }}>
                  Email Address *
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={17} color="#8b85b4" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="email"
                    required
                    placeholder="sarah@company.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="form-input"
                    style={{
                      width: '100%',
                      paddingLeft: '40px',
                      fontSize: '0.88rem',
                      borderRadius: '12px',
                      borderColor: '#e9e5ff'
                    }}
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontWeight: 600, fontSize: '0.8125rem', color: '#1e1b4b' }}>
                  Choose Username *
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={17} color="#8b85b4" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    required
                    placeholder="e.g. sarah_j"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    className="form-input"
                    style={{
                      width: '100%',
                      paddingLeft: '40px',
                      fontSize: '0.88rem',
                      borderRadius: '12px',
                      borderColor: '#e9e5ff'
                    }}
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontWeight: 600, fontSize: '0.8125rem', color: '#1e1b4b' }}>
                    Password *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Lock size={16} color="#8b85b4" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="password"
                      required
                      placeholder="Min 6 chars"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="form-input"
                      style={{
                        width: '100%',
                        paddingLeft: '36px',
                        fontSize: '0.85rem',
                        borderRadius: '12px',
                        borderColor: '#e9e5ff'
                      }}
                      disabled={isLoading}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontWeight: 600, fontSize: '0.8125rem', color: '#1e1b4b' }}>
                    Confirm Password *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Lock size={16} color="#8b85b4" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="password"
                      required
                      placeholder="Repeat password"
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      className="form-input"
                      style={{
                        width: '100%',
                        paddingLeft: '36px',
                        fontSize: '0.85rem',
                        borderRadius: '12px',
                        borderColor: '#e9e5ff'
                      }}
                      disabled={isLoading}
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                style={{
                  width: '100%',
                  padding: '13px',
                  marginTop: '8px',
                  fontSize: '0.95rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  borderRadius: '9999px',
                  background: 'linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)',
                  color: '#ffffff',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 8px 24px -2px rgba(244, 63, 94, 0.45)',
                  transition: 'all 0.2s ease'
                }}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span style={{
                      width: '18px',
                      height: '18px',
                      border: '2px solid rgba(255,255,255,0.4)',
                      borderTopColor: '#ffffff',
                      borderRadius: '50%',
                      display: 'inline-block',
                      animation: 'spin 0.8s linear infinite'
                    }}></span>
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <>
                    <span>Create Account & Launch Studio</span>
                    <ArrowRight size={17} />
                  </>
                )}
              </button>

              <div style={{ textAlign: 'center', marginTop: '6px' }}>
                <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => { setAuthMode('login'); setErrorMessage(null); }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#7c3aed',
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontSize: '0.82rem',
                      padding: 0,
                      textDecoration: 'underline'
                    }}
                  >
                    Sign In
                  </button>
                </span>
              </div>
            </form>
          )}

          {/* Quick Demo Sandbox Access Buttons */}
          <div style={{ marginTop: '26px', paddingTop: '20px', borderTop: '1px solid #f3f0ff' }}>
            <div style={{
              fontSize: '0.7rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#8b85b4',
              marginBottom: '10px',
              textAlign: 'center'
            }}>
              Demo Sandbox Access
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              {/* Admin Button */}
              <button
                type="button"
                onClick={() => handleQuickLogin('admin', 'admin123')}
                disabled={isLoading}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  padding: '11px 13px',
                  background: '#fbfaff',
                  border: '1px solid #e9e5ff',
                  borderRadius: '14px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#7c3aed';
                  e.currentTarget.style.background = '#f5f3ff';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#e9e5ff';
                  e.currentTarget.style.background = '#fbfaff';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                  <ShieldCheck size={15} color="#7c3aed" />
                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#1e1b4b' }}>Admin</span>
                </div>
                <span style={{ fontSize: '0.7rem', color: '#8b85b4' }}>
                  Full Authority
                </span>
                <span style={{
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  color: '#7c3aed',
                  background: '#f5f3ff',
                  padding: '2px 7px',
                  borderRadius: '9999px',
                  marginTop: '5px'
                }}>
                  admin / admin123
                </span>
              </button>

              {/* Analyst Button */}
              <button
                type="button"
                onClick={() => handleQuickLogin('analyst_jane', 'analyst123')}
                disabled={isLoading}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  padding: '11px 13px',
                  background: '#fbfaff',
                  border: '1px solid #e9e5ff',
                  borderRadius: '14px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#ec4899';
                  e.currentTarget.style.background = '#fdf2f8';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#e9e5ff';
                  e.currentTarget.style.background = '#fbfaff';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                  <BarChart3 size={15} color="#ec4899" />
                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#1e1b4b' }}>Analyst</span>
                </div>
                <span style={{ fontSize: '0.7rem', color: '#8b85b4' }}>
                  BI & AI Query
                </span>
                <span style={{
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  color: '#ec4899',
                  background: '#fdf2f8',
                  padding: '2px 7px',
                  borderRadius: '9999px',
                  marginTop: '5px'
                }}>
                  analyst_jane / analyst123
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Feature Pills */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          gap: '16px',
          marginTop: '20px',
          color: 'rgba(255, 255, 255, 0.9)',
          fontSize: '0.75rem',
          fontWeight: 600,
          flexWrap: 'wrap'
        }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Check size={14} color="#ffffff" strokeWidth={3} /> Automated Data Cleaning
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Check size={14} color="#ffffff" strokeWidth={3} /> Star Schema Engine
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Check size={14} color="#ffffff" strokeWidth={3} /> 5-Layer Security
          </span>
        </div>
      </div>
    </div>
  );
}
