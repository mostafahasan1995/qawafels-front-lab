"use client";

import { useLocale } from "next-intl";

/** Shared brand loading state; respects reduced motion and adds no delay. */
export default function QwafilLoader({ size = 112 }: { size?: number }) {
  const arabic = useLocale().startsWith("ar");
  return (
    <div
      className="qwafil-loading"
      role="status"
      aria-live="polite"
      aria-label={arabic ? "جارٍ تحميل البيانات" : "Loading data"}
    >
      <div
        className="emblem"
        style={{ width: Math.max(32, size), height: Math.max(32, size) }}
        aria-hidden="true"
      >
        <span className="orbit" />
        <span className="halo" />
        <img src="/logo-tight.png" alt="" className="logo" />
      </div>
      {size >= 80 && (
        <div className="caption" aria-hidden="true">
          <span>{arabic ? "قوافل الصحراء" : "Qawafel Alsahra"}</span>
          <small>
            {arabic ? "نجهّز لك تجربتك" : "Preparing your experience"}
          </small>
          <div className="trail">
            <i />
          </div>
        </div>
      )}
      <style jsx>{`
        .qwafil-loading {
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 20px;
          padding: 32px 0;
          color: #442518;
        }
        .emblem {
          position: relative;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: radial-gradient(circle, #fff 48%, #faf6ee 72%);
        }
        .logo {
          width: 65%;
          height: 65%;
          object-fit: contain;
        }
        .orbit {
          position: absolute;
          inset: 0;
          border: 1px solid #e9dfcf;
          border-radius: 50%;
        }
        .orbit:after {
          content: "";
          position: absolute;
          inset: -1px;
          border: 2px solid transparent;
          border-top-color: #b58a45;
          border-right-color: #dcc39c;
          border-radius: 50%;
          animation: orbit 2.8s linear infinite;
        }
        .halo {
          position: absolute;
          inset: 8%;
          border: 1px dashed #ddc9aa;
          border-radius: 50%;
          opacity: 0.6;
        }
        .caption {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 7px;
          font-size: 16px;
          font-weight: 700;
        }
        small {
          font-size: 12px;
          font-weight: 400;
          color: #968777;
        }
        .trail {
          margin-top: 7px;
          width: 88px;
          height: 3px;
          border-radius: 8px;
          background: #eee7dd;
          overflow: hidden;
        }
        .trail i {
          display: block;
          width: 40%;
          height: 100%;
          border-radius: 8px;
          background: linear-gradient(90deg, #ddc39a, #aa7a37);
          animation: journey 1.8s ease-in-out infinite alternate;
        }
        @keyframes orbit {
          to {
            transform: rotate(360deg);
          }
        }
        @keyframes journey {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(150%);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .orbit:after,
          .trail i {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}
