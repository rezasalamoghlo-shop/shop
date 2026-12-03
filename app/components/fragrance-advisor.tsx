"use client";

import Image from "next/image";
import type { FormEvent, KeyboardEvent } from "react";
import { useRef, useState } from "react";
import styles from "./fragrance-advisor.module.css";
import SpecialPerfume from "./special-perfume";

type Size = {
  size_ml: number; available_quantity: number; list_price: number | null;
  discount_percent: number; final_price: number | null;
  list_price_label: string | null; final_price_label: string | null;
};
type Recommendation = {
  id: string; name: string; description: string; image_url: string | null;
  categories: string[]; available_sizes: Size[]; href: string;
};
type Message = {
  id: string; role: "user" | "assistant"; content: string;
  recommendations?: Recommendation[];
};

const welcome: Message = {
  id: "welcome", role: "assistant",
  content: "به مشاور هوشمند عطر کهکشان خوش آمدید ✦\nبرای اینکه پیشنهاد دقیقی بدهم، از سلیقه‌تان بگویید. مثلاً رایحه تلخ و چوبی می‌خواهید یا خنک و مرکباتی؟",
};
const quickPrompts = [
  "یک عطر تلخ و چوبی با ماندگاری بالا می‌خواهم",
  "برای هوای گرم یک رایحه خنک پیشنهاد بده",
  "عطر زنانه با رایحه گلی می‌خواهم",
  "یک عطر اسپرت و مشترک معرفی کن",
];

function createId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : String(Date.now()) + Math.random().toString(36).slice(2);
}

function ProductRecommendation({ product }: { product: Recommendation }) {
  return (
    <article className={styles.productCard} dir="rtl">
      <div className={styles.productImage}>
        {product.image_url ? (
          <Image src={product.image_url} alt={product.name} fill sizes="(max-width: 600px) 42vw, 180px" />
        ) : <span aria-hidden="true">✦</span>}
      </div>
      <div className={styles.productInfo}>
        <h3>{product.name}</h3>
        {product.categories.length > 0 && (
          <div className={styles.categories}>
            {product.categories.slice(0, 2).map((category) => <span key={category}>{category}</span>)}
          </div>
        )}
        <p>{product.description || "توضیحات تکمیلی برای این محصول ثبت نشده است."}</p>
        <div className={styles.sizeList}>
          {product.available_sizes.map((size) => (
            <div className={styles.sizeRow} key={size.size_ml}>
              <span>{new Intl.NumberFormat("fa-IR").format(size.size_ml)} میل</span>
              <span>
                {size.final_price_label || "قیمت ثبت نشده"}
                <small>
                  {size.available_quantity > 0
                    ? "موجودی: " + new Intl.NumberFormat("fa-IR").format(size.available_quantity) + " عدد"
                    : "ناموجود"}
                  {size.discount_percent > 0
                    ? " · " + new Intl.NumberFormat("fa-IR").format(size.discount_percent) + "٪ تخفیف"
                    : ""}
                </small>
              </span>
            </div>
          ))}
        </div>
        <a href={product.href}>مشاهده محصول و انتخاب حجم <span aria-hidden="true">←</span></a>
      </div>
    </article>
  );
}

export default function FragranceAdvisor() {
  const [messages, setMessages] = useState<Message[]>([welcome]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [activeMode, setActiveMode] = useState<"advisor" | "special">("advisor");
  const listRef = useRef<HTMLDivElement>(null);

  async function sendMessage(value: string) {
    const content = value.trim();
    if (!content || busy) return;
    const userMessage: Message = { id: createId(), role: "user", content };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setDraft("");
    setError("");
    setBusy(true);

    try {
      const requestHistory = nextMessages
        .filter((message) => message.id !== "welcome")
        .slice(-10)
        .map((message) => ({
          role: message.role,
          content: message.role === "assistant" && message.recommendations?.length
            ? message.content + "\nمحصولات معرفی‌شده از کاتالوگ: " +
              message.recommendations.map((product) => product.name).join("، ")
            : message.content,
        }));

      const response = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: requestHistory }),
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error || "پاسخ مشاور دریافت نشد. دوباره تلاش کنید.");

      const assistantMessage: Message = {
        id: createId(), role: "assistant",
        content: typeof result.reply === "string" && result.reply.trim()
          ? result.reply.trim()
          : "برای انتخاب دقیق‌تر، لطفاً کمی بیشتر از سلیقه‌تان بگویید.",
        recommendations: Array.isArray(result.recommendations) ? result.recommendations : [],
      };
      setMessages((current) => [...current, assistantMessage]);
      window.setTimeout(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
      }, 50);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "ارتباط با مشاور برقرار نشد. دوباره تلاش کنید.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(draft);
  }
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage(draft);
    }
  }
  function resetChat() {
    if (busy) return;
    setMessages([welcome]);
    setDraft("");
    setError("");
  }

  return (
    <section id="fragrance-advisor" className={styles.section} dir="rtl">
      <div className={styles.intro}>
        <span>GALAXY FRAGRANCE INTELLIGENCE</span>
        <h2>مشاور هوشمند عطر کهکشان</h2>
        <p>سلیقه‌تان را توصیف کنید؛ محصولات موجود را با ویژگی‌های ثبت‌شده، قیمت و حجم قابل عرضه بررسی می‌کنیم.</p>
        <div className={styles.trustLine}>
          <span>✦ پیشنهاد از موجودی واقعی فروشگاه</span>
          <span>✦ قیمت و حجم از اطلاعات زنده</span>
          <span>✦ بدون ساختن ویژگی‌های تأییدنشده</span>
        </div>
      </div>
      <div className={styles.chatPanel}>
        <nav className={styles.modeTabs} aria-label="خدمات مشاور عطر">
          <button type="button" className={activeMode === "advisor" ? styles.activeMode : ""} onClick={() => setActiveMode("advisor")}>مشاوره و انتخاب عطر</button>
          <button type="button" className={activeMode === "special" ? styles.activeMode : ""} onClick={() => setActiveMode("special")}>درخواست عطر ویژه</button>
        </nav>
        {activeMode === "advisor" ? <>
        <header className={styles.chatHeader}>
          <div className={styles.botMark} aria-hidden="true">✦</div>
          <div><strong>مشاور رایحه کهکشان</strong><small>تحلیل سلیقه و تطبیق با محصولات فروشگاه</small></div>
          <button type="button" onClick={resetChat} disabled={busy}>گفتگوی تازه</button>
        </header>
        <div className={styles.messages} ref={listRef} aria-live="polite">
          {messages.map((message) => (
            <div className={message.role === "user" ? styles.userRow : styles.assistantRow} key={message.id}>
              <div className={message.role === "user" ? styles.userBubble : styles.assistantBubble}>{message.content}</div>
              {message.recommendations && message.recommendations.length > 0 && (
                <div className={styles.recommendations}>
                  <div className={styles.recommendationTitle}>پیشنهادهای موجود در فروشگاه</div>
                  {message.recommendations.map((product) => <ProductRecommendation product={product} key={product.id} />)}
                </div>
              )}
            </div>
          ))}
          {busy && <div className={styles.assistantRow}><div className={styles.assistantBubble}>در حال بررسی سلیقه و موجودی محصولات…</div></div>}
        </div>
        {error && <div className={styles.error} role="alert">{error}</div>}
        <div className={styles.quickPrompts} aria-label="پیشنهادهای شروع گفتگو">
          {quickPrompts.map((prompt) => (
            <button type="button" key={prompt} onClick={() => void sendMessage(prompt)} disabled={busy}>{prompt}</button>
          ))}
        </div>
        <form className={styles.composer} onSubmit={submit}>
          <textarea
            value={draft} onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="مثلاً عطر تلخ، چوبی، اسپرت با پخش بوی زیاد می‌خواهم..."
            rows={2} maxLength={1_200} aria-label="پیام شما به مشاور عطر" disabled={busy}
          />
          <button type="submit" disabled={busy || !draft.trim()}>{busy ? "در حال بررسی…" : "ارسال پیام"}</button>
        </form>
        <small className={styles.disclaimer}>پیشنهادها بر اساس اطلاعات ثبت‌شده محصولات هستند؛ تجربه بویایی ممکن است برای هر فرد متفاوت باشد.</small>
        </> : <div className={styles.specialMode}><SpecialPerfume embedded /></div>}
      </div>
    </section>
  );
}
