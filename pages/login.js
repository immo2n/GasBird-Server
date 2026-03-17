import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Image from 'next/image';
import { isAuthenticated } from '../lib/auth';

const STORAGE_KEYS = {
  deviceId: 'gasbird.deviceId',
};

function normalizeDeviceId(value) {
  // Format: Bird##... (starts with Bird + at least 2 digits; can continue with more digits)
  // Allow partial typing.
  const raw = String(value || '').replace(/\s+/g, '');
  const digits = raw.replace(/[^0-9]/g, '');
  const hasPrefix = /^bird/i.test(raw);
  const prefix = hasPrefix ? 'Bird' : raw.length ? 'Bird' : '';
  return `${prefix}${digits}`;
}

export default function Login() {
  const router = useRouter();
  const [form, setForm] = useState({
    username: '',
    password: '',
    deviceId: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Load saved device metadata (client-only)
    try {
      const deviceId = localStorage.getItem(STORAGE_KEYS.deviceId) || '';
      setForm((prev) => ({
        ...prev,
        deviceId: normalizeDeviceId(deviceId),
      }));
    } catch {
      // ignore (e.g. storage blocked)
    }
  }, []);

  const deviceIdError = useMemo(() => {
    if (!form.deviceId) return '';
    // Don't nag while typing; only validate once the pattern is fully length-ready.
    if (form.deviceId.length < 'Bird00'.length) return '';
    if (!/^Bird\d{2,}$/.test(form.deviceId))
      return 'Device ID must start with Bird followed by at least 2 digits.';
    return '';
  }, [form.deviceId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: form.username,
          password: form.password,
          deviceId: form.deviceId,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        router.push('/');
      } else {
        setError(result.error || 'Login failed');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextValue = name === 'deviceId' ? normalizeDeviceId(value) : value;

    setForm((prev) => ({
      ...prev,
      [name]: nextValue,
    }));

    if (name === 'deviceId') {
      try {
        localStorage.setItem(STORAGE_KEYS.deviceId, nextValue);
      } catch {
        // ignore
      }
    }
  };

  return (
    <>
      <Head>
        <title>GasBird Server - Login</title>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"
        />
        <link
          href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css"
          rel="stylesheet"
        />
        <link
          href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.0/font/bootstrap-icons.css"
          rel="stylesheet"
        />
      </Head>

      <div className="loginRoot">
        <div className="loginShell">
          <header className="loginHeader">
            <div className="brandMark" aria-hidden="true">
              <Image src="/img/logo.png" alt="" width={26} height={26} className="brandLogo" priority />
            </div>
            <div className="brandText">
              <div className="brandName">GasBird Dashboard</div>
              <div className="brandTag">Live air safety, beautifully simple.</div>
            </div>
          </header>

          <main className="loginCard" role="main" aria-label="Sign in">
            <div className="cardTop">
              <div className="cardTitle">Sign in</div>
              <div className="cardSubtitle">
                Connect securely to your device telemetry.
              </div>
            </div>

            {error && (
              <div className="alert alert-danger d-flex align-items-start gap-2 mb-3" role="alert">
                <i className="bi bi-exclamation-triangle-fill mt-1"></i>
                <div>{error}</div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="loginForm">
              <div className="fieldGrid">
                <div className="field">
                  <label htmlFor="deviceId" className="form-label">
                    Device ID
                  </label>
                  <div className="inputGroup">
                    <span className="inputIcon" aria-hidden="true">
                      <i className="bi bi-broadcast-pin"></i>
                    </span>
                    <input
                      type="text"
                      className={`form-control modernInput ${deviceIdError ? 'is-invalid' : ''}`}
                      id="deviceId"
                      name="deviceId"
                      value={form.deviceId}
                      onChange={handleChange}
                      placeholder="Bird12"
                      autoComplete="off"
                      inputMode="text"
                      enterKeyHint="next"
                    />
                  </div>
                  {deviceIdError ? (
                    <div className="invalid-feedback d-block">{deviceIdError}</div>
                  ) : (
                    <div className="fieldHint">Saved on this phone.</div>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="username" className="form-label">
                    Username
                  </label>
                  <div className="inputGroup">
                    <span className="inputIcon" aria-hidden="true">
                      <i className="bi bi-person-fill"></i>
                    </span>
                    <input
                      type="text"
                      className="form-control modernInput"
                      id="username"
                      name="username"
                      value={form.username}
                      onChange={handleChange}
                      placeholder="Your account"
                      autoComplete="username"
                      inputMode="text"
                      enterKeyHint="next"
                      required
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="password" className="form-label">
                    Password
                  </label>
                  <div className="inputGroup">
                    <span className="inputIcon" aria-hidden="true">
                      <i className="bi bi-shield-lock-fill"></i>
                    </span>
                    <input
                      type="password"
                      className="form-control modernInput"
                      id="password"
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      enterKeyHint="go"
                      required
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary w-100 btn-lg modernButton"
                disabled={loading || Boolean(deviceIdError)}
              >
                {loading ? (
                  <span className="d-inline-flex align-items-center gap-2">
                    <span className="spinner-border spinner-border-sm" aria-hidden="true"></span>
                    Signing in…
                  </span>
                ) : (
                  <span className="d-inline-flex align-items-center gap-2">
                    <i className="bi bi-box-arrow-in-right" aria-hidden="true"></i>
                    Sign in
                  </span>
                )}
              </button>

              <div className="finePrint">
                By continuing, you agree to securely authenticate and access device data.
              </div>
            </form>
          </main>

          <footer className="loginFooter">
            <span className="statusDot" aria-hidden="true"></span>
            <span>Secure session</span>
          </footer>
        </div>
      </div>

      <style jsx global>{`
        html,
        body {
          height: 100%;
          background: #070a12;
        }

        body {
          -webkit-text-size-adjust: 100%;
          text-size-adjust: 100%;
          overscroll-behavior: none;
          user-select: none;
          -webkit-user-select: none;
          -webkit-tap-highlight-color: transparent;
        }

        input,
        textarea,
        button,
        select {
          user-select: text;
          -webkit-user-select: text;
        }
      `}</style>

      <style jsx>{`
        .loginRoot {
          min-height: 100vh;
          display: grid;
          place-items: center;
          padding: max(16px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom));
          background:
            radial-gradient(1200px 700px at 10% 0%, rgba(79, 70, 229, 0.55), transparent 60%),
            radial-gradient(900px 700px at 90% 20%, rgba(34, 211, 238, 0.35), transparent 55%),
            radial-gradient(900px 700px at 50% 100%, rgba(236, 72, 153, 0.18), transparent 60%),
            linear-gradient(180deg, #050816 0%, #070a12 55%, #050816 100%);
        }

        .loginShell {
          width: 100%;
          max-width: 420px;
          display: grid;
          gap: 14px;
        }

        .loginHeader {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 4px 2px;
        }

        .brandMark {
          width: 44px;
          height: 44px;
          border-radius: 14px;
          display: grid;
          place-items: center;
          color: white;
          background: linear-gradient(135deg, rgba(99, 102, 241, 0.95), rgba(34, 211, 238, 0.8));
          box-shadow: 0 14px 40px rgba(79, 70, 229, 0.25);
          border: 1px solid rgba(255, 255, 255, 0.14);
        }

        .brandLogo {
          width: 26px;
          height: 26px;
          object-fit: contain;
          filter: drop-shadow(0 10px 26px rgba(0, 0, 0, 0.25));
        }

        .brandName {
          color: rgba(255, 255, 255, 0.96);
          font-weight: 750;
          letter-spacing: 0.2px;
          line-height: 1.1;
          font-size: 18px;
        }

        .brandTag {
          color: rgba(255, 255, 255, 0.62);
          font-size: 13px;
          line-height: 1.2;
        }

        .loginCard {
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-radius: 22px;
          padding: 18px;
          backdrop-filter: blur(16px);
          box-shadow: 0 20px 70px rgba(0, 0, 0, 0.55);
        }

        .cardTop {
          margin-bottom: 14px;
        }

        .cardTitle {
          color: rgba(255, 255, 255, 0.96);
          font-weight: 760;
          font-size: 22px;
          letter-spacing: 0.2px;
          line-height: 1.1;
        }

        .cardSubtitle {
          margin-top: 6px;
          color: rgba(255, 255, 255, 0.62);
          font-size: 13px;
          line-height: 1.35;
        }

        .loginForm {
          display: grid;
          gap: 12px;
        }

        .fieldGrid {
          display: grid;
          gap: 12px;
        }

        .field :global(.form-label) {
          color: rgba(255, 255, 255, 0.78);
          font-size: 12px;
          margin-bottom: 6px;
          letter-spacing: 0.2px;
        }

        .inputGroup {
          position: relative;
        }

        .inputIcon {
          position: absolute;
          left: 12px;
          top: 50%;
          transform: translateY(-50%);
          width: 20px;
          height: 20px;
          display: grid;
          place-items: center;
          color: rgba(255, 255, 255, 0.55);
          pointer-events: none;
        }

        :global(.modernInput) {
          padding-left: 40px;
          border-radius: 14px;
          height: 46px;
          color: rgba(255, 255, 255, 0.94);
          background: rgba(10, 14, 24, 0.55);
          border: 1px solid rgba(255, 255, 255, 0.14);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
        }

        :global(.modernInput::placeholder) {
          color: rgba(255, 255, 255, 0.38);
        }

        :global(.modernInput:focus) {
          color: rgba(255, 255, 255, 0.96);
          background: rgba(10, 14, 24, 0.72);
          border-color: rgba(99, 102, 241, 0.65);
          box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.18);
        }

        .fieldHint {
          margin-top: 6px;
          color: rgba(255, 255, 255, 0.52);
          font-size: 12px;
          line-height: 1.2;
        }

        :global(.modernButton) {
          border-radius: 14px;
          height: 48px;
          font-weight: 700;
          letter-spacing: 0.2px;
          touch-action: manipulation;
          background: linear-gradient(135deg, #6366f1, #22d3ee);
          border: 0;
          box-shadow: 0 14px 40px rgba(79, 70, 229, 0.25);
        }

        :global(.modernButton:disabled) {
          opacity: 0.65;
        }

        .finePrint {
          text-align: center;
          font-size: 12px;
          color: rgba(255, 255, 255, 0.48);
          line-height: 1.25;
        }

        .loginFooter {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          color: rgba(255, 255, 255, 0.55);
          font-size: 12px;
          padding: 2px 0;
        }

        .statusDot {
          width: 7px;
          height: 7px;
          border-radius: 99px;
          background: rgba(34, 211, 238, 0.9);
          box-shadow: 0 0 0 4px rgba(34, 211, 238, 0.14);
        }

        @media (min-width: 520px) {
          .loginShell {
            max-width: 460px;
          }

          .loginCard {
            padding: 22px;
          }
        }
      `}</style>
    </>
  );
}

export async function getServerSideProps({ req, res }) {
  const isAuth = isAuthenticated(req, res);
  
  if (isAuth) {
    return {
      redirect: {
        destination: '/',
        permanent: false,
      },
    };
  }

  return {
    props: {},
  };
}