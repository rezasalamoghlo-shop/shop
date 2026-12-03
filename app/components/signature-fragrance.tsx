"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import styles from "./signature-fragrance.module.css";

type DailyRecommendation = {
  available: boolean;
  dateLabel?: string;
  product?: {
    id: string;
    name: string;
    imageUrl: string | null;
    link: string;
    availableSizes: number[];
  };
  personality?: string;
  facts?: {
    gender?: string;
    season?: string;
    longevity?: string;
    projection?: string;
  };
  notes?: Array<{ label: string; value: string }>;
  occasion?: string;
};

const faNumber = (value: number) => new Intl.NumberFormat("fa-IR").format(value);

export default function SignatureFragrance() {
  const [recommendation, setRecommendation] = useState<DailyRecommendation | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/signature-fragrance", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("DAILY_RECOMMENDATION_UNAVAILABLE");
        return response.json();
      })
      .then((data: DailyRecommendation) => setRecommendation(data))
      .catch((error) => {
        if (error?.name !== "AbortError") setRecommendation(null);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  return (
    <section className={styles.section} aria-labelledby="signature-fragrance-title">
      <div className={styles.heading}>
        <span>THE DAILY SIGNATURE · GALAXY PERFUMERY</span>
        <h2 id="signature-fragrance-title">رایحه امضای امروز شما</h2>
        <p>هر روز، یک انتخاب از میان عطرهای فعال و قابل‌عرضه فروشگاه</p>
      </div>

      {loading ? (
        <div className={styles.loading} role="status">در حال انتخاب رایحه امروز...</div>
      ) : recommendation?.available && recommendation.product ? (
        <article className={styles.card}>
          <div className={styles.visual}>
            {recommendation.product.imageUrl ? (
              <Image
                src={recommendation.product.imageUrl}
                alt={recommendation.product.name}
                fill
                sizes="(max-width: 720px) 100vw, 42vw"
                className={styles.image}
                unoptimized
              />
            ) : <div className={styles.bottle} aria-hidden="true">✦</div>}
            <span className={styles.date}>{recommendation.dateLabel}</span>
          </div>
          <div className={styles.details}>
            <span className={styles.kicker}>TODAY'S FRAGRANCE</span>
            <h3>{recommendation.product.name}</h3>
            {recommendation.personality ? (
              <p className={styles.personality}>{recommendation.personality}</p>
            ) : (
              <p className={styles.muted}>ویژگی‌های بویایی این محصول هنوز به‌طور کامل ثبت نشده است.</p>
            )}

            {recommendation.notes?.length ? (
              <div className={styles.notes}>
                {recommendation.notes.map((note) => (
                  <div className={styles.note} key={note.label}>
                    <span>{note.label}</span>
                    <p>{note.value}</p>
                  </div>
                ))}
              </div>
            ) : null}

            <div className={styles.facts}>
              {recommendation.facts?.gender ? <span>مناسب: {recommendation.facts.gender}</span> : null}
              {recommendation.facts?.season ? <span>فصل: {recommendation.facts.season}</span> : null}
              {recommendation.facts?.longevity ? <span>ماندگاری: {recommendation.facts.longevity}</span> : null}
              {recommendation.facts?.projection ? <span>پخش بو: {recommendation.facts.projection}</span> : null}
            </div>

            {recommendation.occasion ? (
              <div className={styles.occasion}>
                <span>پیشنهاد موقعیت استفاده</span>
                <p>{recommendation.occasion}</p>
              </div>
            ) : null}

            <div className={styles.availability}>
              <span>حجم‌های قابل عرضه</span>
              <div>{recommendation.product.availableSizes.map((size) => (
                <span key={size}>{faNumber(size)} میل</span>
              ))}</div>
            </div>

            <a className={styles.link} href={recommendation.product.link}>مشاهده عطر در فروشگاه <span aria-hidden="true">←</span></a>
          </div>
        </article>
      ) : (
        <div className={styles.empty} role="status">
          در حال حاضر عطر فعالی با حجم قابل عرضه برای پیشنهاد روزانه پیدا نشد.
        </div>
      )}
    </section>
  );
}
