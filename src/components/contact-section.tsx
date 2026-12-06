"use client";

import { useState, useRef, type FormEvent } from "react";
import emailjs from "@emailjs/browser";
import { motion } from "framer-motion";
import {
  Mail,
  MessageCircle,
  MapPin,
  Clock,
  ExternalLink,
  Facebook,
  Youtube,
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

const fadeInUp = {
  hidden: { opacity: 0, y: 22 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.55, ease: "easeOut" as const },
  }),
};

const stagger = { visible: { transition: { staggerChildren: 0.08 } } };
type FormStatus = "idle" | "sending" | "success" | "error";

export function ContactSection() {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<FormStatus>("idle");
  const { toast } = useToast();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus("sending");

    const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
    const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
    const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

    if (!serviceId || !templateId || !publicKey) {
      const msg = encodeURIComponent(
        `Hello Eagles Prophetic Ministries,\n\nI'm reaching out from the website.\n\nSubject: (please specify)\n\nMessage: (please type your message here)`
      );
      window.open(`https://wa.me/233257870755?text=${msg}`, "_blank", "noopener,noreferrer");
      setStatus("idle");
      toast({
        title: "Redirecting to WhatsApp",
        description: "The contact form is being set up. Please send your message via WhatsApp for now.",
      });
      return;
    }

    try {
      await emailjs.sendForm(serviceId, templateId, formRef.current!, publicKey);
      setStatus("success");
      toast({
        title: "Message Sent!",
        description: "Thank you for reaching out. We will get back to you soon.",
      });
      formRef.current?.reset();
      setTimeout(() => setStatus("idle"), 5000);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : "Unknown error";
      setStatus("error");
      toast({
        title: "Failed to Send",
        description: errorMsg.includes("template")
          ? "Email template issue. Check your EmailJS template uses: first_name, last_name, user_email, phone, subject, message"
          : "Could not connect to EmailJS. Please try again or use WhatsApp.",
        variant: "destructive",
      });
      setTimeout(() => setStatus("idle"), 5000);
    }
  };

  const contactLink = "group flex items-center gap-4 rounded-2xl border border-[#e9e8df] bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[#b7c9bd] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f47a20] focus-visible:ring-offset-2";

  return (
    <main className="bg-[#fbfaf7] text-[#25332d]">
      <section className="relative overflow-hidden bg-white px-4 pb-12 pt-16 md:px-8 md:pb-16 md:pt-24">
        <div aria-hidden="true" className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-[#f47a20]/[0.07] blur-3xl" />
        <div aria-hidden="true" className="absolute -left-24 bottom-0 h-64 w-64 rounded-full bg-[#123b32]/[0.07] blur-3xl" />
        <motion.div
          className="relative mx-auto max-w-4xl text-center"
          initial="hidden"
          animate="visible"
          variants={stagger}
        >
          <motion.p variants={fadeInUp} custom={0} className="mb-4 text-xs font-bold uppercase tracking-[0.25em] text-[#701a35]">
            Eagles Prophetic Ministries
          </motion.p>
          <motion.h1 variants={fadeInUp} custom={1} className="font-[var(--font-playfair)] text-4xl font-semibold tracking-tight text-[#123b32] md:text-6xl">
            Get in touch
          </motion.h1>
          <motion.p variants={fadeInUp} custom={2} className="mx-auto mt-5 max-w-2xl text-base leading-7 text-[#68736d] md:text-lg">
            We&apos;d love to hear from you. Send us a message or reach us directly.
          </motion.p>
          <motion.div variants={fadeInUp} custom={3} className="mx-auto mt-8 h-1 w-16 rounded-full bg-[#f47a20]" />
        </motion.div>
      </section>

      <section aria-label="Contact Eagles Prophetic Ministries" className="px-4 py-10 md:px-8 md:py-16">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-7 lg:grid-cols-5 lg:gap-9">
          <motion.div
            className="lg:col-span-3"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-70px" }}
            variants={stagger}
          >
            <motion.div variants={fadeInUp} custom={0}>
              <Card className="overflow-hidden rounded-3xl border border-[#e9e8df] bg-white shadow-[0_16px_50px_-28px_rgba(18,59,50,0.28)]">
                <div className="h-1.5 bg-[#f47a20]" />
                <CardHeader className="px-6 pb-2 pt-7 sm:px-9 sm:pt-9">
                  <p className="text-xs font-bold uppercase tracking-[0.17em] text-[#f47a20]">We&apos;re listening</p>
                  <CardTitle className="mt-2 flex items-center gap-3 font-[var(--font-playfair)] text-2xl text-[#123b32] sm:text-3xl">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#123b32] text-white">
                      <Send className="h-5 w-5" aria-hidden="true" />
                    </span>
                    Send a Message
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-6 pb-7 pt-5 sm:px-9 sm:pb-9">
                  <form ref={formRef} onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="first_name">First name <span className="text-[#c24132]" aria-hidden="true">*</span></Label>
                        <Input id="first_name" name="first_name" placeholder="Your first name" required autoComplete="given-name" disabled={status === "sending"} className="h-12 rounded-xl border-[#e3e6e0] bg-[#fdfdfb] px-4 placeholder:text-[#9aa39d] focus-visible:ring-[#f47a20]" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="last_name">Last name <span className="text-[#c24132]" aria-hidden="true">*</span></Label>
                        <Input id="last_name" name="last_name" placeholder="Your last name" required autoComplete="family-name" disabled={status === "sending"} className="h-12 rounded-xl border-[#e3e6e0] bg-[#fdfdfb] px-4 placeholder:text-[#9aa39d] focus-visible:ring-[#f47a20]" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="user_email">Email address <span className="text-[#c24132]" aria-hidden="true">*</span></Label>
                      <Input id="user_email" name="user_email" type="email" placeholder="you@example.com" required autoComplete="email" disabled={status === "sending"} className="h-12 rounded-xl border-[#e3e6e0] bg-[#fdfdfb] px-4 placeholder:text-[#9aa39d] focus-visible:ring-[#f47a20]" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone number <span className="font-normal text-[#89938d]">(optional)</span></Label>
                      <Input id="phone" name="phone" type="tel" placeholder="+233 XX XXX XXXX" autoComplete="tel" disabled={status === "sending"} className="h-12 rounded-xl border-[#e3e6e0] bg-[#fdfdfb] px-4 placeholder:text-[#9aa39d] focus-visible:ring-[#f47a20]" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="subject">Subject <span className="text-[#c24132]" aria-hidden="true">*</span></Label>
                      <Input id="subject" name="subject" placeholder="What is this about?" required disabled={status === "sending"} className="h-12 rounded-xl border-[#e3e6e0] bg-[#fdfdfb] px-4 placeholder:text-[#9aa39d] focus-visible:ring-[#f47a20]" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="message">Message <span className="text-[#c24132]" aria-hidden="true">*</span></Label>
                      <Textarea id="message" name="message" placeholder="Type your message here..." required rows={5} disabled={status === "sending"} className="min-h-[140px] resize-y rounded-xl border-[#e3e6e0] bg-[#fdfdfb] px-4 py-3 placeholder:text-[#9aa39d] focus-visible:ring-[#f47a20]" />
                    </div>
                    <Button type="submit" disabled={status === "sending" || status === "success"} className="h-12 w-full rounded-xl bg-[#f47a20] text-base font-semibold text-white shadow-sm transition hover:bg-[#d9620d] focus-visible:ring-2 focus-visible:ring-[#f47a20] focus-visible:ring-offset-2 disabled:opacity-70">
                      {status === "idle" && <><Send className="mr-2 h-4 w-4" aria-hidden="true" />Send Message</>}
                      {status === "sending" && <><Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />Sending...</>}
                      {status === "success" && <><CheckCircle2 className="mr-2 h-4 w-4" aria-hidden="true" />Message Sent!</>}
                      {status === "error" && <><AlertCircle className="mr-2 h-4 w-4" aria-hidden="true" />Try Again</>}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>

          <motion.aside
            aria-label="Other ways to contact us"
            className="space-y-3 lg:col-span-2"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-70px" }}
            variants={stagger}
          >
            <motion.div variants={fadeInUp} custom={0} className="mb-5 px-1">
              <h2 className="font-[var(--font-playfair)] text-2xl font-semibold text-[#123b32]">Reach us directly</h2>
              <p className="mt-1 text-sm text-[#748079]">Choose the way that works best for you.</p>
            </motion.div>

            <motion.div variants={fadeInUp} custom={1}>
              <a className={contactLink} href="mailto:eaglespropheticministries@gmail.com">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#701a35]/[0.08] text-[#701a35]"><Mail className="h-5 w-5" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#26362f]">Email</span><span className="block break-all text-xs leading-5 text-[#748079]">eaglespropheticministries@gmail.com</span></span>
                <ExternalLink className="h-4 w-4 shrink-0 text-[#a0aaa3]" aria-hidden="true" />
              </a>
            </motion.div>
            <motion.div variants={fadeInUp} custom={2}>
              <a className={contactLink} href="https://wa.me/233257870755" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp +233 257 870 755 (opens in a new tab)">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#123b32]/[0.08] text-[#176b4b]"><MessageCircle className="h-5 w-5" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#26362f]">WhatsApp</span><span className="block text-sm text-[#748079]">+233 257 870 755</span></span>
                <ExternalLink className="h-4 w-4 shrink-0 text-[#a0aaa3]" aria-hidden="true" />
              </a>
            </motion.div>
            <motion.div variants={fadeInUp} custom={3}>
              <a className={contactLink} href="https://wa.me/233542061290" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp (Alt) +233 542 061 290 (opens in a new tab)">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#123b32]/[0.08] text-[#176b4b]"><MessageCircle className="h-5 w-5" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#26362f]">WhatsApp (Alt)</span><span className="block text-sm text-[#748079]">+233 542 061 290</span></span>
                <ExternalLink className="h-4 w-4 shrink-0 text-[#a0aaa3]" aria-hidden="true" />
              </a>
            </motion.div>
            <motion.div variants={fadeInUp} custom={4}>
              <a className={contactLink} href="https://www.facebook.com/Eaglespropheticministries/" target="_blank" rel="noopener noreferrer" aria-label="Facebook: Message us anytime (opens in a new tab)">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#701a35]/[0.08] text-[#701a35]"><Facebook className="h-5 w-5" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-[#26362f]">Facebook</span><span className="block text-sm text-[#748079]">Message us anytime</span></span>
                <ExternalLink className="h-4 w-4 shrink-0 text-[#a0aaa3]" aria-hidden="true" />
              </a>
            </motion.div>

            <motion.div variants={fadeInUp} custom={5} className="!mt-5 rounded-2xl bg-[#123b32] p-5 text-white shadow-lg shadow-[#123b32]/10 sm:p-6">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#f7a35e]"><MapPin className="h-5 w-5" aria-hidden="true" /></span>
                <div>
                  <h3 className="text-sm font-semibold">Location</h3>
                  <p className="mt-1 text-sm text-white/75">Ghana, West Africa</p>
                  <p className="mt-3 flex items-center gap-2 text-xs text-white/65"><Clock className="h-3.5 w-3.5 text-[#f7a35e]" aria-hidden="true" />Ghana Time (GMT)</p>
                </div>
              </div>
            </motion.div>
          </motion.aside>
        </div>
      </section>

      <section aria-label="Social media" className="border-t border-[#e9e8df] bg-white px-4 py-10 md:px-8 md:py-12">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 sm:flex-row">
          <div className="text-center sm:text-left">
            <p className="font-[var(--font-playfair)] text-lg font-semibold text-[#123b32]">Stay connected</p>
            <p className="mt-1 text-sm text-[#748079]">Follow Us on Social Media</p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" className="h-11 w-11 rounded-full border-[#e1e6df] text-[#123b32] hover:bg-[#701a35] hover:text-white" asChild>
              <a href="https://www.youtube.com/@EaglesPropheticMinistries" target="_blank" rel="noopener noreferrer" aria-label="YouTube (opens in a new tab)"><Youtube className="h-5 w-5" /></a>
            </Button>
            <Button variant="outline" size="icon" className="h-11 w-11 rounded-full border-[#e1e6df] text-[#123b32] hover:bg-[#701a35] hover:text-white" asChild>
              <a href="https://www.facebook.com/Eaglespropheticministries/" target="_blank" rel="noopener noreferrer" aria-label="Facebook (opens in a new tab)"><Facebook className="h-5 w-5" /></a>
            </Button>
            <Button variant="outline" size="icon" className="h-11 w-11 rounded-full border-[#e1e6df] text-[#123b32] hover:bg-[#701a35] hover:text-white" asChild>
              <a href="https://www.tiktok.com/@eaglespropheticministrie" target="_blank" rel="noopener noreferrer" aria-label="TikTok (opens in a new tab)">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 00-.79-.05A6.34 6.34 0 003.15 15.2a6.34 6.34 0 0010.86 4.48 6.28 6.28 0 001.86-4.48V8.69a8.22 8.22 0 004.86 1.57V6.79a4.84 4.84 0 01-1.14-.1z" /></svg>
              </a>
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
