"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import {
  BookOpen, Cross, Eye, GraduationCap, Heart, Users,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const fadeInUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.12, duration: 0.55, ease: "easeOut" as const },
  }),
};

const stagger = { visible: { transition: { staggerChildren: 0.08 } } };
const sectionMotion = { initial: "hidden", whileInView: "visible", viewport: { once: true, margin: "-80px" }, variants: stagger };

export function ProphetPage() {
  return (
    <main className="flex flex-col overflow-hidden bg-[#fffdf9] text-[#26332e]">
      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-[#123b32] text-white">
        <div className="absolute inset-0 -z-20">
          <Image src="/images/Ministeybanner.jpg" alt="" fill priority sizes="100vw" className="object-cover opacity-25" />
        </div>
        <div className="absolute inset-0 -z-10 bg-[#123b32]/85" />
        <div className="absolute -right-20 -top-28 -z-10 h-96 w-96 rounded-full border border-white/10" aria-hidden="true" />
        <div className="container mx-auto px-5 py-16 sm:px-8 sm:py-20 lg:py-28">
          <motion.div initial="hidden" animate="visible" variants={stagger} className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
            <motion.div variants={fadeInUp} custom={0} className="relative mx-auto w-full max-w-md lg:order-2">
              <div className="absolute -inset-3 rotate-3 rounded-[2rem] bg-[#f36b32]" aria-hidden="true" />
              <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-[#d9e5d9] shadow-2xl">
                <Image src="/images/TheProphet.jpg" alt="Prophet Gabriel Christ Alorgo" fill priority sizes="(max-width: 1024px) 90vw, 38vw" className="object-cover object-top" />
              </div>
              <div className="absolute -bottom-5 -left-5 rounded-2xl bg-white px-5 py-4 text-[#701a35] shadow-xl sm:px-7">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#477b5a]">Founder &amp; Lead Shepherd</p>
                <p className="mt-1 font-[var(--font-playfair)] text-lg font-bold">Eagles Prophetic Ministries</p>
              </div>
            </motion.div>
            <motion.div variants={fadeInUp} custom={1} className="pt-3 text-center lg:order-1 lg:text-left">
              <p className="mb-5 inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.25em] text-[#ffc08d]">
                <span className="h-px w-8 bg-[#f36b32]" aria-hidden="true" /> Meet the Prophet
              </p>
              <h1 className="font-[var(--font-playfair)] text-4xl font-bold leading-[1.08] sm:text-5xl md:text-6xl">
                Prophet Gabriel<br /><span className="text-[#f6a06f]">Christ Alorgo</span>
              </h1>
              <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-white/80 sm:text-lg lg:mx-0">
                A vibrant servant of the Lord Jesus, called as a prophet and teacher to equip the saints and prepare the Church.
              </p>
              <div className="mt-8 flex justify-center lg:justify-start">
                <a href="#biography" className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#f36b32] px-7 py-3 text-sm font-bold text-white shadow-lg shadow-black/15 transition hover:bg-[#df5724] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffc08d]">
                  Discover his story <span className="ml-2" aria-hidden="true">↓</span>
                </a>
              </div>
            </motion.div>
          </motion.div>
        </div>
        <div className="h-8 rounded-t-[50%] bg-[#fffdf9]" aria-hidden="true" />
      </section>

      {/* BIOGRAPHY */}
      <section id="biography" className="scroll-mt-8 py-16 sm:py-20 lg:py-24">
        <div className="container mx-auto px-5 sm:px-8">
          <motion.div {...sectionMotion} className="mx-auto max-w-6xl">
            <motion.div variants={fadeInUp} custom={0} className="mb-10 text-center sm:mb-14">
              <span className="text-xs font-semibold uppercase tracking-[0.24em] text-[#f36b32]">His Story</span>
              <h2 className="mt-3 font-[var(--font-playfair)] text-3xl font-bold text-[#701a35] sm:text-4xl">Biography</h2>
              <div className="mx-auto mt-5 h-1 w-14 rounded-full bg-[#8baa78]" />
            </motion.div>
            <motion.div variants={fadeInUp} custom={1} className="grid overflow-hidden rounded-[1.75rem] border border-[#e9e5dc] bg-white shadow-[0_18px_60px_-35px_rgba(18,59,50,0.35)] lg:grid-cols-[0.78fr_1.22fr]">
              <div className="relative flex min-h-56 flex-col justify-between overflow-hidden bg-[#123b32] p-7 text-white sm:p-10 lg:min-h-full">
                <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full border border-white/10" aria-hidden="true" />
                <div className="relative">
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#ffc08d]">A life of service</span>
                  <p className="mt-5 font-[var(--font-playfair)] text-2xl leading-snug sm:text-3xl">Called to serve, teach, and equip.</p>
                </div>
                <div className="relative mt-9 grid grid-cols-2 gap-3">
                  {[
                    { icon: Cross, label: "Prophet" },
                    { icon: GraduationCap, label: "Teacher" },
                    { icon: Eye, label: "Seer" },
                    { icon: Heart, label: "Shepherd" },
                  ].map(({ icon: Icon, label }) => (
                    <div key={label} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-3">
                      <Icon className="h-4 w-4 shrink-0 text-[#f6a06f]" aria-hidden="true" />
                      <span className="text-sm font-medium text-white/90">{label}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="p-6 sm:p-9 lg:p-12">
                <div className="space-y-5 text-[15px] leading-7 text-[#59645e] sm:text-base">
                  <p className="text-[#38463f]"><span className="font-[var(--font-playfair)] text-xl font-bold text-[#701a35]">Prophet Gabriel Christ Alorgo</span> is a vibrant servant of the Lord Jesus, born in the year 2000 in Ghana. He carries the calling of a <span className="font-semibold text-[#701a35]">prophet</span> and a <span className="font-semibold text-[#701a35]">teacher</span>.</p>
                  <p>His ministry is centered on <span className="font-semibold text-[#701a35]">grooming servants of God</span> toward fulfilling the mandate of God upon their lives. With deep conviction and unwavering dedication, he has devoted his life to equipping the saints for the work of the ministry.</p>
                  <p>As a <span className="font-semibold text-[#701a35]">prophetic voice to his generation</span>, his top priority is to expose the deceptions of the evil one, minister the mind of Christ to the Body of Christ, and ultimately prepare the Church for the second coming of our Lord Jesus Christ.</p>
                  <blockquote className="rounded-r-xl border-l-4 border-[#f36b32] bg-[#fff6ef] px-5 py-4 font-[var(--font-playfair)] italic leading-7 text-[#38463f]">
                    &ldquo;He is the lead shepherd of <span className="font-semibold not-italic text-[#701a35]">Eagles Prophetic Ministries</span>, a prophetic move of the endtime hosts of God.&rdquo;
                  </blockquote>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* PROPHETIC MANDATE */}
      <section className="relative overflow-hidden bg-[#123b32] py-16 text-white sm:py-20 lg:py-24">
        <div className="absolute -left-24 top-1/4 h-72 w-72 rounded-full border border-white/10" aria-hidden="true" />
        <div className="container relative mx-auto px-5 sm:px-8">
          <motion.div {...sectionMotion} className="mx-auto max-w-6xl">
            <motion.div variants={fadeInUp} custom={0} className="mb-10 text-center sm:mb-14">
              <span className="text-xs font-semibold uppercase tracking-[0.24em] text-[#ffc08d]">The Commission</span>
              <h2 className="mt-3 font-[var(--font-playfair)] text-3xl font-bold sm:text-4xl">Prophetic Mandate</h2>
              <div className="mx-auto mt-5 h-1 w-14 rounded-full bg-[#f36b32]" />
            </motion.div>
            <motion.div variants={fadeInUp} custom={1} className="mb-10 sm:mb-14">
              <blockquote className="mx-auto max-w-4xl rounded-[1.75rem] border border-white/15 bg-white/[0.06] px-6 py-9 text-center shadow-xl sm:px-12 sm:py-12">
                <p className="font-[var(--font-playfair)] text-2xl leading-relaxed sm:text-3xl lg:text-4xl">Preparing the Church for the <span className="text-[#f6a06f]">Second Coming</span> of the Lord Jesus Christ.</p>
              </blockquote>
            </motion.div>
            <motion.div variants={fadeInUp} custom={2} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: BookOpen, title: "Revealing Biblical Truths", description: "Uncovering the deep mysteries of Scripture and presenting them with clarity and power." },
                { icon: Eye, title: "Teaching the Mind of Christ", description: "Imparting the mind and heart of Christ to believers through anointed teaching of the Word." },
                { icon: Users, title: "Raising Servants of God", description: "Grooming and equipping servants of God toward fulfilling the divine mandate upon their lives." },
                { icon: Heart, title: "Spiritual Preparation", description: "Preparing believers spiritually for the return of the Lord Jesus Christ." },
              ].map(({ icon: Icon, title, description }) => (
                <Card key={title} className="rounded-2xl border-white/10 bg-white/[0.07] text-white shadow-none transition hover:-translate-y-1 hover:bg-white/[0.11]">
                  <CardContent className="p-6">
                    <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#f36b32] text-white"><Icon className="h-5 w-5" aria-hidden="true" /></div>
                    <h3 className="mb-2 font-[var(--font-playfair)] text-lg font-semibold">{title}</h3>
                    <p className="text-sm leading-6 text-white/70">{description}</p>
                  </CardContent>
                </Card>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* MINISTRY LEADERSHIP */}
      <section className="py-16 sm:py-20 lg:py-24">
        <div className="container mx-auto px-5 sm:px-8">
          <motion.div {...sectionMotion} className="mx-auto max-w-6xl">
            <motion.div variants={fadeInUp} custom={0} className="mb-10 text-center sm:mb-14">
              <span className="text-xs font-semibold uppercase tracking-[0.24em] text-[#f36b32]">Leadership</span>
              <h2 className="mt-3 font-[var(--font-playfair)] text-3xl font-bold text-[#701a35] sm:text-4xl">Ministry Leadership</h2>
              <div className="mx-auto mt-5 h-1 w-14 rounded-full bg-[#8baa78]" />
            </motion.div>
            <motion.div variants={fadeInUp} custom={1}>
              <Card className="overflow-hidden rounded-[1.75rem] border-[#e9e5dc] bg-white shadow-[0_18px_60px_-35px_rgba(18,59,50,0.35)]">
                <div className="grid md:grid-cols-[0.8fr_1.2fr]">
                  <div className="relative flex min-h-64 flex-col justify-end overflow-hidden bg-[#123b32] p-7 text-white sm:p-10">
                    <Image src="/images/Ministeybanner.jpg" alt="" fill sizes="(max-width: 768px) 100vw, 40vw" className="object-cover opacity-30" />
                    <div className="absolute inset-0 bg-[#123b32]/75" aria-hidden="true" />
                    <div className="relative">
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#ffc08d]">Eagles Prophetic</p>
                      <p className="mt-1 font-[var(--font-playfair)] text-2xl font-bold">Ministries</p>
                    </div>
                  </div>
                  <CardContent className="p-6 sm:p-9 lg:p-11">
                    <Badge className="mb-5 border-0 bg-[#fff0e7] text-[#9b431e] hover:bg-[#fff0e7]">Ministry Leadership</Badge>
                    <h3 className="font-[var(--font-playfair)] text-2xl font-bold text-[#701a35] sm:text-3xl">Founder &amp; Lead Shepherd</h3>
                    <p className="mt-2 font-[var(--font-playfair)] text-lg font-medium text-[#477b5a]">Eagles Prophetic Ministries</p>
                    <p className="mt-6 leading-7 text-[#59645e]">Under the visionary leadership of Prophet Gabriel Christ Alorgo, Eagles Prophetic Ministries operates as a prophetic move of the endtime hosts of God — dedicated to raising a generation of believers who are spiritually prepared, biblically grounded, and prophetically awakened.</p>
                    <div className="mt-6 flex flex-wrap gap-2">
                      {["Prophetic Ministry", "Teaching Ministry", "Endtime Preparation", "Spiritual Warfare"].map((tag) => (
                        <Badge key={tag} variant="outline" className="rounded-full border-[#dce6dc] bg-[#f5f8f3] px-3 py-1 text-xs text-[#315d46]">{tag}</Badge>
                      ))}
                    </div>
                  </CardContent>
                </div>
              </Card>
            </motion.div>
          </motion.div>
        </div>
      </section>
    </main>
  );
}
