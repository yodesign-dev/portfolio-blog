"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Script from "next/script";
import { getCalApi } from "@calcom/embed-react";
import { useContactModal } from "./contact-modal-context";
import { trackEvent } from "@/lib/analytics";
import { CONTACT_EMAIL } from "@/lib/site";

type Status = "idle" | "submitting" | "success" | "error";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: string | HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          "error-callback"?: () => void;
          "expired-callback"?: () => void;
          "timeout-callback"?: () => void;
          appearance?: "always" | "execute" | "interaction-only";
          // "execute": chỉ xác minh khi gọi execute() (Donate.tsx)
          execution?: "render" | "execute";
          size?: "normal" | "flexible" | "compact";
          theme?: "auto" | "light" | "dark";
        }
      ) => string;
      execute: (container: string | HTMLElement, options?: object) => void;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

const QUICK_LINKS = [
  {
    label: "Send an email",
    href: `mailto:${CONTACT_EMAIL}`,
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    label: "Message on LinkedIn",
    href: "https://linkedin.com/in/binhnguyen1985",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
        <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45Z" />
      </svg>
    ),
  },
];

export function ContactModal() {
  const { isOpen, prefillEmail, closeModal } = useContactModal();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  // MỚI: honeypot — field ẩn khỏi mắt người dùng, chỉ bot tự động điền
  // hết mọi field mới điền vào đây. Người dùng thật không bao giờ thấy
  // hay điền field này.
  const [company, setCompany] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  // MỚI: state cho Cloudflare Turnstile
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const turnstileContainerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | undefined>(undefined);
  // MỚI: ref để auto-focus vào field đầu tiên khi modal mở — chuẩn UX
  // cho modal/dialog, đặc biệt hữu ích cho người dùng bàn phím/screen reader
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Mỗi lần modal mở (hoặc email điền sẵn đổi khi đang mở) thì reset form.
  // Làm ngay trong lúc render theo mẫu "adjust state on prop change" của React,
  // thay cho useEffect — tránh 1 lượt render thừa với dữ liệu cũ.
  const openKey = isOpen ? prefillEmail : null;
  const [prevOpenKey, setPrevOpenKey] = useState<string | null>(null);
  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey);
    if (openKey !== null) {
      setEmail(openKey);
      setStatus("idle");
      setCaptchaToken(null);
    }
  }

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // MỚI: đóng modal bằng phím Escape — hành vi chuẩn của mọi modal/dialog
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, closeModal]);

  // MỚI: tự động focus vào field "Full Name" khi modal vừa mở — người
  // dùng bàn phím có thể gõ ngay không cần click chuột vào field trước
  useEffect(() => {
    if (isOpen && status !== "success") {
      const timer = setTimeout(() => nameInputRef.current?.focus(), 100);
      return () => clearTimeout(timer);
    }
  }, [isOpen, status]);

  // MỚI: render widget Turnstile mỗi khi modal mở (và script đã tải
  // xong) — dùng explicit render API thay vì auto-render qua data
  // attribute, để kiểm soát chính xác lúc nào cần render/dọn dẹp.
  useEffect(() => {
    if (!isOpen || !scriptLoaded || !turnstileContainerRef.current) return;
    if (!window.turnstile) return;

    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    if (!siteKey) {
      console.error("Thiếu NEXT_PUBLIC_TURNSTILE_SITE_KEY");
      return;
    }

    widgetIdRef.current = window.turnstile.render(turnstileContainerRef.current, {
      sitekey: siteKey,
      callback: (token: string) => setCaptchaToken(token),
      "error-callback": () => setCaptchaToken(null),
    });

    return () => {
      if (window.turnstile && widgetIdRef.current) {
        window.turnstile.remove(widgetIdRef.current);
      }
    };
  }, [isOpen, scriptLoaded]);

  useEffect(() => {
    if (!isOpen) return;
    // MỚI: khởi tạo Cal.com embed — chỉ cần gọi 1 lần, nút bên dưới có
    // attribute data-cal-link sẽ tự động mở popup lịch khi bấm, không
    // cần code thêm gì khác cho phần popup.
    (async function initCal() {
      const cal = await getCalApi();
      cal("ui", {
        theme: "light",
        styles: {branding: {brandColor: "#002fff"}},
        hideEventTypeDetails: false,
        layout: "month_view",
      });
    })();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("submitting");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message, captchaToken, company }),
      });

      if (!response.ok) throw new Error("failed");

      setStatus("success");
      trackEvent({ name: "Contact Submit" });
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
      setCompany("");
      setCaptchaToken(null);
    } catch {
      setStatus("error");
    }
  };

  return (
    <>
      {/* MỚI: tải script Turnstile 1 lần, dùng chung cho mọi lần mở modal */}
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js"
        strategy="afterInteractive"
        onLoad={() => setScriptLoaded(true)}
      />

      {/* Căn giữa dọc bằng my-auto trên hộp thoại, KHÔNG dùng items-center ở khung cuộn:
          items-center cắt mất phần trên của hộp khi hộp cao hơn màn hình (không cuộn lên
          được). Margin auto thì tự về 0 khi hết chỗ nên hộp bám mép trên và cuộn được hết. */}
      <div
        className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/60 px-4 py-8"
        onClick={(e) => {
          // Chỉ đóng khi click ĐÚNG vào nền tối (không phải bất kỳ đâu bên
          // trong modal). Không dùng stopPropagation ở div con nữa — cách
          // đó chặn luôn click listener toàn cục của Cal.com (gắn ở
          // document), khiến nút "Đặt lịch" không phản hồi khi bấm.
          if (e.target === e.currentTarget) closeModal();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-modal-title"
          className="w-full max-w-lg border-2 border-neutral-900 bg-white p-6 text-neutral-900 shadow-hard-lg sm:my-auto sm:p-8"
        >
          <div className="flex items-start justify-between">
            <div>
              <h2 id="contact-modal-title" className="text-2xl font-bold tracking-tight text-neutral-900">
                Get in touch
              </h2>
              <p className="mt-2 max-w-sm text-base leading-relaxed text-neutral-500">
                I&apos;m always happy to hear about projects, collaboration opportunities, or just a friendly hello.
              </p>
            </div>
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close"
              className="flex h-8 w-8 shrink-0 items-center justify-center text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-900"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {status !== "success" && (
            <>
              {/* MỚI: CTA đặt lịch trực tiếp — bấm mở popup Cal.com, không
                  cần chờ email qua lại xác nhận giờ giấc như form nhắn tin */}
              <button
                type="button"
                data-cal-link="yoshark-bin/30min"
                onClick={() => trackEvent({ name: "Book Call Click" })}
                data-cal-config='{"layout":"month_view"}'
                className="btn-hard mt-6 flex w-full items-center justify-center gap-2 min-h-12 bg-brand px-6 text-white hover:bg-brand-hover"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Book a 30-min call
              </button>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-neutral-200" />
                <span className="text-sm text-neutral-400">or</span>
                <div className="h-px flex-1 bg-neutral-200" />
              </div>
            </>
          )}

          {status !== "success" && (
            <div className="flex flex-col gap-4">
              {QUICK_LINKS.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target={link.href.startsWith("http") ? "_blank" : undefined}
                  rel={link.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="flex items-center gap-2 text-base font-medium text-ink transition hover:text-brand"
                >
                  {link.icon}
                  {link.label}
                </a>
              ))}
            </div>
          )}

          {status === "success" ? (
            <div className="mt-8 flex flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-emerald-700 bg-white">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-emerald-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="mt-4 text-base font-medium text-neutral-900">Sent successfully!</p>
              <p className="mt-1 text-base text-neutral-500">
                I&apos;ll get back to you via email as soon as possible.
              </p>
              <button
                type="button"
                onClick={closeModal}
                className="btn-hard mt-6 w-full min-h-12 bg-brand px-6 text-white hover:bg-brand-hover"
              >
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
              {/* MỚI: honeypot — ẩn khỏi mắt người dùng bằng CSS (không
                  dùng display:none vì vài bot né field kiểu đó), loại
                  khỏi tab order, chặn trình duyệt gợi ý autofill */}
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="absolute -left-[9999px] h-0 w-0 opacity-0"
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="mb-1.5 block text-base font-semibold text-neutral-700">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    ref={nameInputRef}
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full border-2 border-neutral-900 px-3 py-2.5 text-base text-neutral-900 placeholder:text-neutral-400 transition focus:border-brand focus:shadow-hard focus:shadow-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="contact-subject" className="mb-1.5 block text-base font-semibold text-neutral-700">
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Project collaboration"
                    className="w-full border-2 border-neutral-900 px-3 py-2.5 text-base text-neutral-900 placeholder:text-neutral-400 transition focus:border-brand focus:shadow-hard focus:shadow-brand focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-email" className="mb-1.5 block text-base font-semibold text-neutral-700">
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@email.com"
                  className="w-full border-2 border-neutral-900 px-3 py-2.5 text-base text-neutral-900 placeholder:text-neutral-400 transition focus:border-brand focus:shadow-hard focus:shadow-brand focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="contact-message" className="mb-1.5 block text-base font-semibold text-neutral-700">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="What would you like to say?"
                  className="w-full resize-none border-2 border-neutral-900 px-3 py-2.5 text-base text-neutral-900 placeholder:text-neutral-400 transition focus:border-brand focus:shadow-hard focus:shadow-brand focus:outline-none"
                />
              </div>

              {/* MỚI: widget Turnstile — Cloudflare tự vẽ checkbox/spinner
                  vào div này */}
              <div ref={turnstileContainerRef} />

              {status === "error" && (
                <div className="flex items-center gap-2 border-2 border-red-700 bg-white px-3 py-2 text-base text-red-700">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                  </svg>
                  Failed to send, please try again.
                </div>
              )}

              <button
                type="submit"
                disabled={status === "submitting" || !captchaToken}
                className="btn-hard mt-1 flex items-center justify-center gap-2 min-h-12 bg-brand px-6 text-white hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                {status === "submitting" ? (
                  "Sending..."
                ) : (
                  <>
                    Send message
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
