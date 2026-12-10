import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { buttonStyles, container, focusRingDark } from "../../../components/public/styles";
import { cn } from "../../../lib/utils";

export function FinalCta() {
  return (
    <section className="bg-white pb-[4.5rem] lg:pb-24">
      <div className={container}>
        <div className="relative overflow-hidden rounded-3xl bg-slate-900 px-6 py-14 text-center sm:px-12 lg:py-20">
          <div className="bg-grid-dark absolute inset-0" aria-hidden />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl text-3xl font-bold leading-tight text-white sm:text-4xl">
              Ready to simplify your HOA?
            </h2>
            <p className="mx-auto mt-4 max-w-xl leading-relaxed text-slate-300 sm:text-lg">
              Open your community workspace for dues, resident updates, maintenance, and daily gate operations.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link to="/login" className={cn(buttonStyles({ size: "lg" }), focusRingDark)}>
                Access your HOA
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link to="/login" className={buttonStyles({ variant: "onDark", size: "lg" })}>
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
