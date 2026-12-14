"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ComponentProps } from "react";

const Form = dynamic(() => import("./enquiry-form").then((m) => m.EnquiryForm), { ssr: false });

/** Loads the form code only when the visitor scrolls near it. Height is reserved to avoid layout shift. */
export function LazyEnquiryForm({ minHeight = 470, ...props }: ComponentProps<typeof Form> & { minHeight?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShow(true); io.disconnect(); } }, { rootMargin: "400px" });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} style={{ minHeight }}>{show && <Form {...props} />}<noscript>Please enable JavaScript to use this form, or use the details on our contact page.</noscript></div>;
}
